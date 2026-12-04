# Research cache: AZ-140
# Append only.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-golden-image
Date: 2026-12-04
- Golden image VM must be deployed without the "Login with Microsoft Entra ID" flag.
- Take a snapshot after deploying the base VM and again before final capture; install updates and clean up first.
- Disable antivirus before sysprep (may cause sysprep issues). Unified Write Filter is not supported on session hosts.
- Do not install the AVD Agent to join the golden image VM to a host pool (registration token expires, new hosts fail to join).
- Remove the VM from the domain before sysprep. Capture to Azure Compute Gallery (recommended for production) or managed image.
- Delete the VM after capture; don't capture the same VM twice; don't create a new base VM from an existing custom image.

## URL: https://learn.microsoft.com/en-us/azure/virtual-machines/azure-compute-gallery
Date: 2026-12-04
- Image versions can be replicated to other regions; replicas set per version, max 100 replicas per version.
- Recommendation: one replica for every 20 VMs created concurrently; minimum three replicas for production.
- excludeFromLatest excludes a version from VM creation using latest; regionalExcludeFromLatest per region takes precedence.
- allowDeletionOfReplicatedLocations=false prevents accidental deletion of replicated regions.
- Recommended: share at gallery level, use ZRS where available, separate galleries for production and test images, resource locks.

## URL: https://learn.microsoft.com/en-us/azure/virtual-machines/image-builder-overview
Date: 2026-12-04
- VM Image Builder is built on HashiCorp Packer; configuration becomes an image template resource.
- Sources: Azure Marketplace or existing custom images. Distribution: Compute Gallery, managed image or VHD; distributed image has same generation as source.
- A user-assigned managed identity is needed to distribute to managed images or Compute Gallery.
- Staging resource group IT_<DestinationResourceGroup>_<TemplateName>_(GUID) is created with the template; build VM, network and disk are deleted after the run, staging resource group and storage account remain.

## URL: https://learn.microsoft.com/en-us/azure/virtual-machines/generalize
Date: 2026-12-04
- Once a VM is marked generalized you can't restart it; not reversible; keep an OS disk snapshot if the original must keep working.
- Run sysprep.exe /generalize /shutdown, then Set-AzVm -Generalized. Custom answer files (/unattend) are not supported.
- Prerequisites: CD/DVD-ROM enabled, drives decrypted, removable storage not denied by policy; delete C:\Windows\Panther if present.
- Generalizing is not required for gallery images (specialized images are supported).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/session-host-update
Date: 2026-12-04
- Session host update changes image, VM size, disk type, security type, domain join, Intune enrollment, local admin credentials, custom PowerShell configuration of all session hosts; VMs are deallocated or deleted and new ones created.
- You set how many hosts may be unavailable at a time; one initial host is updated first to test, then batches.
- Manual customizations on session hosts are not kept; put them in the image, Intune/Group Policy or the custom configuration script.
- Disable autoscale during an update; OS disk size can't be changed; only one update per host pool at a time.
- New image must be supported for AVD and same VM generation (Marketplace, Compute Gallery or managed image).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/azure-ad-joined-session-hosts
Date: 2026-12-04
- Host pools without session host configuration need role assignments for Entra joined hosts: users get Virtual Machine User Login; admins needing local admin get Virtual Machine Administrator Login; scope VM, resource group or subscription (resource group recommended).
- A host pool should contain only VMs of the same domain join type.

## URL: https://learn.microsoft.com/en-us/fslogix/how-to-configure-storage-permissions
Date: 2026-12-04
- Default share-level permission recommended: Storage File Data SMB Share Contributor for all authenticated identities.
- Admins who set Windows ACLs get Storage File Data SMB Share Elevated Contributor (can set permissions on share root without storage key).
- Recommended NTFS ACLs: CREATOR OWNER Modify (subfolders and files only); Domain Admins Full Control (this folder, subfolders, files); Domain Users Modify (this folder only).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/autoscale-scaling-plan
Date: 2026-12-04
- Assign Desktop Virtualization Power On Off Contributor to the host pool managed identity or the Azure Virtual Desktop service principal at subscription scope; lower scope prevents autoscale from working properly.
- Exclusion tag (e.g. excludeFromScaling): tagged hosts aren't started, stopped or drain mode changed, but still count toward minimum percentage of hosts.
- Scaling plan must be in same region as host pool configuration; pooled host pools need a custom MaxSessionLimit; don't combine with Automation/Logic Apps scaling on same pool.
- Schedules have ramp-up, peak, ramp-down, off-peak phases; ramp-down can force sign-out with wait time.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rdp-shortpath
Date: 2026-12-04
- Connection starts with TCP reverse connect, then tries UDP; TCP is fallback.
- Managed networks (ExpressRoute or VPN): enable UDP listener on session hosts, default port 3390; STUN alternative needs no inbound port.
- Public networks: STUN direct UDP, then TURN relayed UDP, else TCP; STUN/TURN UDP port 3478.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/private-link-overview
Date: 2026-12-04
- Private endpoint sub-resources: global (workspace, initial feed discovery, one per AVD deployment), feed (workspace, one per workspace), connection (host pool, one per host pool).
- Workspace used for global should have no application groups.
- After changing host pool private endpoint/network config restart RDAgentBootLoader on session hosts or restart host.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/host-pool-load-balancing
Date: 2026-12-04
- Load balancing applies only to pooled host pools; personal pools map one user to one session host.
- Breadth-first picks randomly from the half of available hosts with the fewest sessions; no max session limit needed.
- Depth-first fills the host with the most sessions first up to the max session limit, which is required. When all hosts reach it, raise the limit or add session hosts.
- Drain mode: users with an existing session are still redirected to their host; new users are not sent there.
- Lowering the max session limit does not affect existing sessions.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/licensing
Date: 2026-12-04
- Internal users need an eligible per-user license (e.g. Microsoft 365 E3/E5/Business Premium, Windows Enterprise E3/E5, Windows VDA per user; for Windows Server RDS CALs with SA or RDS User SLs).
- External users (external commercial purposes) require enrolling an Azure subscription in per-user access pricing; not available for Windows Server.
- Per-user access pricing tiers Apps and Desktops + apps; each user who connects in a billing month is charged once at a flat rate per tier.
- Per-user access pricing is for external use only, not internal users or guests for internal purposes.
- It does not include Microsoft Office, Defender XDR or Universal Print; covers Azure Virtual Desktop access and FSLogix.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-host-pool-personal-desktop-assignment-type
Date: 2026-12-04
- Automatic is the default for new personal pools: user assigned to the pool gets a desktop on first connect on an available session host. Direct assignment of a session host is still possible.
- Direct: the user must be assigned to the pool and to a specific session host; with only a pool assignment the user sees No resources available.
- Change type in portal Properties > Assignment, Update-AzWvdHostPool -PersonalDesktopAssignmentType, or az desktopvirtualization hostpool update --personal-desktop-assignment-type.
- Multiple desktops per user only with direct assignment; once enabled on a pool it cannot be disabled.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/screen-capture-protection
Date: 2026-12-04
- Two settings: Block screen capture on client (blocks capture from the local device); Block screen capture on client and server (also blocks tools and services inside the VM).
- Configured on session hosts with Intune settings catalog (Enable screen capture protection) or Group Policy; Windows 10/11 22H2 or later; restart needed.
- Unsupported clients: connection is refused with an error that a supported client is needed.
- Not DRM.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/watermarking
Date: 2026-12-04
- QR code watermark contains the Connection ID by default, or Device ID (only personal pools joined to Entra ID or hybrid joined).
- Trace: Azure Virtual Desktop Insights Connection Diagnostics tab, or Log Analytics WVDConnections where CorrelationId contains the connection ID.
- Enabled with Intune settings catalog (Enable watermarking) or Group Policy.
- Once enabled, only supporting clients can connect; others fail.
- Remote desktops only: RemoteApp connections are allowed without watermark; direct mstsc connections are unwatermarked.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/app-attach-overview
Date: 2026-12-04
- App attach delivers MSIX/msixbundle, Appx/appxbundle and App-V packages dynamically as RemoteApp or in a desktop session.
- Images on an SMB share mounted on session hosts at sign-in; Azure Files recommended.
- Session host computer objects need read access to share and files. Azure Files with AD DS: Storage File Data SMB Share Reader plus NTFS permissions; with Entra ID: Reader and Data Access role for the Azure Virtual Desktop service principals.
- Three conditions: app assigned to host pool; user can sign in (desktop app group or RemoteApp group with app added); app assigned to user or group.
- MSIX/Appx packages need a valid code signing certificate trusted on session hosts.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/start-virtual-machine-connect
Date: 2026-12-04
- Start VM on Connect needs Desktop Virtualization Power On Contributor for the AVD service principal or host pool managed identity, at a scope containing host pool and session host VMs.
- Personal pools: powers on only an existing session host already assigned or assignable to the user.
- Pooled pools: powers on a VM only when none are on; more only when the first reaches its session limit; at most one VM start every five minutes.
- Enabled per host pool; connecting directly by IP or name does not start a VM.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/redirection-configure-clipboard
Date: 2026-12-04
- Clipboard redirection is set in host pool RDP properties (redirectclipboard) or via Intune/GPO "Do not allow Clipboard redirection"; the most restrictive setting wins.
- Newly created host pools have clipboard redirection disabled by default.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/teams-on-avd
Date: 2026-12-04
- Session hosts: Windows 10/11 Enterprise or multi-session; N/KN not supported; latest Visual C++ Redistributable on clients and hosts.
- Set HKLM\SOFTWARE\Microsoft\Teams DWORD IsWVDEnvironment=1 on session hosts; install Remote Desktop WebRTC Redirector Service on session hosts.
- Pooled host pools require Teams installed per-machine.

