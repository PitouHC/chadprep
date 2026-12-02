# Changelog

## 0.3.0 (2026-12-02)

- Save game: save progress, XP and achievements to a JSON file and load it again. Loading merges per question (the more recent entry wins) and keeps the best XP and stats.
- MS-700: 35 questions closing outline gaps: calling and voicemail policies, Audio Conferencing, emergency calling, meeting themes, virtual appointments, Copilot in meetings, Defender for Office 365, multitenant organizations, external access per user, Teams Advisor, frontline teams, device configuration profiles and roles.
- MS-700: 13 questions on legacy topics that still appear in practice questions: Skype for Business coexistence modes, interop, Teams live events retirement.
- Gamification: XP per answer, ten levels, 18 achievements, mastery per skill and focus area (correct twice in a row), profile page, level badge in the header.

## 0.2.0 (2026-12-02)

- MS-700: 34 new questions for "Configure and manage a Teams environment": group expiration, naming and creation, archive and restore, storage locations, policy assignment, external access, guest access, shared channels.
- New focus areas: Governance & lifecycle, External collaboration.
- MS-700: 29 new questions for "Manage teams, channels, chats, and apps": teams from groups, templates, org-wide teams, private channels, messaging policies, app availability, setup policies, custom apps, app store.
- New focus areas: Creating and managing teams, Channels & chats, Apps.
- MS-700: 19 new questions on network planning, call quality, reports, alert rules and client troubleshooting. All four domains now have questions.
- New focus areas: Network, Monitoring & reports, Client troubleshooting.
- Case studies: shared scenario text shown above the question in practice, simulation and review. MS-700: three case studies (Northwind Traders, Woodgrove Bank, Tailspin Toys) with 24 questions.
- MS-700: 31 new questions on meetings and events, security and compliance (admin roles, retention, DLP, information barriers, communication compliance, Conditional Access) and devices (Teams Rooms, remote provisioning, VDI). Every skill of the outline now has questions.
- MS-700: 14 more questions on audit, guest monitoring, feedback, sign-in errors, client updates, client health and update policies (public preview).
- Quality pass: options rebalanced so the right answer isn't the longest one, Yes/No statements are shuffled and their patterns varied. New tool `tools/quality.py` lists such patterns.

## 0.1.0 (2026-12-02)

- First version: practice by official domain or focus area, exam simulation with timer and domain weighting, results with review.
- MS-700: outline as of 2026-10-27, 55 questions on Teams Phone (voice apps, call queues, auto attendants, PSTN, numbers and licensing, dial plans, voice routing), explanations in German and English.
- Content validation (`tools/validate.py`), logic tests, GitHub Actions for validation and GitHub Pages.
