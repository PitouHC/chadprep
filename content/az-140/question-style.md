# AZ-140 question style: hands-on design and operation of Azure Virtual Desktop

The candidate is a server or desktop administrator who designs, deploys and maintains Azure Virtual Desktop desktops and remote apps. They work with Azure, Microsoft 365, security and Azure Local administrators, and use the portal, templates, scripting and command-line tools. They are expected to choose and configure; they are not developers or enterprise-wide architects.

## Write questions like these

- A requirement drives a design choice: e.g. which storage service, identity scenario or host pool setup fits a given user group, with cost, performance or admin effort as the constraint.
- Configure to meet a behaviour: users need something at sign-in or in a session (redirection, timeouts, single sign-on); decide which setting to change and where.
- Troubleshoot a symptom: users cannot connect, sign-in is slow, a profile does not load; decide what to check or fix first.
- Least privilege and security: an admin or user needs access; decide which role, assignment or protection achieves it without granting more.
- Image and update operations: a new app or patch must reach session hosts; decide the sequence of steps or the tool.
- Resiliency and capacity: an outage, a usage peak or idle cost must be handled; decide on scaling, replication or backup.

## Do not write

- General Azure administrator basics without a virtual desktop context.
- Developer topics such as building custom clients or calling APIs in code.
- Trivia: portal blade names, price figures, or version numbers nobody needs to decide anything.
- Deep Active Directory, networking or Intune design that does not affect session hosts or users.
- Retired or classic features, unless the question is about moving away from them.

## Case studies

A fictional company with several sites or regions and distinct user groups (e.g. task workers, developers, graphics users, contractors). Describe the current environment (identity, network connectivity, existing profiles and apps), planned changes, and requirements for user experience, security, cost, administration and recovery. Questions should need details from several parts of the profile.

## Type mix

- `yesno`: whether proposed settings, role assignments or designs meet a stated requirement; vary the outcomes.
- `multi`: sets of steps, prerequisites or settings that are all needed for one goal.
- Single choice: picking the one service, tool or setting that fits the constraints.
