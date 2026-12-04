# AB-731 question style: business, not configuration

AB-731 (AI Transformation Leader) is for business decision-makers. Candidates are
**not expected to write any code** or configure products. Questions are scenarios
about choosing the right solution for a business goal — the opposite of MS-700's
configuration detail. Keep this difference visible in every question.

## Write questions like these

- **Fit a solution to a goal.** "A company wants <business outcome>. Which Microsoft
  AI solution fits best?" — choosing between Microsoft 365 Copilot, Copilot Chat,
  Copilot Studio, Microsoft Foundry / Foundry Tools, or an Azure AI service.
- **Build, buy or extend.** When an out-of-the-box Copilot experience is enough vs.
  when to extend it (agents, connectors) vs. when to build on Foundry.
- **Concept to value.** Why grounding/RAG, fine-tuning vs. pretrained, or automation
  matters for a stated business need; what ROI/token cost drivers imply.
- **Responsible AI.** Map a scenario to the right responsible-AI principle (fairness,
  reliability & safety, privacy & security, inclusiveness, transparency,
  accountability), or to governance / an AI council decision.
- **Adoption & licensing.** Pick the adoption step that removes a stated barrier,
  or the right licensing/billing model (pay-as-you-go for agents, paid Copilot
  subscription, chat included with eligible Microsoft 365) for a described need.

## Do not write

- Configuration steps, cmdlets, portal click-paths, code, or admin-only settings.
- Questions whose answer is a product trivia string rather than a business judgment.

## Case studies

Model them on a fictional company with: a short business profile, business goals,
a data/compliance context, and current pain points. Then ask questions that cut
across domains (value → Microsoft solution → adoption/responsible AI), each with
its own source. Target 4 case studies for the exam, 6–8 questions each.

## Type mix

Favour the mix in `plan.json` (~65% single, ~20% yesno, ~15% multi). `yesno` suits
"evaluate each statement about responsible AI / Copilot capabilities"; `multi` suits
"which TWO capabilities / adoption actions apply".