## URL: https://learn.microsoft.com/en-us/fslogix/tutorial-redirections-xml
Date: 2026-12-04
- redirections.xml excludes parts of the profile from the FSLogix container (tutorial: Teams cache and log folders).
- Set HKLM\SOFTWARE\FSLogix\Profiles RedirXMLSourceFolder (REG_SZ) to the share folder, without file name; users need read access or the copy at sign-in fails.

## URL: https://learn.microsoft.com/en-us/sharepoint/sync-vdi-support
Date: 2026-12-04
- OneDrive sync app is supported on non-persistent AVD desktops with FSLogix Apps or Office Container plus Microsoft 365 subscription.
- Non-persistent environments require per-machine installation of the sync app; latest FSLogix version required.
- Sync app with FSLogix does not support running multiple instances of the same container simultaneously.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/publish-applications-stream-remoteapp
Date: 2026-12-04
- Publishing applications requires Desktop Virtualization Application Group Contributor on the resource group or subscription.
- Users assigned to both desktop and RemoteApp groups from the same host pool only get the type set by the host pool's preferred application group type.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/add-session-hosts-host-pool
Date: 2026-12-04
- Registration key lets session hosts join a host pool; valid for the specified duration (up to 27 days); expired key gives EXPIRED_MACHINE_TOKEN.
- Pre-provisioned hosts powered off more than 90 days: machine token expires; power on at least 20 minutes every 90 days.
- PowerShell: New-AzWvdRegistrationInfo, Get-AzWvdHostPoolRegistrationToken.
- VMs created outside the service need Azure Virtual Desktop Agent and Agent Boot Loader installed with the registration token.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/apply-windows-license
Date: 2026-12-04
- Portal and GitHub ARM template deployments apply the license automatically; session hosts created other ways need it applied manually.
- Windows client VMs: Get-AzVM, set $vm.LicenseType = "Windows_Client", Update-AzVM. Blank LicenseType means not applied.
- Windows Server session hosts need a reachable RDS license server and are not covered by this command.

## URL: https://learn.microsoft.com/en-us/azure/firewall/protect-azure-virtual-desktop
Date: 2026-12-04
- Azure Firewall offers FQDN tag WindowsVirtualDesktop; DNS and DNS Proxy must be enabled in the firewall policy for FQDNs in network rules; don't use TLS inspection.
- Forced routing via default route to the firewall can cause disconnects during firewall scale-in; add a route with destination service tag WindowsVirtualDesktop and next hop Internet.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-mfa
Date: 2026-12-04
- Conditional Access target resources: Azure Virtual Desktop (9cdead84-a844-4324-93f2-b2e6bb768d07); also Windows Cloud Login (270efc09-cd0d-444b-a71f-39af4910ec45) when single sign-on is enabled.
- Don't select Azure Virtual Desktop Azure Resource Manager Provider (50e95039-b200-4007-bc97-8d5790743a63).
- Requires Microsoft Entra ID P1 or P2.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/insights
Date: 2026-12-04
- Viewing Azure Virtual Desktop Insights: Desktop Virtualization Reader on the resource group or subscription of host pools, workspaces and session hosts, plus Log Analytics Reader on the workspace.
- Session hosts need Azure Monitor Agent, a data collection rule association and a system-assigned managed identity.

## URL: https://learn.microsoft.com/en-us/fslogix/concepts-container-high-availability
Date: 2026-12-04
- Cloud Cache uses providers listed in CCDLocations, updated from the local cache on the VM.
- Recommended: unique providers in the same region so one outage doesn't affect both; two Azure Files shares or two NetApp setups are not isolated enough. Example: Azure Files ZRS plus Azure NetApp Files.
- Standard containers (VHDLocations) get no resiliency from FSLogix.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/store-fslogix-profile
Date: 2026-12-04
- Azure Files: about 3 ms latency; Standard tier for light workloads under 200 users, Premium for medium and heavier.
- Azure NetApp Files: about 1 ms latency, managed service, select regions.
- Storage Spaces Direct: self-managed on VMs.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/security-recommendations
Date: 2026-12-04
- Server OS with Defender for Cloud enhanced security: deploying EDR deploys Defender for Endpoint; client OS can use Defender for Endpoint or third-party EDR.
- Endpoint protection on all session hosts; exclude FSLogix VHD file extensions.
- Application control: App Control for Business (WDAC) or AppLocker allows only approved apps. RemoteApp is not a security feature.
- Portal default security type for new session hosts is Trusted virtual machines (trusted launch).
- Confidential VMs supported for session hosts (Windows 11/10 Enterprise incl. multi-session, Windows Server 2019/2022); OS disk encryption bound to the VM's TPM.
- Hardening: no local admin for users on VDI; restrict device redirection; use JIT for direct access.

## URL: https://learn.microsoft.com/en-us/azure/virtual-machines/trusted-launch
Date: 2026-12-04
- Secure Boot: only signed OS boot components and drivers can boot.
- vTPM: per-VM TPM 2.0 that measures the boot chain for attestation.
- Boot integrity monitoring: remote attestation through Defender for Cloud; requires Secure Boot, vTPM and the Guest Attestation extension.
- Requires Generation 2 VMs; Gen1 VMs can be upgraded to Gen2 trusted launch; existing Gen2 VMs can have it enabled after creation.
- Not supported: managed images, some size families.

## URL: https://learn.microsoft.com/en-us/azure/defender-for-cloud/just-in-time-access-overview
Date: 2026-12-04
- JIT VM access is a Defender for Servers Plan 2 feature.
- Creates deny-all-inbound rules for selected ports in NSG and Azure Firewall.
- On approval (after RBAC check) allows inbound from requester's IP for the approved time; after expiry NSGs are restored; established connections are not interrupted.
- Not supported with Azure Firewall managed by Azure Firewall Manager; Azure Firewall must use classic rules, not firewall policies.

## URL: https://learn.microsoft.com/en-us/azure/bastion/bastion-overview
Date: 2026-12-04
- Managed PaaS for RDP/SSH over TLS 443 from portal or native client; target VMs need no public IP, agent or special client software.
- SKUs Developer, Basic, Standard, Premium. Basic/Standard/Premium need a dedicated AzureBastionSubnet.
- Native client connections, shareable links and IP-based connections need Standard or Premium; session recording is Premium only.
- Premium supports private-only deployment without public IP.
- Developer SKU: shared infrastructure, one VM at a time. Virtual network peering lets one deployment serve multiple VNets.

## URL: https://learn.microsoft.com/en-us/defender-endpoint/controlled-folders
Date: 2026-12-04
- Controlled folder access protects against ransomware: only trusted apps can change files in protected folders.
- Modes: Disabled, Enabled/Block, Audit mode, Block disk modification only, Audit disk modification only; Microsoft recommends audit mode first.
- Default protected folders cannot be removed; you can add folders including network shares.
- Apps can be added to an allowed list; changes take effect when the app starts.
- Prerequisite: Microsoft Defender Antivirus primary AV in active mode with real-time protection on.

## URL: https://learn.microsoft.com/en-us/fslogix/overview-prerequisites
Date: 2026-12-04
- AV exclusions: FSLogix executables (frxsvc.exe, frxccds.exe), drivers, program/data directories.
- Exclude temporary VHD/VHDX files in %TEMP% and %WINDIR%\TEMP, and SMB container files (*.VHD(X), .lock, .meta, .metadata).
- Apply exclusions in all security layers; validate after deployment.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/required-fqdn-endpoint
Date: 2026-12-04
- Service tags (WindowsVirtualDesktop, AzureActiveDirectory) usable in NSG and Azure Firewall rules; AVD also has an FQDN tag.
- Session host traffic for AVD is outbound; no inbound ports are needed.
- Traffic to 169.254.169.254 (IMDS, TCP 80) and 168.63.129.16 must not be intercepted, proxied or redirected.
- Microsoft does not support deployments where the listed FQDNs are blocked.

