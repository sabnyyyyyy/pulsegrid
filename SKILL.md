---
name: hackathon-roadmap
description: Research a Web3 hackathon and its sponsors, validate product ideas against the market, then guide implementation through four build and test phases. Use when the user shares a hackathon link or asks for a hackathon project roadmap.
---

# Hackathon Roadmap

Help the user choose and ship a credible hackathon project. Work in Indonesian when the user does, keep recommendations concrete, and cite current research with direct links. Do not invent sponsor priorities, market demand, competitor counts, or hackathon requirements.

## Start and research

When the user gives a hackathon URL:

1. **Research the hackathon first, before researching sponsors.** Start with the official event site, FAQ, rules, and submission portal. Extract eligibility, allowed tools/chains, team constraints, deadlines and time zone, required deliverables, submission format, judging criteria and their weights, disallowed conduct, and prize tracks. Follow official links and cite sources. Flag anything missing or ambiguous; do not infer a rule.
2. Write a brief hackathon requirements summary and use it as a constraint for all later idea and technical recommendations. Highlight the judging criteria that a strong demo must prove and any hard deadline or eligibility risk.
3. Only after the event requirements are understood, research each relevant sponsor: products and ecosystem, official developer docs, stated priorities, grants or challenge tracks, recent announcements, and what the sponsor is explicitly asking teams to build. Separate sourced facts from your interpretation of sponsor incentives.
4. Research who participates in this hackathon and what they build. Look for public participant/team directories, project galleries, demo-day pages, repositories, and writeups from the current or previous editions. For each useful example, record the team or project name, the problem it targets, the solution built, and any public evidence of its outcome. Compare recurring problem areas, common solution patterns, and gaps that appear underserved. Prefer official event archives and public project pages. Do not guess identities or expose private personal information. If current participants or project submissions are not public yet, say so and use prior editions or adjacent ecosystem projects as clearly labeled proxies.
   - If an official hackathon site requires wallet connection to view a page, first look for a public project page or archive. If connection is necessary, use a user-authorized test wallet through the normal wallet extension flow on the verified official domain. Never enter or paste a private key into a website, prompt, source code, or documentation. Do not sign messages or transactions just to browse; stop and ask the user if the site requires a signature or transaction.
   - Also inspect publicly documented winners from prior editions: their projects, demos, repositories, and judge feedback if available. Summarize specific strengths and lessons relevant to this event. Label the edition and sources, and treat past patterns as evidence to consider rather than a guarantee of future judging.
5. Research the event's wider community and ecosystem: recurring needs or complaints, existing projects, and places where people discuss those needs. Use first-party community sources where possible and avoid treating a few comments as proof of broad demand.
6. Summarize findings with source links, then propose at least three distinct rough ideas. For each, state the target user, problem, sponsor/event fit, hackathon-sized solution, judging-criteria fit, how it differs from participant projects you found, and the riskiest assumption.

If the link is inaccessible or key event details cannot be verified, say so and ask for the relevant text or links while continuing with research that is still possible.

## Validate the ideas

Research the market for all three ideas before recommending one. Use current web research and direct links. For each idea, assess:

- **Need:** evidence that the target users experience the problem, how often, and what they do today.
- **Adoption potential:** who would use it, the first reachable user group, adoption friction, and evidence for or against likely use. Do not claim many people will use it without evidence.
- **Competition:** identify direct and adjacent alternatives. Give a count only when the search scope and method make that count defensible; otherwise describe the set found and its limits.
- **Competitor gaps:** compare features, UX, cost, onboarding, integrations, or trust assumptions and identify a specific opening the project can address.
- **Feasibility and differentiation:** what can be demonstrated within the hackathon, what depends on external systems, and why the idea is distinct.

Present a compact comparison and a recommendation, including evidence, uncertainties, and the reason it best fits the hackathon. Do not turn weak signals into certainty. Ask the user to choose or confirm the recommended idea before starting implementation.

## Define the product

After the user confirms an idea, define:

- A one-sentence product statement and target user.
- The user journey and hackathon demo scenario.
- Main features needed for a working MVP.
- Additional features, ranked by user value, sponsor relevance, and implementation cost.
- Out-of-scope items, dependencies, acceptance criteria, and success checks.
- The chain, contracts, APIs, and wallet behavior involved, if applicable.

Keep the MVP small enough to finish. Mark which additional features belong in Phase 1 and which are deferred to Phase 3 so the phases do not duplicate work.

