# Bug 001: Expense Tracker CLI

Three problems were reported. Every example below starts with an empty data folder:

```bash
export EXPENSES_DIR="$(mktemp -d)"
alias expenses='npm start --silent --'
```

## 1. The last day of a date range is missing (bug)

**Reproduce**

```bash
expenses add 10 food --date 2026-03-30
expenses add 20 food --date 2026-03-31
expenses list --from 2026-03-01 --to 2026-03-31
expenses total --from 2026-03-01 --to 2026-03-31
```

**Expected**: both expenses are listed and the total is 30.00. `--from` and `--to` are inclusive.

**Actual**: the expense of 2026-03-31 is missing and the total is 10.00.

## 2. Deleting one expense can remove two (bug)

**Reproduce**

```bash
expenses add 10 food rent --date 2026-03-01
expenses add 20 food milk --date 2026-03-02
expenses delete 1
expenses add 30 food bread --date 2026-03-03
expenses list
expenses delete 2
expenses list
```

**Expected**: a new expense gets an ID higher than every existing one, so `delete 2` removes `milk` only.

**Actual**: `bread` also gets ID 2, and `delete 2` removes both `milk` and `bread`.

## 3. The backup name can run shell commands (security)

**Reproduce**

```bash
expenses add 10 food --date 2026-03-01
expenses backup '$(touch "$EXPENSES_DIR/injected")'
ls "$EXPENSES_DIR"
```

**Expected**: the name is rejected with an error and nothing is executed. A backup name may hold only
letters, digits, `-` and `_`, so it also cannot point outside the backups folder.

**Actual**: the command succeeds and a file named `injected` appears, which shows that the text in the
name was executed.
