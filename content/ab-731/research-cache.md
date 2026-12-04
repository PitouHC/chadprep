# Research cache: AB-731
# Auto-maintained by chadprep-author skill. Append only — never edit existing entries.

## URL: https://learn.microsoft.com/en-us/azure/ai-foundry/responsible-ai/openai/transparency-note
Date: 2026-12-03
- Tokens: words or chunks of characters the model splits text into; both input and output tokens are billed
- Fabrication: models can generate plausible-sounding but factually inaccurate content; Azure OpenAI does not fact-check
- Bias types: allocation (e.g. hiring), stereotyping (translation), quality-of-service (non-English worse), demeaning
- Quality-of-service bias: non-English languages may perform worse; models trained primarily on English data
- High-stakes domains (healthcare, legal, financial): require human oversight; autonomous decisions not recommended
- Recency limitation: not suitable for up-to-date info without grounding to current sources
- Scalability and automation: core business value of generative AI — produce content at high volume without proportional manual effort
- Autoregressive architecture: predicts most probable next token based on prior context (not rule-based)

## URL: https://learn.microsoft.com/en-us/azure/foundry-classic/concepts/fine-tuning-overview
Date: 2026-12-03
- Use cases: Domain Specialization, Task Performance, Style and Tone, Instruction Following, Compliance and Safety, Language/Cultural Adaptation
- Start with 50–100 high-quality examples for initial testing; 500+ for production
- Three techniques: SFT (broadest use cases), DPO (style/preference), RFT (objective domains like math — o4-mini only)
- Fine-tuning vs scratch: fine-tuning avoids high cost and complexity of training from scratch
- Remove PII and sensitive information from training data
- Serverless option: consumption-based pricing starting at $1.70/M input tokens; no GPU quota needed
- Managed compute: bring own VMs, wider model range but more operational responsibility

## URL: https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ai/strategy
Date: 2026-12-03
- Three AI types: Traditional AI (predictions, classification, anomaly detection); Generative AI (creates content on request); Agentic AI (uses models + tools to pursue a goal)
- AI types can work together: e.g. agentic AI uses generative AI to interpret requests and traditional AI for predictions
- Two broad adoption purposes: enhance individual efficiency; automate business functionality
- Decision tree: M365 Copilot for individual productivity; Copilot Studio (SaaS) for agents with low-code; Foundry (PaaS) for custom AI apps
- Extensibility tools: use when already on M365 Copilot and need specialised knowledge/agents
- Without a clear strategy: teams experiment without producing value; AI investment becomes fragmented
- AI access requirements: Microsoft Copilot = M365 licence + Copilot licence; Foundry = Azure account; Copilot Studio = standalone or add-on licence

## URL: https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ai/plan
Date: 2026-12-03
- First step in AI adoption: use case identification (not technology selection)
- Use case types: individual work (aligns to Copilot); business automation (needs system integration)
- AI maturity levels: Level 1 = any Copilot; Level 2 = fine-tuning + simple custom apps; Level 3 = RAG in Foundry; Level 4 = large models on VMs/AKS
- AI maturity mismatch is a named cause of project failure
- Data quality directly impacts model performance and determines which use cases are feasible
- Three ways to build AI skills: develop internally (AI learning hub), recruit externally, use Microsoft partners
- PoC: start with internal, non-customer-facing projects; use results to refine use case priorities; document lessons learned
- Timeline planning: add 20–30% contingency buffer; Copilots deliver ROI in days–weeks; custom Azure AI/ML workloads take weeks–months
- Responsible AI: embed from the beginning — not after go-live
- GenAIOps/MLOps: implement for deployment tracking and performance monitoring of AI workloads

## URL: https://learn.microsoft.com/en-us/copilot/plan/copilot-overview
Date: 2026-12-03
- License tiers: Copilot Chat (Basic) — web data, included with eligible M365; M365 Copilot (Basic) — in-app without add-on; M365 Copilot (Premium) — full add-on with auto Graph grounding
- Copilot Chat (Basic): web data only by default; to use org data must upload file or use pay-as-you-go agent
- M365 Copilot (Premium): automatically grounds in Microsoft Graph + Work IQ; includes Purview, SAM, semantic indexing
- Enterprise Data Protection (EDP): applies to ALL licence tiers when signed in with Entra accounts
- European Union Data Boundary (EUDB): available for all Copilot licences for EU users
- Work IQ: intelligence layer enabling agents to reason over org data; can be turned on or off; when off, responses not enriched with emails/files/meetings
- Microsoft Purview (Premium): classifies data by sensitivity, prevents unauthorised sharing, reviews Copilot prompts and responses
- SharePoint Advanced Management (SAM) (Premium): reduces oversharing, cleans up inactive sites, improves Copilot response quality
- Declarative agents grounded in public websites: included with Copilot Chat at no extra cost
- Agents using org data: pay-as-you-go only
- Copilot Cowork: carries out tasks across M365 environment on user's behalf; usage-based billing, requires Premium
- Model selection: Auto (router); Quick response (simple questions, speed); Think deeper (complex questions, advanced reasoning model)
- Copilot Chat usage report: total/daily active users, prompts, 7/30/90/180-day views
- Microsoft Security Copilot: independently licensed; incident response, threat hunting, intelligence gathering
- GitHub Copilot: independently licensed; coding assistant

