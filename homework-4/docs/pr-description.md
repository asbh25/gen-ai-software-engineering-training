<!-- Title: Homework 4: six-agent pipeline that researches, fixes, reviews and tests bugs -->

## Summary

One command (`npm run pipeline`) runs six Claude Code agents over a small Expense Tracker CLI with two bugs and one command injection.

`Bug Researcher → Research Verifier → Bug Planner → Bug Fixer → Security Verifier and Unit Test Generator`

- **Four required agents** plus the Researcher and Planner, each with an explicit model: Opus 5.6 for verification, planning and security review, Sonnet 5.6 for research, fixing and tests.
- **Two required skills**, `research-quality-measurement` and `unit-tests-FIRST`, added to the agents automatically by the script.
- **Checks between stages:** required output files, status lines, and tests and typecheck run by the script.
- **Limits per agent:** approved tools and write paths, with a file comparison after each agent.

## Result of the committed run

236 s, $1.25, all stages passed. All three defects are fixed. 55 of 55 tests pass: 15 baseline tests and 40 generated, of which 28 fail on the original code.

## How to verify

Needs Node.js 22+, and Claude Code signed in for the pipeline.

```bash
git checkout homework-4-submission
cd homework-4
npm ci
npm test                    # 55 tests on the fixed app
./demo/reproduce.sh         # defects are gone
./run-pipeline.sh --reset   # back to the unfixed app
./demo/reproduce.sh         # defects are back
npm run pipeline            # about 4 minutes, about $1.25
```

The starting state is tagged `homework-4-before`.

## AI use

I built the homework with Claude Code (Claude Sonnet 5.6), phase by phase: I set the phases and checklists, and it proposed the defects and wrote the app, agents, skills, pipeline, verification and documents. I ran the pipeline and the checks in the screenshots below. The pipeline's agents run on Claude Code in non-interactive mode.

## Challenges

- A blocked file write did not fail the run, so the script checks every output file.
- Permission rules let read-only shell commands through, so file changes are also compared after each agent.
- The test report said "Gaps: None" with three planned cases untested. This and three other open findings are in [docs/verification.md](https://github.com/asbh25/gen-ai-software-engineering-training/blob/homework-4-submission/homework-4/docs/verification.md).

## Documentation

[README](https://github.com/asbh25/gen-ai-software-engineering-training/blob/homework-4-submission/homework-4/README.md) · [HOWTORUN](https://github.com/asbh25/gen-ai-software-engineering-training/blob/homework-4-submission/homework-4/HOWTORUN.md) · [agent reports](https://github.com/asbh25/gen-ai-software-engineering-training/tree/homework-4-submission/homework-4/context/bugs/001)

## Screenshots

**Before: the three defects**

![Before: the three defects](https://github.com/asbh25/gen-ai-software-engineering-training/blob/d7f459b09cf6a696c78cfb6ebd8abde7e9f14729/homework-4/docs/screenshots/before-defects.png?raw=true)

**Pipeline run, first part**

![Pipeline run, first part](https://github.com/asbh25/gen-ai-software-engineering-training/blob/d7f459b09cf6a696c78cfb6ebd8abde7e9f14729/homework-4/docs/screenshots/pipeline-run-1.png?raw=true)

**Pipeline run, second part and summary**

![Pipeline run, second part and summary](https://github.com/asbh25/gen-ai-software-engineering-training/blob/d7f459b09cf6a696c78cfb6ebd8abde7e9f14729/homework-4/docs/screenshots/pipeline-run-2.png?raw=true)

**After: defects fixed**

![After: defects fixed](https://github.com/asbh25/gen-ai-software-engineering-training/blob/d7f459b09cf6a696c78cfb6ebd8abde7e9f14729/homework-4/docs/screenshots/after-fixes.png?raw=true)

**Security scan**

![Security scan](https://github.com/asbh25/gen-ai-software-engineering-training/blob/d7f459b09cf6a696c78cfb6ebd8abde7e9f14729/homework-4/docs/screenshots/security-report.png?raw=true)

**Unit tests**

![Unit tests](https://github.com/asbh25/gen-ai-software-engineering-training/blob/d7f459b09cf6a696c78cfb6ebd8abde7e9f14729/homework-4/docs/screenshots/unit-tests.png?raw=true)