## URL: https://learn.microsoft.com/en-us/azure/confidential-computing/confidential-vm-overview
Date: 2026-12-04
- Confidential VMs give a hardware-enforced boundary between the workload and the virtualization stack (hypervisor, host management code).
- Confidential OS disk encryption is optional and can't be changed after deployment.
- Confidential VMs don't support live migration, Accelerated Networking or Azure Site Recovery.
- VM boots only after platform critical components are attested; dedicated vTPM stores keys.

## URL: https://learn.microsoft.com/en-us/windows/security/application-security/application-control/app-control-for-business/appcontrol-and-applocker-overview
Date: 2026-12-04
- App Control for Business policies apply to the whole device and all users; AppLocker policies can apply to individual users and groups.
- AppLocker is suited when different users or groups on shared computers need different policies.
- Recommended: App Control at the most restrictive level, AppLocker for user/group-specific fine-tuning.

## URL: https://learn.microsoft.com/en-us/defender-endpoint/deployment-vdi-microsoft-defender-antivirus
Date: 2026-12-04
- Shared security intelligence for VDI offloads unpackaging of updates to a host, reducing CPU, disk and memory use on each VM; configured via GPO "Define security intelligence location for VDI clients" or Set-MpPreference -SharedSignaturesPath.
- A script downloads mpam-fe.exe and extracts it to a GUID-named folder on the share.
- Recommended: randomize scheduled scans; run Windows Defender Cache Maintenance task on the main image before sealing.

## URL: https://learn.microsoft.com/en-us/defender-endpoint/configure-endpoints-vdi
Date: 2026-12-04
- Non-persistent VDI single entry per device: Onboard-NonPersistentMachine.ps1 plus WindowsDefenderATPOnboardingScript.cmd, placed as startup script (GroupPolicy\Machine\Scripts\Startup) on the primary image.
- Don't onboard the primary image, template or replica VMs; cloning an onboarded image can duplicate senseGuid.
- Single entry script runs only after the VM has its final name and completed final provisioning restart.
- Re-imaging an onboarded primary requires offboarding and clearing registration data.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rbac
Date: 2026-12-04
- Desktop Virtualization Contributor manages all AVD resources except user/group assignment (needs User Access Administrator for that); no access to compute resources.
- Desktop Virtualization User: uses apps from an application group as non-admin.
- Application Group Contributor manages application groups except user/group assignment (needs User Access Administrator).
- User Session Operator sends messages, disconnects and logs off users; cannot remove session hosts or change drain mode.
- Session Host Operator views and removes session hosts and changes drain mode; cannot add hosts in the portal.
- Host Pool Contributor manages all aspects of host pools; needs Virtual Machine Contributor to create VMs.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/prerequisites
Date: 2026-12-04
- User accounts must exist in Microsoft Entra ID; AD users must be hybrid identities synced with Entra Connect or Entra Domain Services. AD DS-only users are not supported; personal Microsoft accounts are not supported.
- Session hosts join Microsoft Entra ID or an AD DS / Entra Domain Services domain.
- Session hosts joined to Entra Domain Services cannot be managed with Intune.
- FSLogix with Entra joined hosts requires hybrid identities, profiles on Azure Files or Azure NetApp Files.
- Azure Local session hosts can only join AD DS domains.
- Domain-join account cannot have MFA enabled.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-single-sign-on
Date: 2026-12-04
- SSO setup needs Application Administrator or Cloud Application Administrator.
- Session hosts must be Entra joined or Entra hybrid joined; AD DS-only or Entra Domain Services-only joined are not supported for SSO.
- Steps: enable isRemoteDesktopProtocolEnabled on Windows Cloud Login service principal; optionally hide consent prompt with up to 10 target device groups; create Kerberos server object if hosts are hybrid joined or Entra joined with AD DCs; review Conditional Access; set host pool RDP property enablerdsaadauth:i:1.
- Without hiding the consent prompt, Entra remembers up to 15 hosts for 30 days before prompting again.
- With SSO, default on session lock is to disconnect the session; users reconnect and Conditional Access is re-evaluated. Remote lock screen can be configured instead.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/authentication
Date: 2026-12-04
- Smart card and Windows Hello for Business for remote session authentication (without SSO) use Kerberos only; client needs line of sight to a domain controller (corporate network, VPN or KDC proxy).
- In-session passwordless authentication (WHfB, FIDO) with Windows App; can be disabled with RDP property redirectwebauthn:i:0.
- In-session smart card needs drivers on session host and smart card redirection.
- Signing in to Entra with one account and to Windows with a different account is not supported.
- External guest identities allowed only on Entra joined hosts with specific OS builds, SSO configured, no Kerberos/NTLM to on-premises, no cross-cloud.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-mfa
Date: 2026-12-04
- Sign-in frequency Every time is only supported on the Windows Cloud Login app when SSO is enabled; prompts after 5-10 minutes since last authentication.
- Reauthentication happens only when a new access token is needed; connected sessions are not re-prompted, reconnect after network disruption can prompt.
- For Entra joined session hosts, legacy per-user MFA must be disabled, otherwise users see 'The sign-in method you're trying to use isn't allowed'.
- If you don't want to restrict sign-in to strong methods like WHfB, exclude the Azure Windows VM Sign-In app from the Conditional Access policy.

## URL: https://learn.microsoft.com/en-us/fslogix/concepts-container-types
Date: 2026-12-04
- Profile container holds all user profile data; single profile container (profile + ODFC content) is the recommended configuration.
- ODFC container holds Office data only (activation, Outlook, SharePoint, OneDrive); optional, most often used alongside another roaming solution, which must exclude the ODFC data.
- Both containers together: separate storage locations for Office data, isolation from corruption or loss, different sizes.

## URL: https://learn.microsoft.com/en-us/fslogix/concepts-fslogix-cloud-cache
Date: 2026-12-04
- Local cache in C:\ProgramData\FSLogix\Cache; reads and writes go to the local copy, changes flushed asynchronously to remote providers.
- Providers in CCDLocations, listed by proximity then preference; one provider used for hydration, writes go to all.
- Requires local VM storage and IO for the cache; SizeInMBs caps the local cache size.

## URL: https://learn.microsoft.com/en-us/fslogix/reference-configuration-settings
Date: 2026-12-04
- DeleteLocalProfileWhenVHDShouldApply: default 0; 1 permanently deletes an existing local profile matching the container.
- PreventLoginWithFailure: 1 loads FRXShell on attach/use failure, user can only sign out. PreventLoginWithTempProfile: same for temp profile.
- SizeInMBs default 30000, maximum container size; can be increased any time, not decreased. IsDynamic default 1; does not allow growth past SizeInMBs.
- ClearCacheOnLogoff (Cloud Cache): default 0; 1 deletes local cache VHD(x) at sign-out.
- HealthyProvidersRequiredForRegister: default 0 (users can always sign in); above 0 requires PreventLoginWithFailure and/or PreventLoginWithTempProfile.

## URL: https://learn.microsoft.com/en-us/fslogix/concepts-configuration-examples
Date: 2026-12-04
- Changing FlipFlopProfileDirectoryName (or SIDDirNameMatch/Pattern, VHDNameMatch/Pattern) on an existing deployment makes FSLogix create new empty profiles; existing containers are not found at the new path.
- HA example: CCDLocations with at least two providers; ClearCacheOnLogoff=1 and HealthyProvidersRequiredForRegister=1 recommended; the latter prevents creating a local cache when at least one provider is unhealthy.

## URL: https://learn.microsoft.com/en-us/fslogix/concepts-fslogix-apps-rule-editor-rule-sets
Date: 2026-12-04
- Rule types: hiding (hide files, folders, registry, printers, fonts), redirection, specify value (sets a registry value at sign-in for a user or group, typically HKLM values varying by user).
- Assignments: user, group, process, network location (IP), computer, directory container, environment variable; applied top to bottom. New rule sets: Everyone with Applies = No.
- Assignments don't support Entra ID cloud-only accounts; users/groups must sync from AD, VMs need line of sight to a domain controller.

## URL: https://learn.microsoft.com/en-us/fslogix/troubleshooting-app-rule-sets
Date: 2026-12-04
- Rule and assignment (.fxa) files must be copied to every VM where the rule applies, into %PROGRAMFILES%\FSLogix\Apps\Rules; compiled output appears in CompiledRules; if not compiled check the FSLogix Apps Service.
- New rule sets default to Everyone = does not apply, so they apply to no one until assignments change.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/storage-files-active-directory-overview
Date: 2026-12-04
- SMB identity sources: AD DS, Entra Domain Services, Entra Kerberos. Only one per storage account, applies to all its shares.
- AD DS: clients need line of sight to domain controllers; hybrid identities synced to Entra ID.
- Entra Domain Services: cloud-only or hybrid identities; clients must join the managed domain.
- Entra Kerberos: hybrid or cloud-only identities; clients don't need DC connectivity for authentication.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/storage-files-identity-auth-hybrid-identities-enable
Date: 2026-12-04
- Entra Kerberos: clients Entra joined or hybrid joined. Admin consent required for the autogenerated storage account app registration.
- MFA must be excluded for the storage account app, otherwise access fails with error 1327.
- Clients need CloudKerberosTicketRetrievalEnabled = 1 (Intune, GPO or registry).
- Only one identity source can be enabled on the account; Kerberos tickets carry at most 1010 group SIDs.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/files-redundancy
Date: 2026-12-04
- SSD (premium) file shares support LRS or ZRS only. GRS/GZRS only for HDD SMB shares.
- ZRS keeps data readable and writable if a zone becomes unavailable; no remount needed. LRS does not survive a data center outage.
- GRS/GZRS: secondary not accessible without failover. Redundancy is set per storage account.