## URL: https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview
Date: 2026-12-03
- RAG challenges: query understanding, multi-source data access, token constraints, response time, security and governance
- Token constraints: LLMs accept limited tokens; retrieval must return relevant, concise results — not full document dumps
- Security/governance: opening private content to LLM requires granular access control
- Multi-source: enterprise content spans SharePoint, databases, blob storage — RAG creates unified search corpus
- Content preparation: RAG quality depends on how content is prepared for retrieval (chunking + vectorisation)
- Chunking: subdivides large documents so portions can be matched independently
- Vectorisation step: creates embeddings used for vector queries
- Hybrid search: combines keyword and vector search for maximum recall across terminology differences
- Access control: users and agents must only retrieve content they are authorised to see

## URL: https://learn.microsoft.com/en-us/microsoft-copilot-studio/fundamentals-what-is-copilot-studio
Date: 2026-12-03
- Copilot Studio: graphical, low-code studio for building agents and workflows; usable without extensive technical background
- Building blocks: Agents (AI assistants handling conversations and tasks), Workflows (drag-and-drop automation), Agent flows (established flow format)
- Channels: Teams, Microsoft Copilot, websites, mobile apps, and other channels
- Three harnesses: Microsoft Copilot harness (reasoning-heavy, multi-step, complex business processes); Customer Conversation harness (voice/chat, defined topics + escalation); Standard harness (rule-based, NLU topics)
- Build with natural language (preview): describe the goal, Copilot Studio determines the right agent/workflow combination
- Not intended for medical device use or emergency calls

## URL: https://learn.microsoft.com/en-us/azure/foundry/concepts/billing-concepts
Date: 2026-12-03
- Pay-as-you-go: billed by token usage, no commitment, suited for unpredictable or low usage
- Provisioned throughput: dedicated capacity, billed hourly per PTU whether or not requests are processed; suited for high-volume production with predictable latency
- Commitment tiers: fixed fee for committed usage level, overage billed at extra rate; suited for steady predictable volume
- Batch processing: for large, non-time-sensitive jobs; not for interactive/low-latency workloads

## URL: https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/prompt-engineering
Date: 2026-12-03
- Prompt components: Instructions (most important), Primary content (main text to transform), Supporting content (contextual extras like date/preferences), Examples (few-shot), Cue (output primer at end of prompt)
- System message: in Chat Completion API, instructions take the form of the system message
- Zero-shot: no examples in prompt; one-shot: one example; few-shot: multiple examples (conditions model for current inference only — no permanent change)
- Temperature: higher (e.g. 0.7) = more random/divergent; lower (e.g. 0.2) = more focused/concrete
- Instructions placement: tell the model the task at the beginning, before context and examples
- Recency bias: information at end of prompt may have more influence; mitigate by repeating instructions at end
- Cue/output primer: a few words at end of prompt that jumpstart the model's output format
- Break task down: LLMs perform better when complex tasks are split into smaller steps
- Chain of thought: instruct model to proceed step-by-step, present all steps — reduces inaccuracy for complex reasoning
- Grounding + citations: asking model to cite sources makes statements more likely correct (requires two errors to fabricate)

## URL: https://learn.microsoft.com/en-us/azure/well-architected/ai/design-principles
Date: 2026-12-03
- No anonymous endpoints: require authentication for all inferencing endpoints including system-to-system
- Protect the model: trained on sensitive data → model itself can leak training data; needs highest protection
- RBAC: implement for both control and data planes, covering user and system-to-system communication
- Security layers: application security (early in lifecycle), data security (encrypt at rest and in transit by sensitivity)
- Automate model decay detection: monitoring alerts when responses deviate; retrain as needed
- MLOps practices: CI/CD for model pipelines; automated monitoring with logging, auditability, actionable alerts

## URL: https://learn.microsoft.com/en-us/azure/well-architected/ai/responsible-ai
Date: 2026-12-03
- Prompt injection / jailbreaking: recognised concern for AI workloads; some users try to misuse model for unintended purposes
- Content inspection: apply to BOTH user inputs and model responses; filter inappropriate content in both directions
- User data encryption: encrypt at every stage of the data processing pipeline from the moment user enters data

