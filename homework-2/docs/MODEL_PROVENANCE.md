# Documentation model provenance

All five audience documents are currently drafts from one model. The assignment's different-model requirement is **not satisfied yet**. No alternate model run or comparison is claimed.

| Document | Audience | Actual drafting model | Attempt | Review status |
| --- | --- | --- | --- | --- |
| README.md | Developers | gpt-6.1-sol (Codex, high effort) | 2026-11-25-02 | Commands cross-checked against implementation |
| HOWTORUN.md | Operators/developers | gpt-6.1-sol (Codex, high effort) | 2026-11-25-02 | Native path exercised; Docker unverified |
| API_REFERENCE.md | API consumers | gpt-6.1-sol (Codex, high effort) | 2026-11-25-02 | Examples/schemas cross-checked; endpoints tested |
| ARCHITECTURE.md | Technical leads | gpt-6.1-sol (Codex, high effort) | 2026-11-25-02 | Matches code; diagrams not rendered |
| TESTING_GUIDE.md | QA | gpt-6.1-sol (Codex, high effort) | 2026-11-25-02 | Reports actual observed results and limits |

Model evidence is the active Codex thread's runtime turn_context record, not the product brand. Exact user prompt for this implementation continuation was `confirm`; it refers to the preceding full planning prompt and staged plan in Obsidian Homework 2 Prompt Log. No separate user-authored document-generation prompt was issued.

For future runs, record date/time, tool/provider, exact exposed model ID and evidence source, effort if exposed, document path/audience, supplied context versions/commit, exact prompt/follow-ups, produced diff, reviewer/manual edits, executed checks and accepted/revised/rejected outcome. Link every document to the corresponding log attempt. A reviewing model is separate from its drafting model; different roles/prompts alone do not count as different models.

Suggested future prompt (template; not executed):

```text
Using homework-2/TASKS.md, the current implementation, API examples and verified
test results, revise <document> for <audience>. Preserve verified behavior and
explicit limitations. Do not invent coverage, timings or model use. Return the
document changes and a list of claims checked against source. Record the actual
model identifier and exact prompt in Homework 2 Prompt Log.md.
```

Use distinct actual drafting models for the four named audience documents when available; HOWTORUN can share the developer-document model. Keep unknown model IDs marked unknown until evidence is available. The fifth-file interpretation and Go deviation still need instructor acceptance.
