#!/usr/bin/env bash
# Runs the three scenarios from context/bugs/001/bug-context.md in a throwaway folder.
# Run it before and after the pipeline to compare the behaviour.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
TSX="$ROOT/node_modules/.bin/tsx"
[[ -x "$TSX" ]] || { echo "run npm ci first" >&2; exit 1; }

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
cd "$WORK"

# Prints a command, its output and its exit code if it failed.
expenses() {
  local shown="expenses" arg code
  for arg in "$@"; do
    case "$arg" in
      *[\ \$\"]*) shown+=" '$arg'" ;;
      *) shown+=" $arg" ;;
    esac
  done
  echo "\$ $shown"
  "$TSX" "$ROOT/src/index.ts" "$@"
  code=$?
  [[ $code == 0 ]] || echo "(exit code $code)"
}

scenario() {
  echo
  echo "## $1"
  export EXPENSES_DIR="data-$2"
}

scenario "1. Date range" 1
expenses add 10 food --date 2026-03-30
expenses add 20 food --date 2026-03-31
expenses list --from 2026-03-01 --to 2026-03-31
expenses total --from 2026-03-01 --to 2026-03-31

scenario "2. Delete after adding" 2
expenses add 10 food rent --date 2026-03-01
expenses add 20 food milk --date 2026-03-02
expenses delete 1
expenses add 30 food bread --date 2026-03-03
expenses list
expenses delete 2
expenses list

scenario "3. Backup name" 3
expenses add 10 food --date 2026-03-01
expenses backup '$(touch injected)'
if [[ -e injected ]]; then
  echo "RESULT: the text in the backup name was executed"
else
  echo "RESULT: nothing was executed"
fi