## URL: https://learn.microsoft.com/en-us/azure/search/retrieval-augmented-generation-overview (addendum)
Date: 2026-12-03
- Agentic retrieval: use when client is an agent/chatbot, highest relevance needed, queries are complex or conversational, structured responses with citations wanted, building new RAG implementations
- Classic RAG: use when simplicity and speed are priorities, no knowledge-base orchestration needed, existing orchestration code to preserve, fine-grained control over query pipeline needed

## URL: https://learn.microsoft.com/en-us/azure/foundry/what-is-foundry
Date: 2026-12-03
- Foundry: unified platform for agents, models, and tools with built-in enterprise capabilities (tracing, monitoring, evaluations, RBAC, networking, policies)
- Model catalog: access to 10,000+ models from Microsoft, OpenAI, Anthropic, Meta, and others
- Two agent types: prompt agent (declarative, Foundry hosts it, no code/containers needed) vs hosted agent (bring own code/framework in a container, maximum control)
- Build spectrum: start declarative with prompt agents, move to hosted agents (full code) as needs grow
- Enterprise features: Observability (tracing, evaluation, monitoring dashboards), Governance & Security (Entra RBAC, content filters, network isolation, Azure Policy), one management plane
- Foundry portal: for prototyping prompts and building prompt agents without writing code; also supports SDKs (Python, C#, JavaScript, Java)
- Foundry Tools = former Azure AI Services (rebranded)
- For simple/focused tasks (classification, sentiment): start with smaller, cost-effective mini models
- For complex/sophisticated tasks (language translation, domain adaptation): start with larger models like GPT-4.1

## URL: https://adoption.microsoft.com/en-us/copilot/define-your-ai-champion-role-and-charter/
Date: 2026-12-03
- Champions: trusted changemakers who experiment with AI, demonstrate its value, make adoption approachable
- Champions complement IT/compliance/adoption teams — do not replace them
- Role must be defined with clear expectations and a reason to participate; enthusiasm alone is not enough
- Champions connect organisation-wide adoption efforts with day-to-day work of individual teams

## URL: https://learn.microsoft.com/en-us/dotnet/ai/conceptual/understanding-tokens
Date: 2026-12-03
- A tokenizer splits text into tokens: words, character sets, or combinations of words and punctuation
- Token limit covers input and output together (combined context window)
- Smaller tokens (character/subword) mean more tokens, more processing, less room under a fixed limit
- Token-based pricing: request cost depends on number of input and output tokens; they can be priced differently
- Generative AI services enforce a tokens-per-minute (TPM) limit; can vary by region and model

## URL: https://learn.microsoft.com/en-us/azure/foundry/concepts/foundry-models-overview
Date: 2026-12-03
- Catalog has 10,000+ models: foundation, reasoning, small language, multimodal, domain-specific, industry
- Two categories: Foundry Models sold by Azure, and models from partners and community
- Choosing a model depends on use case/requirements, support expectations, innovation or specialization needs
- Azure-sold models: hosted and sold by Microsoft under Microsoft Product Terms, with Microsoft support and enterprise SLAs
- Partner/community models: developed and supported by external providers, vast majority of catalog, billed through Azure Marketplace
- Serverless deployments typically billed per token; managed compute billed by VM core hours

## URL: https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/overview-copilot-connector
Date: 2026-12-03
- Copilot connectors bring external line-of-business data into Microsoft 365 Copilot so users can search and reason over more enterprise content
- Synced connectors ingest and index external content into Microsoft Graph, with semantic indexing
- Federated connectors use MCP to retrieve content in real time at query time; no content is synced or stored in Microsoft Graph
- Connectors power Microsoft 365 Copilot and other experiences, including Microsoft Search, Copilot in Excel and the Researcher agent
- Synced connectors: AI administrator registers an app and grants admin consent

## URL: https://learn.microsoft.com/en-us/copilot/manage/researcher-agent
Date: 2026-12-03
- Researcher handles complex, multi-step research tasks and delivers comprehensive, source-cited reports with visuals, charts and organized sections
- Draws on web and work content (files, emails, meetings, chats the user has access to); respects existing permissions, policies and compliance
- Designed for deeper reasoning; takes longer than standard Copilot, which is optimized for speed
- Found under Agents in Chat in the Microsoft Copilot app
- Tips: be specific in prompts; define search scope (workplace, web or both); Researcher may ask clarifying questions

## URL: https://learn.microsoft.com/en-us/copilot/microsoft-365/microsoft-365-copilot-privacy
Date: 2026-12-03
- Copilot only surfaces organizational data the individual user has at least view permissions to
- Prompts, responses and Microsoft Graph data are not used to train foundation LLMs
- Prompts and responses incl. citations are stored as Copilot activity history, encrypted at rest, not used for training
- Admins can view/manage stored data with Content search or Purview and set retention policies with Purview
- Users can delete their Copilot activity history in the My Account portal
- Admins control which agents are allowed in the organization; users can only access agents the admin allows and that they installed or were assigned
- Customer feedback is optional and not used to train foundation LLMs

## URL: https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/agents-overview
Date: 2026-12-03
- Agents are specialized AI assistants for specific domains; can retrieve information, summarize data or take actions
- Declarative agents use your instructions, knowledge and actions with Copilot's orchestrator and models; no additional hosting; low-code Agent Builder
- Custom engine agents bring your own orchestrator and models; need additional hosting outside Microsoft 365 (e.g. Azure) at additional cost
- Custom engine agents built with Copilot Studio (low-code) or pro-code (Visual Studio, VS Code, Agents Toolkit)
- Custom engine agents support proactive messaging; declarative agents do not

## URL: https://adoption.microsoft.com/en-us/copilot/define-your-ai-champion-role-and-charter/
Date: 2026-12-03
- Champion responsibilities: model responsible Copilot use, create and share reusable prompts and workflow examples, gather feedback on questions and blockers, facilitate conversations and demos, connect teammates with experts and approved resources
- Champions do not own IT support, licensing, security and compliance approvals, formal training, adoption strategy or business outcomes
- No single champion profile; strong candidates are curious, credible early adopters with peers' trust who learn by doing
- Charter contents include role purpose, value for champions, responsibilities, what champions do not own, support and escalation paths, development and recognition, participation expectations (time commitment, frequency)

## URL: https://learn.microsoft.com/en-us/azure/foundry/concepts/authentication-authorization-foundry
Date: 2026-12-03
- Foundry supports two authentication methods: Microsoft Entra ID and API keys
- Use Microsoft Entra ID for production workloads (conditional access, managed identities, least-privilege RBAC)
- API keys: for rapid prototyping and isolated tests; cannot express user identity, hard to scope and audit
- Entra ID only: Agents service, Evaluations, managed identity, least-privilege RBAC, per-request user attribution
- Managed identities (system or user-assigned) are Entra ID only and enable secretless auth

## URL: https://learn.microsoft.com/en-us/azure/foundry/fine-tuning/overview
Date: 2026-12-03
- Training adjusts the model's weights rather than adding examples to each prompt
- Benefits: better accuracy from more examples than fit in a prompt, less prompt overhead (lower token cost and latency), consistent style and structure, better tool use
- Benefits are not guaranteed; compare the fine-tuned model with a baseline using held-out evaluation
- Costs: training and hosting; training does not replace retrieval for current information or application-level safety controls
- Challenges: data quality, overfitting, budgeting for repeated runs; training is iterative

## URL: https://learn.microsoft.com/en-us/microsoftsearch/semantic-index-for-copilot
Date: 2026-12-03
- Semantic index is generated from content in Microsoft Graph; finds related results beyond exact keyword matches
- Tenant-level index is generated from text-based SharePoint Online files; only surfaces results to users who already have access
- Indexing does not change access permissions; honors user identity-based access boundaries
- No admin setup needed: indexing is enabled automatically and cannot be disabled
- Admins can exclude a SharePoint site via "Allow this site to appear in search results" = No (removes it from Microsoft Search and semantic index)

## URL: https://learn.microsoft.com/en-us/copilot/microsoft-365/manage-public-web-access
Date: 2026-12-03
- Web search: Copilot generates a short search query and sends it to Bing; full prompt, entire M365 files and Entra identifiers are not included
- Generated queries are not used to improve Bing, create ad profiles or train foundation models
- Admin control: "Allow web search in Copilot" policy in Cloud Policy service; enabled everywhere, disabled everywhere, or disabled in Work mode only
- User control: "Web content" toggle, on by default when web search is enabled

## URL: https://learn.microsoft.com/en-us/azure/search/search-what-is-azure-search
Date: 2026-12-04
- Content reaches an index either pushed directly or pulled with an indexer or logic app
- Indexer sources include Blob Storage, Cosmos DB, SharePoint and OneLake, among others
- AI enrichment during indexing can chunk text, generate vectors and apply other transformations
- Knowledge sources can be indexed or remote; remote sources bypass indexing and are queried live
- Choose indexed or remote access based on freshness, latency and compliance needs

## URL: https://learn.microsoft.com/en-us/azure/ai-services/computer-vision/overview
Date: 2026-12-04
- Image Analysis 4.0 service is deprecated and will be retired on September 25, 2028; calls fail afterwards, Microsoft points to a migration guide
- OCR Read API extracts printed and handwritten text from photos and documents

## URL: https://learn.microsoft.com/en-us/azure/foundry/concepts/foundry-models-overview
Date: 2026-12-04
- Managed compute: model weights deployed to dedicated virtual machines, billed by VM core hours, requires VM quota
- Serverless deployment: Microsoft hosts the model behind an API, billed for inputs and outputs, typically in tokens