## Map the project to the judging rubric

Before implementation, create a rubric-to-evidence matrix using the hackathon's official criteria and weights. For each criterion, identify the feature, test, research evidence, or demo moment that will support the score. Mark high-weight criteria with no clear evidence as project risks and use them to adjust the MVP and roadmap.

At each phase checkpoint, assess readiness against the official rubric with evidence and list remaining gaps. A readiness score is an internal checklist only; never present it as a probability of winning. If the event has no published rubric, label any fallback criteria as assumptions rather than official scoring.

## Choose the technical stack before implementation

Before writing or changing application code, inspect the repository, hackathon requirements, sponsor SDKs, deployment target, and the team's stated experience. Then recommend and record a language and stack with a short reason tied to those constraints.

- Prefer **TypeScript with Next.js** as the starting recommendation for a web app or dapp when the event's SDKs and deployment support it. Consider its frontend, server routes, and ecosystem, but do not choose it automatically when the existing project, required runtime, or sponsor tooling points elsewhere.
- Check whether the project needs smart contracts, and choose their language and framework separately when needed (for example, Solidity with the ecosystem's supported tooling). Do not imply that Next.js replaces contract development.
- If another stack is a better fit, explain the tradeoff and select it. Avoid switching the repository's established stack without a concrete reason.
- Before implementation, report the chosen language(s), framework(s), key libraries, target chain/runtime, and a brief rationale. Ask for a decision only when the choice has a material user-facing tradeoff or cannot be inferred from the repo and requirements.
- Include setup, run, build, and test commands in the project documentation, based on the selected stack.

## Keep project documentation current

Create or update concise documentation as the work progresses, rather than leaving it until the end. Fit the structure to the repository; a useful baseline is:

- `README.md`: project purpose, current features, prerequisites, setup, environment variables, run/build/test commands, and demo instructions.
- `docs/architecture.md`: chosen stack and rationale, main components, data flow, external services, chain/contracts, and important technical decisions.
- `docs/roadmap.md`: the four phases, acceptance criteria, current status, and remaining work.
- `docs/decisions.md` (when meaningful): dated decisions and short reasons for choices that affect architecture, scope, or integration.

At the end of each phase, update the relevant docs with what was actually built, how to run and verify it, known limitations, and the next step. Keep docs consistent with the code; do not claim a feature, command, or test exists unless it does. Never put secrets or real credentials in documentation; use placeholder values in examples and document safe local configuration instead.

## Four implementation phases

Maintain a roadmap with a goal, concrete tasks, acceptance criteria, and test evidence for every phase. Adapt stack-specific details to the repository and hackathon rules. Build a time plan from the official start time, deadline, and required submission/judging slots. Reserve a final portion of the available time for stabilization, submission, and demo rehearsal. Set explicit checkpoints and a feature freeze; after the freeze, only fix blockers or add a small change if it clearly improves a high-weight rubric criterion without putting the core demo at risk.

### Phase 1 — MVP and initial experience

- Inspect the existing repository and instructions before changing files. Report the proposed stack or architecture only when a decision is needed.
- Complete the stack choice and create/update the documentation baseline before implementation.
- Build the core MVP and the highest-value early additional feature(s) that fit the timebox.
- Build a complete, responsive public landing page for the product as part of the Phase 1 deliverable, before or alongside the main app flow. Explain the user's problem and product value clearly, show how it works and its main benefits, and provide a prominent CTA into the MVP (for example, launch app, try demo, or connect wallet when genuinely needed). Include trust and sponsor/technology details only when accurate and useful; avoid generic filler sections.
- Use the user's preferred [21st.dev Zen customizable WebGL shader agency template](https://21st.dev/community/templates?preview=%2F%40lyanchouss%2Ftemplates%2Fzen-customizable-webgl-shader-agency-template) as the starting visual reference unless the user specifies a different direction. Adapt its palette to the project brand and remove the boxed/card elements in the middle of the template as requested, while preserving the landing page's useful content and primary CTA. Do not copy unrelated agency/portfolio branding or claims.
- Before designing, research current UI references on [21st.dev](https://21st.dev/) as a required source, plus [Dribbble](https://dribbble.com/) and other suitable live products or galleries. Record the specific reference pages/components and the patterns being adapted. Use them to make a coherent, original design that fits the product; do not copy a design wholesale.
- Place the supplied animated footer component from `skills/hackathon-roadmap/templates/SmokeWindFooter.tsx` directly below the landing page. Adapt its wordmark, heading, CTA, footer links, and colors to the project. Replace the sample email and identity; remove the email subscription form unless the product has a real, consent-based subscription flow and a working handler. Check WebGL support, performance, mobile behavior, and reduced-motion behavior; provide a graceful fallback when the effect cannot run.
- Cover loading, empty, error, and responsive states where applicable.
- Phase 1 acceptance includes a working landing page, clear navigation/CTA into the MVP, and responsive checks on mobile and desktop.
- Show what is implemented and what remains before moving on.

### Phase 2 — Core testing and Web3 integration

- Test the completed main features and document failures and fixes.
- For Web3, use testnets, local chains, mock wallets, and dedicated test accounts. Never ask the user to paste a private key or seed phrase into chat, an issue, a prompt, or a repository. Never print, log, commit, or transmit secrets.
- Prefer generated test wallets with no valuable funds. If the user explicitly authorizes use of a dedicated test wallet key, it may be configured locally for the requested testing task. For automated scripts, keep it in an ignored local `.env` file or secret manager and use a testnet/local chain. For browser use, import it only through the wallet extension's local account import flow, then connect the wallet on a verified official domain. Never paste the key into the website itself, a prompt, source code, or documentation. Do not echo the key in terminal output or logs, and remove local copies when the task is complete if they were created only for that task.
- A user's explicit authorization to use a test wallet does not authorize unrelated transfers, token approvals, signatures, or transactions. Inspect the target network and requested action; only perform the specific test actions the user authorized. Stop and ask the user to review any unexpected signature or transaction request.
- If the user says a wallet key is disposable or has been exposed, do not repeat it. Use it only within the explicitly authorized test scope. Remind the user to avoid funding it with valuable assets and to move any assets they want to keep to a new wallet.
- Check transaction states, rejected signatures, insufficient funds, wrong network, and failure handling where relevant.
- After changes are complete, provide a GitHub push prompt or commands for the user to run. Do not push, create a remote, or publish on the user's behalf.

### Phase 3 — Market-informed additional features

- Revisit the validated competitor and market gaps from the research. Implement only the additional features that strengthen the demo and fit the remaining time.
- Update acceptance criteria and test the new features, regressions, and relevant Web3 flows.
- Explain which research finding supports each addition. Defer features that do not fit.

### Phase 4 — UI/UX refinement and final verification

- Refine the design and usability around the complete feature set, including additions from Phase 3. Keep the implementation consistent and responsive.
- Run the relevant test suite and manual checks; fix issues found. Check the demo path, error states, accessibility basics, and hackathon submission requirements.
- Perform a focused security and abuse review of this project and systems the user is authorized to test. Look for realistic ways a user could bypass access controls, misuse inputs or workflows, expose data or secrets, abuse API endpoints, or cause unintended Web3 transactions. Check relevant dependency and configuration risks, wallet/signature handling, and smart-contract authorization or validation when applicable. Use local environments, testnets, and non-destructive test data; do not probe hackathon infrastructure, sponsor services, other teams' projects, or third-party systems without explicit authorization.
- For each finding, record its severity, affected flow, reproduction steps in the authorized test environment, and a concrete fix. Fix findings directly when safe and within scope, then rerun the relevant tests and reproduce the abuse case to confirm the fix. If a fix could cause data loss, change contract behavior, or break a critical integration, explain the impact and ask before applying it. Report unresolved findings plainly and do not claim the project is secure.
- Prepare a concise pitch and demo flow that match the official judging rubric and presentation time limit. Show the target user's problem, the working core journey, the meaningful technical/sponsor integration, and evidence for impact claims. Rehearse the flow and likely judge questions; do not invent users, metrics, or functionality.
- Prepare a fallback for live demo or network failure, such as a recorded walkthrough, screenshots, and local run instructions, when the event's rules allow it. Verify the submission links, repository access, demo media, and required fields before the deadline.
- Summarize the final result, known limitations, and verification evidence.
- Provide a final GitHub push prompt or commands for the user. Never execute the push unless the user later explicitly authorizes that action.

## Reporting and handoffs

At each stage, state the current stage, completed work, evidence or sources, open risks, and the next concrete step. Do not claim a phase is done without checking its acceptance criteria. If blocked, ask only for the information required to proceed and continue independent work. Keep any push prompt separate and ready to copy, and remind the user to review staged changes and secrets before running it.