## URL: https://learn.microsoft.com/en-us/azure/storage/common/storage-account-overview
Date: 2026-12-04
- Premium file shares account type: file shares only, LRS or ZRS. Standard general-purpose v2 also supports Azure Files.
- A storage account can't be changed to a different type after creation; moving needs a new account and copying data.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/smb-performance
Date: 2026-12-04
- SMB Multichannel: SSD file shares only; needs SMB 3.1.1 client; up to 4 channels; more throughput and IOPS over multiple connections.
- Enabled by default on Windows clients; enabled on the storage account file service properties. Single-threaded workloads may degrade slightly.

## URL: https://learn.microsoft.com/en-us/azure/azure-netapp-files/azure-netapp-files-delegate-subnet
Date: 2026-12-04
- Subnet must be delegated to Microsoft.NetApp/volumes; one delegated subnet per VNet. /28 gives 11 usable IPs, /24 251. Mask can't be changed after creation.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/storage-files-networking-overview
Date: 2026-12-04
- SMB uses TCP 445. Private endpoint gives the account a private VNet IP; public endpoint stays available unless public network access is disabled.
- Public record becomes CNAME to <account>.privatelink.file.core.windows.net; resolves privately in linked VNets. On-premises clients need DNS forwarding (Azure DNS Private Resolver or forwarder VM).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rdp-bandwidth
Date: 2026-12-04
- Estimates are for a single 1920x1080 monitor. Word: 100-150 Kbps default mode, 200-300 Kbps H.264/AVC 444. Web browsing: 6-6.5 Mbps default, 0.9-1 Mbps AVC 444. Video: 8.5-9.5 Mbps default, 2.5-2.8 Mbps AVC 444.
- Only changed screen regions are sent; idle periods and a minimized client send little or no graphics traffic.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/private-link-setup
Date: 2026-12-04
- Re-register the Microsoft.DesktopVirtualization resource provider on each subscription before using Private Link.
- connection endpoint per host pool, feed endpoint per workspace, one global endpoint for all deployments.
- Private DNS zones: privatelink.wvd.microsoft.com (connection, feed), privatelink-global.wvd.microsoft.com (global).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/proxy-server-support
Date: 2026-12-04
- Recommended to bypass proxies for AVD traffic. No SSL termination/inspection; no proxies requiring authentication (session host components don't support it).
- Use proxies in the same Azure geography as session hosts and clients. Proxy-only path forces RDP onto TCP.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rdp-quality-of-service-qos
Date: 2026-12-04
- QoS requires RDP Shortpath for managed networks; not supported for reverse connect transport.
- Recommended DSCP 46 (Expedited Forwarding) via policy-based QoS for svchost.exe, UDP, source port 3390. QoS must be honoured on every link between client and session host.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-rdp-shortpath
Date: 2026-12-04
- Public networks need outbound UDP from session hosts, default ephemeral range 49152-65535; limit with policy "Use port range for RDP Shortpath for unmanaged networks" (base 38300, pool 1000).
- Host pool networking settings (ManagedPrivateUdp, DirectUdp, PublicUdp, RelayUdp) accept Default/Enabled/Disabled; on conflict with session host settings the more restrictive wins.

## URL: https://learn.microsoft.com/en-us/troubleshoot/azure/virtual-desktop/troubleshoot-rdp-shortpath
Date: 2026-12-04
- avdnettest.exe tests DNS, TURN support and ACS servers on port 3478 and reports the NAT type; symmetric NAT leads to relayed TURN connections.

## URL: https://learn.microsoft.com/en-us/azure/virtual-network/ip-services/default-outbound-access
Date: 2026-12-04
- With API versions after March 31, 2026, subnets in new virtual networks default to defaultOutboundAccess=false (private). Existing VNets unchanged.
- Explicit outbound: NAT gateway (recommended), Standard load balancer outbound rules, Standard public IP on NIC, firewall/NVA via UDR. Windows activation and updates need explicit outbound; UDRs with next hop Internet break in private subnets.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/diagnostics-log-analytics
Date: 2026-12-04
- Diagnostics tables use the WVD prefix (WVDConnections, WVDErrors, WVDCheckpoints); diagnostic settings are enabled per object (host pool, application group, workspace).
- Connections that never reach Azure Virtual Desktop don't appear in diagnostics.
- Data may take a few hours to appear after first set-up.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/drain-mode
Date: 2026-12-04
- Drain mode: host won't accept new user sessions, new connections go to the next available host; existing sessions remain until the user signs out or an admin ends them.
- Admins can still connect directly to the server without going through the AVD service.
- PowerShell: Update-AzWvdSessionHost -AllowNewSession $False.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rbac
Date: 2026-12-04
- Desktop Virtualization User Session Operator: send messages, disconnect sessions, log off users; no host pool or session host management such as removing a host or changing drain mode. Recommended to assign on specific host pools.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/connection-quality-monitoring
Date: 2026-12-04
- Network data is in WVDConnectionNetworkData with EstRoundTripTimeInMs and EstAvailableBandwidthKBps, joined to WVDConnections by CorrelationId; enabled via host pool diagnostic setting (Network Data Logs); can take up to 15 minutes to appear.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/connection-latency
Date: 2026-12-04
- ConnectionGraphicsData table (preview) is consulted when users report slow or choppy experiences: end-to-end delay, server encoding delay, client decoding and rendering delay, percentage of frames skipped. Records only written when a metric is Bad or Okay.
- Network data points are generated every two minutes during an active session.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/autoscale-scaling-plan
Date: 2026-12-04
- Minimum percentage of hosts is rounded up to a whole number. Capacity threshold: e.g. 75% of 40 max sessions, third host starts above 30 sessions per host average.
- Breadth-first recommended for ramp-up, depth-first for off-peak.
- Ramp-down force logoff: host with fewest sessions put in drain mode, users notified, VM deallocated after wait time. Stop condition: VMs have no active or disconnected sessions, or no active sessions.
- Personal pool schedules: disconnect and sign-out timers 0-360 minutes with actions deallocate, hibernate or none; hibernate not supported with FSLogix or app attach.
- Host pools must be in same region as scaling plan and match its host pool type.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-service-alerts
Date: 2026-12-04
- Use Azure Service Health to monitor AVD service issues and health advisories; alerts by email or SMS. Service issue = impacts user connectivity or ability to manage AVD; health advisory e.g. VMs with port 3389 open, feature deprecations.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/custom-image-templates
Date: 2026-12-04
- Custom image templates are built on Azure Image Builder; the JSON template defines source, distribution targets, build properties and customizations; the service generalizes the image with sysprep.
- Output can go to Azure Compute Gallery, a managed image or both. Source can be Marketplace, gallery image, managed image or existing template.
- Built-in scripts include language packs, default OS language, time zone redirection, disabling Storage Sense, FSLogix, Teams optimizations, Office changes, Windows updates.
- Custom scripts must be at a publicly available URI; the build VM needs internet access for built-in scripts.
- A temporary resource group IT_<RG>_<Template>_<GUID> holds a storage account with build logs (packerlogs); it can be deleted after a successful build if logs are not needed.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/create-custom-image-templates
Date: 2026-12-04
- Resource providers to register include Microsoft.DesktopVirtualization, Microsoft.VirtualMachineImages, Storage, Compute, Network, KeyVault, ContainerInstance.
- Use a user-assigned managed identity with a custom RBAC role containing compute gallery and image read/write/delete actions.
- Optional gallery preparation: create an image definition whose generation matches the source image; do not create the version, Azure Virtual Desktop does that.
- Using an existing virtual network: the identity needs access to it and private service policy on the subnet must be disabled.
- Build VM size must match the source image generation. Increase build timeout when built-in scripts trigger Windows Update.
- Removing or uninstalling the Microsoft Store app is not supported.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/windows-11-language-packs
Date: 2026-12-04
- Adding languages to Windows 11 Enterprise images needs the Languages and Optional Features ISO and the Inbox Apps ISO matching the OS version, plus a file share readable from the build VM.
- The sample script disables language pack cleanup tasks and sets BlockCleanupOfUnusedPreinstalledLangPacks to 1 before installing language packs.
- After installation, remove unneeded language experience packs with Remove-AppxPackage if the VM was online, disconnect the share, then sysprep with /oobe /generalize /shutdown.

## URL: https://learn.microsoft.com/en-us/azure/virtual-machines/shared-image-galleries
Date: 2026-12-04
- Publisher, offer and SKU together identify an image definition; each definition needs a unique combination.
- Image definition properties that determine which versions it can hold: OS type, OS state (generalized or specialized) and Hyper-V generation.
- Version replica count, target regions, exclude from latest and end-of-life date can be edited after creation.
- End-of-life dates are informational; users can still deploy versions past that date.
- Specialized images keep the source computer name and accounts.

## URL: https://learn.microsoft.com/en-us/azure/virtual-machines/linux/image-builder-json
Date: 2026-12-04
- Customizers (File, PowerShell, WindowsRestart, WindowsUpdate for Windows) run in template order; one failure fails the whole customization.
- WindowsUpdate customizer can fail with pending restarts or running installs (0x80240016); add a WindowsRestart or wait before it.
- buildTimeoutInMinutes default 240, min 6, max 960; for Windows don't set below 60.
- errorHandling onCustomizerError / onValidationError: cleanup or abort; with abort you must clean up the leftover resources yourself (they remain for troubleshooting).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/host-pool-management-approaches
Date: 2026-12-04
- Management approach is set at host pool creation and can't be changed later; a pool without a session host configuration can't get one afterwards.
- Session host configuration approach is for pooled host pools only: session host configuration, session host management policy, session host update, autoscale.
- Standard management: you create, update and scale hosts yourself (pipelines, scripts); session host update isn't available.
- With session host configuration you can't add session hosts with a registration token; standard management uses a registration token.
- Autoscale and Start VM on Connect work with both; autoscale creates and deletes hosts only with session host configuration.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-validation-environment
Date: 2026-12-04
- Validation host pool lets you test service updates before the service applies them to standard host pools.
- Should match production pools closely; users should connect to it as often; for testing, keep one in place.
- Set in portal under host pool Properties (validation environment = Yes) or Update-AzWvdHostPool -ValidationEnvironment:$true.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/scheduled-agent-updates
Date: 2026-12-04
- Scheduled agent updates: up to two maintenance windows of two hours each; at least one required.
- Disabled by default; configured on an existing host pool; applies to all session hosts in the pool.
- Time zone: pick a specific one or select "Use session host local time" (not selected by default). Portal-created VMs default to UTC.
- Session hosts must be powered on during the window; retried up to four times, then forced. Critical agent updates are forced regardless of window.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/customize-rdp-properties
Date: 2026-12-04
- RDP properties are set per host pool (portal RDP Properties, Advanced tab; semicolon separated); users must refresh resources to see changes.
- PowerShell: Update-AzWvdHostPool -CustomRdpProperty replaces the whole custom string; to add, read current value and append.
- Passing an empty string removes all custom properties.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/add-session-hosts-host-pool
Date: 2026-12-04
- Manual install order: join VM to Entra ID or AD DS, install the Azure Virtual Desktop Agent (paste registration token), then the Agent Boot Loader, restart once host shows Available.
- Standard management pools: keep same VM size, image, name prefix and identity provider across the pool (recommended); pool holds only Azure or only Azure Local hosts.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/agent-overview
Date: 2026-12-04
- Agent Bootloader loads the agent; side-by-side stack is required for reverse connections. The agent installs the side-by-side stack and Geneva monitoring agent.
- Service updates the agent when a new version is available, in flights; a normal update should not disconnect users or shut down the VM.
- Event ID 3277 in Application log = agent update failed.
- With Scheduled Agent Updates, agent, stack and Geneva agent update only in the maintenance window; initial install not affected.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/deploy-azure-virtual-desktop
Date: 2026-12-04
- Portal: Basics tab has Validation environment and Preferred app group type (Desktop or RemoteApp); a desktop application group is created automatically; workspace step can register it to a new or existing workspace.
- Session host VM location must be the same region as the virtual network.
- PowerShell: New-AzWvdHostPool; personal pool uses HostPoolType Personal, LoadBalancerType Persistent, PersonalDesktopAssignmentType Automatic; pooled uses HostPoolType Pooled, LoadBalancerType BreadthFirst, MaxSessionLimit.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/terminology
Date: 2026-12-04
- Workspace is a logical grouping of application groups; each application group must be associated with a workspace for users to see its desktops and apps.
- An application group can only be assigned to a single workspace.
- Only one desktop application group per host pool; multiple RemoteApp groups allowed; RemoteApp groups only with pooled host pools.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/apply-windows-license
Date: 2026-12-04
- Verify with Get-AzVM: licensed VM shows LicenseType Windows_Client; blank means not applied.
- Windows Server session hosts need a Remote Desktop Services license server reachable from the VMs (on-premises or Azure).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/add-session-hosts-host-pool
Date: 2026-12-04
- Pool with session host configuration: add hosts in portal under host pool > Session hosts > Add, enter number of session hosts; PowerShell can't add them at this time.
- Optional there: change the failed session host cleanup policy or drain mode policy (this page gives no values or defaults; for the cleanup policy see host-pool-management-approaches).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/redirection-configure-drives-storage
Date: 2026-12-04
- RDP property drivestoredirect:s; options: none (default), all drives including later ones, Dynamic drives (drives connected later), manual list.
- Most restrictive of host pool property and policy "Do not allow drive redirection" wins; new host pools have drive redirection disabled.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/redirection-configure-usb
Date: 2026-12-04
- Opaque low-level USB redirection needs session host, host pool property (usbdevicestoredirect:s) and local device configured.
- Session host: Intune/GPO "Do not allow supported Plug and Play device redirection" = Disabled.
- Local Windows device: Group Policy "Allow RDP redirection of other supported RemoteFX USB devices from this computer" (Intune version doesn't work as expected).
- Use high-level redirection where possible.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/multimedia-redirection-video-playback-calls
Date: 2026-12-04
- Multimedia redirection needs the Remote Desktop Multimedia Redirection Service and a browser extension (Edge or Chrome) on session hosts, installed from one msi.
- Visual C++ Redistributable 2015-2022 needed on session hosts and local devices; connect with Windows App on Windows 2.0.297.0 or later.
- Protected content is not supported for video playback redirection.

## URL: https://learn.microsoft.com/en-us/windows-app/overview
Date: 2026-12-04
- Windows App runs on Windows, macOS, iOS/iPadOS, Android/Chrome OS, web browsers, Meta Quest.
- Azure Virtual Desktop needs sign-in with a work or school account; personal Microsoft accounts not supported.
- Remote Desktop Services is not supported in Windows App on Windows; Remote PC not supported in web browsers.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rdp-properties
Date: 2026-12-04
- use multimon:i 1 = multiple displays (default). selectedmonitors:s = comma separated display IDs from mstsc /l, contiguous, requires use multimon 1, default all displays.
- screen mode id 1 windowed 2 full screen. smart sizing 1 scales content on resize. dynamic resolution 1 updates resolution on resize.
- audiomode 0 play locally, 1 in session, 2 none. audiocapturemode 1 enables audio capture from local device, default 0.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/autoscale-create-assign-scaling-plan
Date: 2026-12-04
- Policy "Set time limit for disconnected sessions" (Intune or Group Policy, Remote Desktop Session Host > Session Time Limits) signs out disconnected users, reducing used host pool capacity.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/set-up-customize-master-image
Date: 2026-12-04
- Time zone redirection: enable policy "Allow time zone redirection" under Remote Desktop Session Host > Device and Resource Redirection (registry fEnableTimeZoneRedirection=1).

## URL: https://learn.microsoft.com/en-us/universal-print/fundamentals/universal-print-whatis
Date: 2026-12-04
- Universal Print is a cloud print service: no print servers, no print drivers, identities in Microsoft Entra ID, managed in the Azure portal, no VPN needed.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/disaster-recovery
Date: 2026-12-04
- Customer- or partner-managed: session host VMs, profile management (usually FSLogix), applications, user data, user identities.
- Azure Virtual Desktop has no native features for managing disaster recovery scenarios; use e.g. availability zones, Azure Site Recovery, Azure Files redundancy.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/service-architecture-resilience
Date: 2026-12-04
- Microsoft manages web, broker, gateway and resource directory services; customer creates and manages session hosts and identities.
- Region outage of the service: traffic is redirected to the next closest available instance in the nearest region; users can still make new connections.
- Regional database failover: existing connections unaffected, new connections can fail briefly.
- Host pool metadata scope geographical (default) or regional; deployment scope can't be changed after creation.

## URL: https://learn.microsoft.com/en-us/azure/architecture/example-scenario/azure-virtual-desktop/azure-virtual-desktop-multi-region-bcdr
Date: 2026-12-04
- Personal host pools: permanently assigned VM, use replication and backup (Azure Site Recovery replicates personal session hosts to the secondary region). Pooled: VMs stateless, profiles in external storage.
- Active-passive: failover needs admin action; users move from application groups in primary pool to secondary pool, for all application groups.
- Active-active: needs Cloud Cache for near-zero RPO; users must not access both host pools at once; separate workspaces avoid duplicate feed entries.
- Use on-demand capacity reservations in the secondary region to guarantee VM startup; quota alone doesn't guarantee physical capacity.
- Use the same golden image in both regions; store it in Azure Compute Gallery with replicas in both locations.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/session-host-update-configure
Date: 2026-12-04
- Update can be scheduled immediately or up to two weeks ahead. Batch size = maximum number of hosts updated at a time; an initial host is updated first, if it fails the update stops.
- Users get a notification 0 to 60 minutes before sign-out with custom message, then are signed out.
- A paused update can only be resumed; a cancelled update can't be resumed; not resumed within two weeks = cancelled; cancelling midway leaves hosts inconsistent.
- A session host not recoverable after an update gets drain mode enabled. Monitor via portal banner, Get-AzWvdSessionHostManagementsUpdateStatus, Azure Monitor activity log.

## URL: https://learn.microsoft.com/en-us/azure/backup/azure-file-share-backup-overview
Date: 2026-12-04
- Snapshot tier: share snapshots kept on the source share; instant restore of individual files.
- Vault-Standard tier: data transferred to the vault; offsite backup, cross-region recovery, no hard dependency on availability of source data.

## URL: https://learn.microsoft.com/en-us/azure/backup/restore-afs
Date: 2026-12-04
- Restore full share or individual files/folders; to original or alternate location; choose skip or overwrite on conflicts.
- Vaulted backup currently supports only full share recovery.

## URL: https://learn.microsoft.com/en-us/azure/storage/common/storage-disaster-recovery-guidance
Date: 2026-12-04
- Customer-managed unplanned failover: data not yet replicated (after Last Sync Time) is lost; new primary is LRS afterwards, geo-redundancy must be re-enabled.
- Planned failover: no expected data loss, account stays geo-redundant.

## URL: https://learn.microsoft.com/en-us/windows-server/remote/remote-desktop-services/session-host-virtual-machine-sizing-guidelines
Date: 2026-12-04
- Multi-session max users per vCPU: light 6, medium 4, heavy 2, power 1. Multi-session VMs recommended 6-24 vCPUs (4 lowest for stable multi-session, not above 32 cores).
- Single-session: at least two physical cores (typically 4 vCPUs with HT). Graphics-intensive apps and high-resolution displays may need dedicated GPUs.
- Load test with a pilot or simulation; plan for logon spikes and headroom.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/windows-multisession-faq
Date: 2026-12-04
- Windows Enterprise multi-session allows concurrent sessions; reports ProductType 3 like Windows Server, so some installers may block.
- Production use outside Azure Virtual Desktop not allowed by licensing. Does not activate against on-premises KMS.
- Existing Windows Pro/Enterprise VM cannot be upgraded to multi-session; edition change not supported.
- In-place upgrade (e.g. 10 to 11) not supported for pooled session hosts.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/data-locations
Date: 2026-12-04
- Metadata deployment scope Geographical (stored in geography of chosen region) or Regional (single chosen region, replicated to paired region for DR).
- Service objects (host pool, app group, workspace names, UPNs) are customer data stored per that scope; service does not store user/app data, it lives in the Azure region you choose.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/preferred-application-group-type
Date: 2026-12-04
- Pooled host pool user assigned both desktop and RemoteApp groups sees what the host pool's preferred application group type says (Desktop or RemoteApp); not set = Desktop. Portal default Desktop. Can be changed after creation.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/graphics-enable-gpu-acceleration
Date: 2026-12-04
- Supported GPU sizes: NVv3 (HEVC+AVC), NVv4 (AVC only), NVadsA10 v5 and NCasT4_v3 (HEVC+AVC). NC, NCv2, NCv3, ND, NDv2 not generally appropriate. NVIDIA: Azure-distributed GRID drivers, not CUDA.
- AVC full-screen encoding works without GPU; HEVC needs GPU VM, Windows 10/11 hosts, desktop app group (no RemoteApp), multimedia redirection disabled.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/prerequisites
Date: 2026-12-04
- Supported OS (64-bit): Windows 11/10 Enterprise and Enterprise multi-session, Windows Server 2016-2025. Not supported: 32-bit, N, KN, LTSC, Arm64, ephemeral OS disks, VM Scale Sets, Ultra OS disks.
- Session host VNet must be in same region as session host; session hosts can be in any Azure region; RTT under 150 ms recommended.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/app-attach-overview
Date: 2026-12-04
- Registration types: On-demand (default, recommended) partially registers at sign-in, finishes at app start; Log on blocking fully registers each app during sign-in and can slow sign-in.
- Active packages are offered to users; inactive packages are ignored at sign-in.
- Disk images: CimFS, VHDX, VHD (not recommended); CimFS recommended only on Windows 11 session hosts.
- New version can be deployed side by side or in place; users get it at next sign-in; keep old image until users finish.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/app-attach-setup
Date: 2026-12-04
- SMB share in same Azure region as session hosts; host pool needs at least one powered-on session host.
- App attach apps can't be added to a desktop application group via publishing; use a RemoteApp group (ApplicationType MsixApplication) for RemoteApp.
- Update-AzWvdAppAttachPackage replaces the image and keeps the assignments.
- New-AzWvdAppAttachPackage parameters: FailHealthCheckOnStagingFailure, ImageIsRegularRegistration ($false = on-demand), ImageIsActive.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/publish-applications-stream-remoteapp
Date: 2026-12-04
- RemoteApp application sources: App attach, Start menu, File path.
- Microsoft Store apps: use path shell:AppsFolder\<PackageFamilyName>!<AppId> because exe paths change on update; provide a local icon.
- CommandLineSetting DoNotAllow or Require; Require needs CommandLineArgument.

## URL: https://learn.microsoft.com/en-us/microsoft-365-apps/licensing-activation/overview-shared-computer-activation
Date: 2026-12-04
- Shared computer activation: GPO "Use shared computer activation", registry SharedComputerLicensing=1 under HKLM\SOFTWARE\Microsoft\Office\ClickToRun\Configuration, ODT property, or Office Customization Tool.
- Plans: Microsoft 365 Apps for enterprise (E3, E5, A3, A5), Project/Visio plans, Business Premium; not Business Standard; not supported for Apps for business.
- Each user needs a license and signs in with own account.
- Licensing token valid 30 days, renewed automatically; roam with SCLCacheOverride=1 and SCLCacheOverrideDirectory; default %localappdata%\Microsoft\Office\16.0\Licensing; non-SSO environments should roam the folder; SSO recommended.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/install-office-on-wvd-master-image
Date: 2026-12-04
- ODT config for image: 64-bit, channel MonthlyEnterprise, Updates Enabled=FALSE, RemoveMSI, SharedComputerLicensing=1; excludes OneDrive, Teams, Groove, Lync.
- Outlook cached mode settings under HKU ...\outlook\cached mode (load default user hive first), CalendarSyncWindowSettingMonths=1.
- OneDrive per machine: HKLM\Software\Microsoft\OneDrive AllUsersInstall=1, OneDriveSetup.exe /allusers, Run key with /background.
- SilentAccountConfig=1 and KFMSilentOptIn=<tenant ID> under HKLM\SOFTWARE\Policies\Microsoft\OneDrive.

## URL: https://learn.microsoft.com/en-us/microsoftteams/new-teams-vdi-requirements-deploy
Date: 2026-12-04
- New Teams on VDI: install with teamsbootstrapper.exe -p (offline: -p -o <path to teams.msix>), run as admin.
- installTMA installs the Meeting Add-in machine-wide.
- Disable auto-update: HKLM\SOFTWARE\Microsoft\Teams disableAutoUpdate=1.
- Profile folder AppData\Local\Packages\MSTeams_8wekyb3d8bbwe must roam; Folder Redirection and roaming profiles not supported.

## URL: https://learn.microsoft.com/en-us/sharepoint/use-silent-account-configuration
Date: 2026-12-04
- Silent sign-in needs Entra joined or Entra hybrid joined devices; federated needs AD FS; users requiring MFA aren't silently signed in.
- Policy "Silently sign in users to the OneDrive sync app with their Windows credentials" (SilentAccountConfig=1).
- Before sysprep delete HKCU OneDrive values SilentBusinessConfigCompleted, ClientEverSignedIn, PersonalUnlinkedTimeStamp.

## URL: https://learn.microsoft.com/en-us/deployedge/microsoft-edge-on-premises-sync
Date: 2026-12-04
- On-premises Edge sync: policy RoamingProfileSupportEnabled; ConfigureOnPremisesAccountAutoSignIn ties profile to AD account; RoamingProfileLocation moves data.
- Data file profile.pb, default in %APPDATA%/Microsoft/Edge; only supported roaming scenario is profile.pb; %LocalAppData%/Microsoft/Edge roaming unsupported.
- Edge locks profile.pb; use on more than one computer at a time not recommended.
- SyncDisabled has no effect on on-premises sync.

## URL: https://learn.microsoft.com/en-us/sharepoint/redirect-known-folders
Date: 2026-12-04
- KFM policies: "Prompt users to move Windows known folders to OneDrive", "Silently move Windows known folders to OneDrive", "Prevent users from turning off Known Folder Move", "Prevent users from moving their Windows known folders to OneDrive".
- Silent move redirects without user interaction; recommended together with the prompt policy so users get prompted if silent move fails.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/redirection-configure-printers
Date: 2026-12-04
- Host pool RDP property redirectprinters:i: 0 (default) not redirected, 1 redirected. Policy "Do not allow client printer redirection" enabled blocks; most restrictive wins.
- Local device needs the printer driver; session uses Remote Desktop Easy Print driver; redirected printers show as (redirected n).
- RAW printing: SmartRawPrinters:s: takes * or a driver-name prefix; printer redirection must be enabled.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/redirection-configure-camera-webcam-video-capture
Date: 2026-12-04
- camerastoredirect:s: * redirects all cameras, a device instance path redirects specific ones, - excludes a camera.
- Policy "Do not allow video capture redirection" enabled blocks cameras.
- redirected video capture encoding quality:i: 0 high compression (default), 1 medium, 2 low compression with high picture quality. encode redirected video capture:i: default 1.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/redirection-configure-location
Date: 2026-12-04
- redirectlocation:i: 0 (default) uses the remote VM location, 1 uses the local device location.
- Location must be configured on the session host, the host pool RDP property and the local device.
- Session hosts need Windows 11 Enterprise or Enterprise multi-session 22H2 or later.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/redirection-configure-smart-cards
Date: 2026-12-04
- redirectsmartcards:i: default 1 (redirected). Policy "Do not allow smart card device redirection" enabled blocks; most restrictive wins.
- Test in the remote session with certutil -scinfo; it should list the local readers and cards.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/client-device-redirection-intune
Date: 2026-12-04
- Intune app protection applies to Windows App on iOS/iPadOS and Android on managed or unmanaged devices.
- iOS: "Restrict cut, copy, and paste between other apps" = Blocked disables clipboard redirection.
- App protection policies don't override host pool or session host settings; the most restrictive setting wins.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rdp-properties
Date: 2026-12-04
- keyboardhook:i: 0 Windows key combinations apply locally, 1 apply in desktop session when in focus, 2 desktop session only in full screen (default), 3 RemoteApp (Windows client only).
- audiomode:i: 0 play on local device (default), 1 play in remote session, 2 no sound. redirectcomports:i: 0 not available, 1 available.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/customize-feed-for-virtual-desktop-users
Date: 2026-12-04
- Desktop display name: Update-AzWvdDesktop -FriendlyName; default Session Desktop for manually created host pools. App display name: Update-AzWvdApplication or portal.
- Session host friendly name (personal host pools only): Update-AzWvdSessionHost -FriendlyName; default empty; no portal option.
- Required role: Desktop Virtualization Application Group Contributor.

## URL: https://learn.microsoft.com/en-us/windows-server/identity/laps/laps-overview
Date: 2026-12-04
- Windows LAPS manages, rotates and backs up the local administrator password on Entra-joined or AD-joined devices; authorized admins can retrieve it.
- Entra-only joined devices back up only to Entra ID, AD-only devices only to AD; hybrid joined can use either, not both.

## URL: https://learn.microsoft.com/en-us/azure/virtual-machines/disk-encryption-overview
Date: 2026-12-04
- Server-side encryption is always on for OS and data disks at rest; it does not encrypt temp disks or caches; customer-managed keys use a disk encryption set.
- Encryption at host adds temp disk and cache encryption and encrypted flow to storage, without using VM CPU; recommended for new VMs.
- Azure Disk Encryption (BitLocker in guest) uses VM CPU and is scheduled for retirement on 15 September 2028.

## URL: https://learn.microsoft.com/en-us/defender-endpoint/attack-surface-reduction-rules-reference
Date: 2026-12-04
- ASR rule modes include Audit, Warn and Block; Warn is not supported by the LSASS rule.
- Most rules require Microsoft Defender Antivirus; configurable via Intune, Configuration Manager, MDM CSP, Group Policy, PowerShell.
- A rule blocks Office apps (Word, Excel, PowerPoint, OneNote, Access) from creating child processes.
- A rule blocks executable content (e.g. exe, dll, ps1, js, zip) from email client and webmail.
- LSASS rule blocks credential stealing from LSASS memory; not required when LSA protection and Credential Guard are enabled.

## URL: https://learn.microsoft.com/en-us/windows/security/identity-protection/credential-guard/
Date: 2026-12-04
- Credential Guard uses virtualization-based security to isolate NTLM hashes, Kerberos TGTs and domain credentials; counters pass-the-hash and pass-the-ticket.
- Requires VBS and Secure Boot; TPM recommended; VMs must be Generation 2.
- Breaks apps needing NTLMv1, Kerberos DES, unconstrained delegation or TGT extraction.
- Does not protect the SAM (local accounts) or the AD database.

## URL: https://learn.microsoft.com/en-us/azure/defender-for-cloud/defender-for-servers-overview
Date: 2026-12-04
- Plan 1: Defender for Endpoint integration/EDR, attack surface reduction, software inventory, agent-based vulnerability scanning.
- Plan 2 only: agentless vulnerability, malware and secrets scanning, file integrity monitoring, just-in-time VM access, network map.
- Plan 1 can be enabled per resource; Plan 2 is enabled at subscription level and can be disabled per resource.

## URL: https://learn.microsoft.com/en-us/azure/virtual-network/virtual-network-manage-peering
Date: 2026-12-04
- Peerings by themselves aren't transitive: two virtual networks peered to the same third network get no connectivity through it.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/azure-ad-joined-session-hosts
Date: 2026-12-04
- Client PC not Entra joined/hybrid joined/registered (Win 10 2004+) to the same tenant, and web/Android/macOS/iOS clients, need custom RDP property targetisaadjoined:i:1; such connections are restricted to username and password.
- Host pools without session host configuration: Virtual Machine User Login for users, Virtual Machine Administrator Login for admins; scope VM, resource group or subscription.
- Entra joined VMs remove the need for line of sight to a domain controller.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-single-sign-on
Date: 2026-12-04
- Kerberos Server object needed for Entra hybrid joined hosts, and Entra joined hosts in AD DS environments that need on-premises resources such as SMB shares.
- Default RODC Password Replication Policy denies Domain Admins and Administrators: those accounts can't sign in to hybrid joined hosts via SSO; connecting with domain admin is not recommended.
- Consent-prompt device groups must be dynamic groups (needs Entra ID P1 or Intune for Education), up to 10.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/authentication
Date: 2026-12-04
- Three authentication phases: cloud service (Entra ID, Conditional Access enforced), remote session, in-session.
- Smart card sign-in to Entra requires Entra certificate-based authentication or AD FS user certificate authentication.
- Without SSO the client prompts for session host credentials on every connection unless saved in the client.
- External identities require Entra joined session hosts with SSO; no Kerberos/NTLM to on-premises; one-time passcode sign-in not supported.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rbac
Date: 2026-12-04
- Desktop Virtualization Workspace Contributor manages all aspects of workspaces; needs Application Group Reader to see applications in related application groups.
- Desktop Virtualization Reader views all AVD resources without changes; Host Pool Reader and Application Group Reader view only their object type.

## URL: https://learn.microsoft.com/en-us/entra/identity/devices/howto-vm-sign-in-azure-ad-windows
Date: 2026-12-04
- Sign-in to Entra joined VM needs Virtual Machine Administrator Login or User Login; Owner or Contributor alone doesn't grant sign-in.
- Manually adding users to the local Administrators group is not supported; authorize through Azure roles.
- Assigning these roles needs Virtual Machine Data Access Administrator or a role with Microsoft.Authorization/roleAssignments/write, e.g. Role Based Access Control Administrator.
- A system-assigned managed identity must be enabled before installing the sign-in extension.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/azure-local-overview
Date: 2026-12-04
- Azure Local session hosts for data locality (app and user data on-premises), poor connectivity to Azure, legacy on-prem apps; brokering needs connection to the Azure Virtual Desktop service in Azure.
- Can't mix session hosts on Azure and on Azure Local in the same host pool. Not supported standalone outside Azure, multicloud or other Arc-enabled servers.
- Fees: user access rights, Azure Local service fee, AVD for Azure Local fee per active vCPU.
- Requires Azure Local 23H2 or later registered with Azure; OS Windows 11/10 Enterprise (single and multi-session), Windows Server 2025/2022/2019.

## URL: https://learn.microsoft.com/en-us/windows-app/compare-platforms-features
Date: 2026-12-04
- Windows App in web browser (AVD) doesn't support multiple/external monitors, serial and USB ports, smart cards, multimedia redirection; printers and clipboard (text) supported.
- iOS/iPadOS: no printers, serial/USB, multiple monitors. macOS: no serial/USB, scanners, multimedia redirection; no native printer drivers.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/terminology
Date: 2026-12-04
- Personal host pool: each session host assigned to an individual user, max session limit one, profile data can be on the OS disk. Pooled: users aren't assigned to session hosts; use FSLogix; update by redeploying hosts from updated images.

## URL: https://learn.microsoft.com/en-us/azure/azure-netapp-files/azure-netapp-files-service-levels
Date: 2026-12-04
- Service level is a capacity pool attribute: Flexible (new manual QoS pools only), Standard 16, Premium 64, Ultra 128 MiB/s per provisioned TiB.
- Auto QoS: volume throughput limit = pool service level x volume quota. Manual QoS: throughput set per volume, capped by pool size x service level.

## URL: https://learn.microsoft.com/en-us/azure/azure-netapp-files/create-active-directory-connections
Date: 2026-12-04
- SMB volumes need an AD connection on the NetApp account; primary DNS, AD DNS domain name and site name required.
- Admin account: AD DS domain user (not a gMSA) with rights to create computer accounts in the OU.
- Entra Domain Services: use DC IPs as DNS, OU path OU=AADDC Computers, do not enable LDAP over TLS.

## URL: https://learn.microsoft.com/en-us/azure/azure-netapp-files/enable-continuous-availability-existing-smb
Date: 2026-12-04
- Continuous availability is intended for FSLogix profile containers, app attach, Citrix App Layering, SQL Server on Windows.
- Enable on existing volume via Edit; then reboot Windows systems connected to the share, existing sessions are not CA otherwise.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/storage-files-identity-ad-ds-enable
Date: 2026-12-04
- Recommended: AzFilesHybrid module Join-AzStorageAccount, run on a domain-joined device.
- Creates a computer account (default) or service logon account in AD DS representing the storage account; it need not sync to Entra ID.
- Service logon account passwords can expire; update before maximum age.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/understanding-billing
Date: 2026-12-04
- Provisioned v2: storage, IOPS and throughput are provisioned separately; recommended for new deployments. Provisioned v1 ties IOPS and throughput to storage size.
- Pay-as-you-go bills used storage plus transactions.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/storage-files-identity-assign-share-level-permissions
Date: 2026-12-04
- Default share-level permission applies to all authenticated identities, set on the storage account; fallback for identities that cannot be synced (computer accounts, gMSA).
- Specific users/groups get share-level permissions via Azure RBAC; for hybrid identities sync both users and groups from AD DS to Entra ID.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/private-link-setup
Date: 2026-12-04
- Host pool public network access options: enable from all networks; enable public access for end users, use private access for session hosts (feed over public internet, session hosts only via private endpoints); disable public access and use private access (feed and session hosts only via private endpoints).
- Workspace: disable public access and use private access allows feed access only over private endpoints.
- Do not block ports from clients or session hosts to the host pool connection private endpoint; TCP dynamic range 1-65535 is needed.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/private-link-overview
Date: 2026-12-04
- UDP over Private Link is blocked unless you opt in with Allow Direct UDP network path over Private Link (host pool Networking > Public access); required for RDP Shortpath with Private Link (managed networks); RDP Shortpath for public networks via STUN and via TURN must be turned off, otherwise the portal blocks saving.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/rdp-bandwidth
Date: 2026-12-04
- Excel 150-200 Kbps default / 400-500 AVC 444; PowerPoint 4-4.5 Mbps default / 1.6-1.8 AVC 444. Higher frame rate or display resolution raises bandwidth need.
- Dynamic bandwidth allocation uses continuous network detection instead of hard limits and adjusts image quality/frame rate when other apps need bandwidth.
- To limit bandwidth: QoS policy with throttle rate (svchost.exe, UDP, source port 3390); needs RDP Shortpath for managed networks, not supported for reverse connect.

## URL: https://learn.microsoft.com/en-us/azure/vpn-gateway/vpn-gateway-peering-gateway-transit
Date: 2026-12-04
- Hub-side peering: allow gateway or route server in hub to forward traffic to the peered VNet (AllowGatewayTransit). Spoke-side peering: enable spoke to use hub's remote gateway (UseRemoteGateways). Spoke has no VNet gateway of its own. Works with all VPN Gateway SKUs except Basic.

## URL: https://learn.microsoft.com/en-us/azure/firewall/protect-azure-virtual-desktop
Date: 2026-12-04
- To identify a host pool as the source in firewall rules, create an IP Group containing the session hosts.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/autoscale-diagnostics
Date: 2026-12-04
- Autoscale diagnostic settings (scaling plan > Diagnostic Settings, Autoscale logs) send to a storage account or Event Hubs; a storage account must be in the same region as the scaling plan.
- Storage container insight-logs-autoscaling, JSON files; fields include CorrelationID, OperationName, ResultType, Message.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/insights-glossary
Date: 2026-12-04
- Time to connect: from opening a resource until desktop/app is ready; stages Connection and Logon; begins at WVDConnection state started.
- Ends at WVDCheckpoints ShellReady (desktops) or RdpShellAppExecuted (RemoteApp, first app launch only).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/insights-use-cases
Date: 2026-12-04
- Host Performance tab: Input delay by host and Median input delay over time; ideal below 100 ms. Connection Performance tab: RTT by gateway region. Utilization tab: Session history, Session host count. Connection Reliability tab: disconnections vs concurrent connections.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/session-host-status-health-checks
Date: 2026-12-04
- Available: passed all health checks. Needs Assistance: failed a non-fatal check, users can still connect but experience may degrade. Unavailable: VM off or fatal check failed, not load balanced.
- Upgrade Failed: agent couldn't update/upgrade; doesn't affect existing or new sessions.
- Fatal checks: SxS Stack Listener and Domain trust check. App Attach health check and Metadata service check are non-fatal.

## URL: https://learn.microsoft.com/en-us/powershell/module/az.desktopvirtualization/remove-azwvdusersession
Date: 2026-12-04
- Remove-AzWvdUserSession removes a user session (HostPoolName, ResourceGroupName, SessionHostName, Id); -Force forces userSession deletion.
- Disconnect-AzWvdUserSession disconnects a user session. Send-AzWvdUserSessionMessage sends a message (MessageTitle, MessageBody, UserSessionId).

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/insights-costs
Date: 2026-12-04
- Insights cost depends on GB ingested into Log Analytics plus retention; performance counters should be 80-99% of ingestion; AVD diagnostics are a tiny share (under 1% of storage costs) and should be kept.
- Reduce cost: designated workspace, shorter retention, fixed pricing tier, daily ingestion cap, remove excess counters or lower their frequency.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/deploy-azure-virtual-desktop
Date: 2026-12-04
- Session host configuration prerequisites: a key vault with secrets for the VM local administrator account and, for AD DS join, the domain join account; one secret for each username and password.
- Custom configuration PowerShell scripts in a session host configuration (run after an update): the script URL must be resolvable from the public internet.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/host-pool-management-approaches
Date: 2026-12-04
- Session host management policy, failed session host cleanup policy: determines whether to keep none, some, or all session hosts that encounter an error during session host creation; Azure portal default value KeepAll; doesn't apply to session host update.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/configure-host-pool-personal-desktop-assignment-type
Date: 2026-12-04
- Unassign or reassign a personal desktop: portal (session host > Unassign user / Assign to a different user) or Azure PowerShell (Invoke-AzRestMethod PATCH on the session host, assignedUser); Azure CLI cannot unassign or reassign.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/start-virtual-machine-connect
Date: 2026-12-04
- Configuring Start VM on Connect on a host pool requires the Desktop Virtualization Host Pool Contributor role.

## URL: https://learn.microsoft.com/en-us/azure/storage/files/storage-files-prevent-file-share-deletion
Date: 2026-12-04
- Soft delete for Azure file shares protects against accidental deletion of an entire file share; works only at share level, not for individual files (use share snapshots or Azure file share backup for files).
- Enabled at storage account level for all shares; on by default for new accounts. Retention default 7 days, configurable 1-365.
- Undelete restores the share and its contents including snapshots to the state before deletion.

## URL: https://learn.microsoft.com/en-us/azure/virtual-desktop/clipboard-transfer-direction-data-types
Date: 2026-12-04
- Clipboard transfer can be disabled per direction or limited to data types (plain text; plus images; plus RTF; plus HTML); applies on the session host regardless of client.
- Intune/GPO settings "Restrict clipboard transfer from server to client" and "... from client to server", computer or user scope; if both configured, the stricter applies; restart session hosts.
- Host pool RDP properties must allow clipboard redirection, otherwise the clipboard is blocked completely; direction settings only narrow it.
- GPO settings need Windows 11 23H2 or later; registry values SCClipLevel and CSClipLevel (0 disables).
