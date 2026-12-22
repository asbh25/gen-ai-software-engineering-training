# Homework 4: Agent Pipeline for Bug Fixing

## Author

**Andrii Suboch**

## Project overview

One command runs a pipeline of AI agents that researches three reported problems in a small app, checks that research against the source, plans and applies fixes, reviews them for security and writes tests for them.

```bash
npm ci
./run-pipeline.sh --reset   # the submitted code is already fixed, so go back to the start
npm run pipeline
```

The app is an **Expense Tracker CLI** (`add`, `list`, `total`, `delete`, `backup`) with two bugs and one security issue planted on purpose. The task requires four agents. A Bug Researcher and a Bug Planner are added, because the required run order starts with research and needs a plan before the fix.

- How to run it: [HOWTORUN.md](HOWTORUN.md)
- How the results were checked: [docs/verification.md](docs/verification.md)

## Technology stack

| Part | Used |
|------|------|
| App | TypeScript 7 on Node.js 22 or later, no runtime dependencies |
| Tests | Vitest 5 |
| Running TypeScript | tsx |
| Agents | Claude Code in non-interactive mode (`claude -p`) |
| Orchestrator | Bash (`run-pipeline.sh`) and a small Node script for write boundaries |

## Architecture diagram

```mermaid
flowchart TD
  P["Preflight: unfixed app, tests and typecheck pass"] --> R["Bug Researcher"]
  R -- "codebase-research.md" --> V["Research Verifier"]
  V -- "verified-research.md<br/>Verification Result: PASS" --> L["Bug Planner"]
  L -- "implementation-plan.md<br/>Plan Status: READY" --> F["Bug Fixer"]
  F -- "fix-summary.md<br/>tests and typecheck pass" --> S["Security Verifier"]
  F --> T["Unit Test Generator"]
  S -- "security-report.md" --> M["pipeline-summary.md"]
  T -- "test-report.md<br/>new tests" --> M
```

A failed preflight stops the run before any agent starts. If research, verification, planning or fixing fails, the remaining stages are marked as skipped. The Security Verifier and the Unit Test Generator do not depend on each other: they run one after the other, and a failure in one does not skip the other.

For every agent the script:

1. reads `model`, `tools`, `skills` and write paths from the agent file's frontmatter,
2. adds the skill text to the agent's instructions,
3. removes old output files, so an earlier report cannot pass a check,
4. refuses tool calls that are not approved, and stops if a file outside the write paths changed,
5. checks that the output exists and holds the expected status line.

After the Bug Fixer and the Unit Test Generator it runs the tests and typecheck itself.

## Agent responsibilities

| Agent | Reads | Writes | May run |
|-------|-------|--------|---------|
| [Bug Researcher](agents/bug-researcher.agent.md) | bug report, source | `research/codebase-research.md` | nothing |
| [Research Verifier](agents/research-verifier.agent.md) | research, source | `research/verified-research.md` | nothing |
| [Bug Planner](agents/bug-planner.agent.md) | verified research, source, tests | `implementation-plan.md` | nothing |
| [Bug Fixer](agents/bug-fixer.agent.md) | plan | `src/`, `fix-summary.md` | `npm test` |
| [Security Verifier](agents/security-verifier.agent.md) | fix summary, changed files | `security-report.md` | nothing |
| [Unit Test Generator](agents/unit-test-generator.agent.md) | fix summary, changed files | new files in `tests/`, `test-report.md` | `npm test` |

Paths without a folder are in `context/bugs/001/`. "May run" lists what is approved. Claude Code also lets read-only shell commands such as `ls` and `cat` through for agents that have a shell.

## Model selection and justification

| Agent | Model | Why |
|-------|-------|-----|
| Research Verifier | `claude-opus-5-6` | It has to find subtle differences between claims and code, and everything after it relies on its verdict. |
| Bug Planner | `claude-opus-5-6` | It makes the design decisions, so that a faster model only has to apply them. |
| Security Verifier | `claude-opus-5-6` | A missed vulnerability costs more than the price of the stronger model. |
| Bug Researcher | `claude-sonnet-5-6` | Finding code is routine, and the verifier checks the result. |
| Bug Fixer | `claude-sonnet-5-6` | It applies exact before and after blocks. |
| Unit Test Generator | `claude-sonnet-5-6` | Test writing follows a clear skill and is checked by running the tests. |

In the committed run the three Opus stages cost $0.87 and the three Sonnet stages $0.38. The choice follows the nature of each task; models were not compared against each other.

## Skills

