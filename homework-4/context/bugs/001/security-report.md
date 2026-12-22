# Security Report: 001

Security Verdict: PASS

This was a static review. No command, test or dependency audit was run, so the reproduction in `bug-context.md` was not executed.

## Scope

- Changed files, read in full: `src/expenses.ts`, `src/backup.ts`. All three changes described in `fix-summary.md` are present (`src/expenses.ts:42`, `src/expenses.ts:33`, `src/backup.ts:1-16`).
- Callers and data flow, read in full: `src/cli.ts`, `src/index.ts`, `src/store.ts`.
- Also read: `package.json`, `tests/baseline.test.ts`, `bug-context.md`, `fix-summary.md`.
- The previous code was seen only as quoted in `fix-summary.md`; the git diff was not inspected.

## Reported Issues

| Issue | Status | Evidence (`path:line`) |
|---|---|---|
| Problem 3: the backup name can run shell commands | CLOSED | The name goes from `process.argv` (`src/index.ts:3`) through `src/cli.ts:102-104` to `backupData`. It is checked against `/^[A-Za-z0-9_-]+$/` before any file operation (`src/backup.ts:5-7`), and the copy uses `copyFileSync` with no shell (`src/backup.ts:14`). A search of `src/` found no `child_process`, `exec` or `spawn` use. |
| Problem 3: the name must not point outside the backups folder | CLOSED | The same check rejects `/`, `\` and `.`, so `join(backupDir, name + '.json')` stays directly inside `backups` (`src/backup.ts:5`, `src/backup.ts:13`). The regex has no `m` flag, so a trailing newline is rejected too. |

Problems 1 and 2 are functional bugs, not security issues. Their changes were reviewed for security effects below.

## Checks Performed

| Area | Result | What was looked at |
|---|---|---|
| Injection: shell | No issue | `src/backup.ts:14` uses a file system call. No process is started anywhere in `src/`. |
| Injection: code | No issue | No `eval`, `new Function` or dynamic `import()` in `src/`. Stored data is parsed with `JSON.parse` (`src/store.ts:14`). |
| Injection: path traversal | No issue | The backup name is the only command argument used in a path, and it is restricted by `src/backup.ts:5`. `EXPENSES_DIR` (`src/index.ts:3`) also sets a path, but it is configuration chosen by the user running the tool, with that user's own rights. |
| Hardcoded secrets | No issue | Read the files in scope and searched `src/` for passwords, secrets, tokens and API keys. None found. |
| Insecure comparisons | No issue | No secrets or credentials are compared, so timing-safe comparison does not apply. Changed `<=` at `src/expenses.ts:42` compares validated `YYYY-MM-DD` input (`src/cli.ts:56-57`). IDs are compared with `!==` after conversion (`src/cli.ts:96`). |
| Missing input validation | S1 (INFO) | Command input is validated: amount, date and labels (`src/expenses.ts:9-30`), delete ID (`src/cli.ts:94`), backup name (`src/backup.ts:5`). Records loaded from the data file are not. |
| Unsafe or unneeded dependencies | No issue found; vulnerabilities not audited | `src/` imports only `node:` modules and local files. `package.json` has no runtime dependencies, only four development ones, and git status shows it and the lock file unmodified. The fix removes the `child_process` import. `npm audit` was not run. |
| XSS | Not applicable | The tool prints plain text to a terminal (`src/index.ts:5`) and produces no HTML. |
| CSRF | Not applicable | There is no HTTP server, session or cookie; commands come from the local command line. |
| File handling | S2 (LOW), S3 (INFO) | File modes and overwrite behaviour in `src/store.ts:19-25` and `src/backup.ts:10-14`. |

## Findings

### S1: Records from the data file are trusted without validation (INFO)
- **Location**: `src/store.ts:14-16` (unchanged code), used by `src/expenses.ts:33` (changed code)
- **Risk**: Only the outer array is checked. Someone who can already edit `expenses.json` could store a non-numeric `id`, which makes `Math.max` return `NaN`; the new expense is then saved with `id: null` and cannot be deleted by ID. They could also store terminal control characters in a description, which `list` prints (`src/cli.ts:78-82`) because `parseLabel` runs only on input to `add`. This needs write access to the user's data, so no privilege is gained in normal use.
- **Remediation**: In `loadExpenses`, check the type of every field, require `id` to be a positive safe integer, and reject control characters in text fields.

### S2: Expense data is created with default file permissions (LOW)
- **Location**: `src/store.ts:20-23` (unchanged code), `src/backup.ts:11` and `src/backup.ts:14` (changed file; the fix did not introduce this)
- **Risk**: No `mode` is given, so the process umask decides access. With the common umask `022`, files are readable by other local users, who could read the expense history on a shared machine if the parent folders are accessible to them.
- **Remediation**: Create the folders with `mode: 0o700` and the data file with `mode: 0o600`, and set `0o600` on backups after copying.

### S3: An existing backup is overwritten without warning (INFO)
- **Location**: `src/backup.ts:14` (changed code; the previous `cp` also overwrote)
- **Risk**: Reusing a name replaces the earlier backup, so a good copy can be lost by mistake. This is a data-integrity concern and gives no additional access.
- **Remediation**: Pass `constants.COPYFILE_EXCL` to `copyFileSync` and report a clear error when the name exists, if overwriting is not intended.
