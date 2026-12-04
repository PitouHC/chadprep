<#
.SYNOPSIS
  Runs the chadprep-author skill batch by batch, each batch in a fresh headless
  Claude session, until plan.py --done reports COMPLETE. A new exam is set up first.

.DESCRIPTION
  A fresh session per batch keeps the context small (about 30k tokens at the start
  instead of a growing 150-400k in a single /loop session), which is where nearly
  all tokens went. Each run is logged with its token usage to .claude/author-logs/.
  After each batch tools/review.py reviews the new questions blind; findings get one
  fix session and a second review. -NoReview skips this.

  If content/<exam>/exam.json does not exist yet, one setup session reads the official
  study guide and runs tools/new_exam.py (exam.json, question files, plan.json, catalog
  entry). -Target sets the question target of a new exam; -SetupOnly stops after the
  setup, so the outline can be checked before batches cost tokens.

.EXAMPLE
  pwsh tools/author-loop.ps1 ab-731
  pwsh tools/author-loop.ps1 ab-731 -MaxRuns 3 -Model sonnet
  pwsh tools/author-loop.ps1 az-104 -Target 300 -SetupOnly
#>
param(
  [Parameter(Mandatory = $true)][string]$Exam,
  [int]$MaxRuns = 10,
  [string]$Model = "sonnet",
  [double]$MaxBudgetUsd = 3.0,
  [switch]$NoReview,
  [int]$Target = 250,
  [switch]$SetupOnly
)

$ErrorActionPreference = "Stop"
$Exam = $Exam.ToLower()
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$logDir = Join-Path $root ".claude/author-logs"
New-Item -ItemType Directory -Force $logDir | Out-Null

function Get-QuestionCount {
  $line = python tools/plan.py $Exam | Select-Object -First 1
  if ($line -match "have (\d+)") { [int]$Matches[1] } else { -1 }
}

$allowed = @(
  "Read", "Write", "Edit", "Glob", "Grep", "WebFetch", "WebSearch", "Skill",
  "Bash(python tools/*)", "PowerShell(python tools/*)"
)

$totals = @{ in = 0; out = 0; read = 0; write = 0; cost = 0.0 }

# One headless author session; adds its usage to the totals.
function Invoke-Author([string]$Prompt, [string]$Log) {
  $json = claude -p $Prompt `
    --model $Model `
    --permission-mode acceptEdits `
    --allowedTools $allowed `
    --strict-mcp-config `
    --max-budget-usd $MaxBudgetUsd `
    --output-format json
  $json | Set-Content -Encoding utf8 $Log
  try { $r = $json | ConvertFrom-Json } catch { Write-Host "  could not parse result, see $Log"; return $null }
  $u = $r.usage
  $totals.in += $u.input_tokens; $totals.out += $u.output_tokens
  $totals.read += $u.cache_read_input_tokens; $totals.write += $u.cache_creation_input_tokens
  $totals.cost += [double]$r.total_cost_usd
  return $r
}

# Blind review of the queued questions; one fix session if it finds something.
function Invoke-Review([string]$Stamp) {
  python tools/review.py $Exam --model $Model | Out-Host
  if ($LASTEXITCODE -ne 2) { return }
  $fix = Invoke-Author "/chadprep-author $Exam loop fix" (Join-Path $logDir "$Exam-$Stamp-fix.json")
  if (-not $fix -or $fix.is_error) { Write-Host "  fix session failed"; return }
  Write-Host ("  fix session `${0:N2}" -f [double]$fix.total_cost_usd)
  python tools/review.py $Exam --model $Model | Out-Host
}

# New exam: one setup session derives the outline from the study guide.
$examFile = Join-Path $root "content/$Exam/exam.json"
if (-not (Test-Path $examFile)) {
  Write-Host "$Exam does not exist yet, setting it up from the official study guide ..."
  $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $log = Join-Path $logDir "$Exam-$stamp-init.json"
  $r = Invoke-Author "/chadprep-author $Exam init $Target" $log
  if ($r) { Write-Host ("  setup session `${0:N2}: {1}" -f [double]$r.total_cost_usd, $r.result) }
  if (-not (Test-Path $examFile)) { Write-Host "  setup failed, nothing to author. See $log"; exit 1 }
  python tools/validate.py --stats | Select-Object -Last 1 | Write-Host
  if ($LASTEXITCODE -ne 0) { Write-Host "  validator errors after setup, stopping."; exit 1 }
  python tools/plan.py $Exam | Out-Host
  if ($SetupOnly) {
    Write-Host "Setup done. Check exam.json, plan.json and question-style.md in content/$Exam, then run: pwsh tools/author-loop.ps1 $Exam"
    exit 0
  }
} elseif ($SetupOnly) { Write-Host "$Exam already exists, nothing to set up."; exit 0 }

$stall = 0
for ($i = 1; $i -le $MaxRuns; $i++) {
  python tools/plan.py $Exam --done *> $null
  if ($LASTEXITCODE -eq 0) { Write-Host "$Exam is COMPLETE."; break }

  $before = Get-QuestionCount
  $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $log = Join-Path $logDir "$Exam-$stamp.json"
  Write-Host "[$i/$MaxRuns] batch for $Exam (have $before) ..."

  $r = Invoke-Author "/chadprep-author $Exam loop" $log
  if (-not $r) { break }

  $after = Get-QuestionCount
  $u = $r.usage
  "  +{0} questions | turns {1} | out {2:N0} | cache read {3:N0} | cache write {4:N0} | `${5:N2}" -f `
    ($after - $before), $r.num_turns, $u.output_tokens, $u.cache_read_input_tokens, `
    $u.cache_creation_input_tokens, [double]$r.total_cost_usd | Write-Host
  if ($r.is_error) { Write-Host "  run ended with an error: $($r.subtype). See $log"; break }

  if (-not $NoReview -and $after -gt $before) { Invoke-Review $stamp }

  if ($after -le $before) { $stall++ } else { $stall = 0 }
  if ($stall -ge 2) { Write-Host "  two runs without new questions, stopping. See $logDir"; break }
}

"TOTAL (author and fix sessions; review cost is printed above)  out {0:N0} | cache read {1:N0} | cache write {2:N0} | input {3:N0} | `${4:N2}" -f `
  $totals.out, $totals.read, $totals.write, $totals.in, $totals.cost | Write-Host
python tools/plan.py $Exam