| Skill | Used by | What it defines |
|-------|---------|-----------------|
| [research-quality-measurement](skills/research-quality-measurement.md) | Research Verifier | Statuses for references and claims, four quality levels (`EXCELLENT`, `GOOD`, `NEEDS_REVISION`, `FAILED`), the PASS or FAIL decision and the report format |
| [unit-tests-FIRST](skills/unit-tests-FIRST.md) | Unit Test Generator | Fast, Independent, Repeatable, Self-validating and Timely, with a way to check each one |

## Intentional defects and resolutions

The starting state is tagged [`homework-4-before`](https://github.com/asbh25/gen-ai-software-engineering-training/tree/homework-4-before/homework-4). The agents get only the symptoms in [bug-context.md](context/bugs/001/bug-context.md), with no file or line numbers.

| Defect | Type | Cause | Resolution |
|--------|------|-------|------------|
| `list` and `total` leave out the `--to` day | Bug | `expense.date < to` | `<=` (`src/expenses.ts`) |
| Adding after a delete reuses an ID, so one `delete` removes two expenses | Bug | `id: expenses.length + 1` | Highest existing ID plus one (`src/expenses.ts`) |
| `backup <name>` runs shell commands written in the name | Security (command injection, path traversal) | The name went into an `execSync("cp ...")` string | The name may hold only letters, digits, `-` and `_`, and the file is copied with `copyFileSync` (`src/backup.ts`) |

## Pipeline execution results

The committed run ([pipeline-summary.md](context/bugs/001/pipeline-summary.md)) passed in 236 seconds for $1.25.

| Stage | Result | Time (s) | Cost ($) |
|-------|--------|----------|----------|
| Bug Researcher | passed | 29 | 0.10 |
| Research Verifier | `PASS`, quality `GOOD` | 64 | 0.38 |
| Bug Planner | `READY` | 32 | 0.26 |
| Bug Fixer | `PASS`, 15 of 15 tests | 32 | 0.11 |
| Security Verifier | `PASS`, 1 `LOW` and 2 `INFO` findings | 33 | 0.23 |
| Unit Test Generator | `PASS`, 55 of 55 tests (40 new) | 46 | 0.17 |

All reports: [codebase research](context/bugs/001/research/codebase-research.md), [verified research](context/bugs/001/research/verified-research.md), [plan](context/bugs/001/implementation-plan.md), [fix summary](context/bugs/001/fix-summary.md), [security report](context/bugs/001/security-report.md), [test report](context/bugs/001/test-report.md).

Checked afterwards: 28 of the 40 new tests fail on the original code, and a second run on a fresh clone passed with the same verdicts. Four findings remain open, among them one test that is not repeatable after a failure and three planned cases without a test. See [docs/verification.md](docs/verification.md).

## Screenshots

**The three defects before the pipeline** (`./demo/reproduce.sh`)

![Defects before the pipeline](docs/screenshots/before-defects.png)

**Pipeline run, first part:** preflight, research, verification, planning

![Pipeline run, first part](docs/screenshots/pipeline-run-1.png)

**Pipeline run, second part:** security review, tests and summary

![Pipeline run, second part](docs/screenshots/pipeline-run-2.png)

**After the fixes** (`./demo/reproduce.sh`)

![Behaviour after the fixes](docs/screenshots/after-fixes.png)

**Security report**

![Security report](docs/screenshots/security-report.png)

**Unit tests**

![Unit tests passing](docs/screenshots/unit-tests.png)

## AI tools used and lessons learned

### AI tools

- **Claude Code, interactive (Claude Sonnet 5.6)** built the homework with me, phase by phase. I set the phases and checklists and started each one. It proposed the three defects and wrote the app, the agents, the skills, the pipeline, the verification and these documents. I ran the pipeline and the checks shown in the screenshots.
- **Claude Code, non-interactive (Opus 5.6 and Sonnet 5.6)** runs the six agents.

### Lessons learned

- **A finished agent is not a finished task.** In an early trial the verifier's write was blocked (Claude Code protects `.claude/` folders), yet the run ended normally. The script now checks that every output file exists.
- **Gates need exact lines.** Each decision is one status line that the script can match, and old reports are removed first.
- **An allowlist is not a sandbox.** Agents still ran `ls` and `cat`, and `npm test` runs whatever tests an agent wrote. Comparing files before and after each agent catches what permissions miss.
- **Check claims with code.** The script runs the tests and typecheck itself. The test report said "Gaps: None" although three cases in the plan had no test.
- **Results vary between runs.** Two runs gave 55 and 43 tests, with the same verdicts and equivalent fixes. Compare outcomes, not text.
