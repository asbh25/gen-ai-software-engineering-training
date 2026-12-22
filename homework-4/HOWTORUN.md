# How to run

## Requirements

- Node.js 22 or later, with npm. Tested with Node 26.13.1.
- git, and a full clone (not `--depth 1`): the reset step needs the starting commit.
- [Claude Code](https://claude.com/claude-code) on the `PATH` and signed in, with access to `claude-opus-5-6` and `claude-sonnet-5-6`. Tested with version 2.1.356. Only the pipeline needs it.
- The project must not be inside a `.claude/` folder, because Claude Code refuses writes there.

## AI authentication

The pipeline uses your Claude Code sign-in. The app and its tests need none.

```bash
claude auth login    # sign in with your Anthropic account
claude auth status   # should show "loggedIn": true
```

Tested with a claude.ai account. Claude Code can also use an `ANTHROPIC_API_KEY` environment variable; that was not tested here. The pipeline does not read your Claude Code settings files, so set any sign-in variables in the shell.

## Configuration

| What | How | Default |
|------|-----|---------|
| Spending cap per agent, US dollars | `BUDGET_USD=1 npm run pipeline` | 2 |
| Folder for the app's data | `EXPENSES_DIR=/path` | `./data` |
| Another bug folder, holding its own `bug-context.md` | `npm run pipeline -- context/bugs/002` | `context/bugs/001` |
| An agent's model, tools, skills or write paths | frontmatter of `agents/<name>.agent.md` | see each file |

No `.env` file or other configuration is needed.

## Set up

```bash
cd homework-4
npm ci
```

## Run the app

```bash
npm start --silent -- add 12.50 food lunch --date 2026-03-01
npm start --silent -- list
npm start --silent -- total --from 2026-03-01 --to 2026-03-31
npm start --silent -- delete 1
npm start --silent -- backup march-2026
npm start --silent -- help
```

Data goes to `./data`, or to the folder in `EXPENSES_DIR`.

## Test

```bash
npm test
npm run typecheck
```

## Run the pipeline

The submitted branch holds the **result** of a run: the app is already fixed. The pipeline only starts from the unfixed app, so reset first.

```bash
./run-pipeline.sh --reset    # src/ and tests/ back to the starting commit, reports removed
./demo/reproduce.sh          # optional: shows the three defects
npm run pipeline             # all six agents, in order
./demo/reproduce.sh          # the defects are gone
```

A run takes about 4 minutes and costs about $1.25. `BUDGET_USD` caps each agent (default: 2). `./run-pipeline.sh --dry-run` shows every agent's model, tools, skills and write paths without calling a model.

### Starting state

The starting commit is `e00e9c3`, tagged `homework-4-before` and recorded in `context/bugs/001/baseline-commit`. It holds the Expense Tracker with the three defects and 15 baseline tests. `--reset` copies what it replaces to `logs/reset-<time>/`.

To return to the submitted result after a reset or a new run, run `git restore .` in `homework-4/`, then check `git status` for new files left by your run.

### Results

Everything is written to `context/bugs/001/`:

| File | Written by |
|------|------------|
| `research/codebase-research.md` | Bug Researcher |
| `research/verified-research.md` | Research Verifier |
| `implementation-plan.md` | Bug Planner |
| `fix-summary.md` | Bug Fixer |
| `security-report.md` | Security Verifier |
| `test-report.md` | Unit Test Generator |
| `pipeline-summary.md` | the pipeline script: status, time, cost and model per stage |

Agent wording and the number of generated tests differ between runs. Compare the verdict lines and the defects, not the text.

## If something fails

| Message | What to do |
|---------|------------|
| `src/ or tests/ differ from the starting state` | `./run-pipeline.sh --reset` |
| `dependencies are missing` | `npm ci` |
| `the starting commit ... is not in this repository` | Fetch the full history and tags: `git fetch --unshallow --tags` |
| A stage is `failed` | Read the note in `pipeline-summary.md` and the files in `logs/`, then reset and run again |
