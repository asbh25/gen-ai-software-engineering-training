#!/usr/bin/env bash
# Runs the six-agent pipeline with Claude Code in non-interactive mode.
#
# Usage: ./run-pipeline.sh [--dry-run | --reset] [bug-dir]     (default: context/bugs/001)
#   --dry-run   print each agent's model, tools, skills and write paths without calling the CLI
#   --reset     put src/ and tests/ back to the starting state and remove the reports
#   BUDGET_USD  spending cap per agent, in US dollars (default: 2)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
LOG_DIR="$ROOT/logs"
BUDGET_USD="${BUDGET_USD:-2}"
DRY_RUN=0
BUG_DIR="context/bugs/001"
# Run order. Each agent reads the files written by the ones before it.
AGENTS="bug-researcher research-verifier bug-planner bug-fixer security-verifier unit-test-generator"
# Everything a run generates inside the bug folder.
OUTPUTS="research/codebase-research.md research/verified-research.md implementation-plan.md
  fix-summary.md security-report.md test-report.md pipeline-summary.md"

die() {
  echo "pipeline: $*" >&2
  # The stage summary reads the reason from this file.
  if [[ -n "${REASON_FILE:-}" ]]; then echo "$*" >"$REASON_FILE"; fi
  exit 1
}

# Value of a one-line frontmatter field: field <file> <key>
field() {
  awk -v key="$2:" '
    NR == 1 && $0 == "---" { inside = 1; next }
    inside && $0 == "---" { exit }
    inside && index($0, key) == 1 { sub(/^[^:]*:[ \t]*/, ""); print; exit }
  ' "$1"
}

# Items of a frontmatter list: list_field <file> <key>
list_field() {
  awk -v key="$2:" '
    NR == 1 && $0 == "---" { inside = 1; next }
    inside && $0 == "---" { exit }
    inside && $0 == key { listing = 1; next }
    listing && /^[ \t]*-[ \t]+/ { sub(/^[ \t]*-[ \t]+/, ""); gsub(/"/, ""); print; next }
    { listing = 0 }
  ' "$1"
}

# A markdown file without its frontmatter.
body() {
  awk '
    NR == 1 && $0 == "---" { inside = 1; next }
    inside && $0 == "---" { inside = 0; next }
    !inside
  ' "$1"
}

# Runs one agent: run_agent <name> <prompt>
run_agent() {
  local name="$1" prompt="$2"
  local file="$ROOT/agents/$name.agent.md"
  [[ -f "$file" ]] || die "missing agent file: agents/$name.agent.md"

  local model tools system skill skills="" entry tool_names
  model="$(field "$file" model)"
  tools="$(field "$file" tools)"
  [[ -n "$model" ]] || die "$name: no model in frontmatter"
  [[ -n "$tools" ]] || die "$name: no tools in frontmatter"

  system="$(body "$file")"
  for skill in $(list_field "$file" skills); do
    [[ -f "$ROOT/skills/$skill.md" ]] || die "$name: missing skill file: skills/$skill.md"
    system+=$'\n\n'"## Loaded skill: $skill"$'\n\n'"$(body "$ROOT/skills/$skill.md")"
    skills+="${skills:+,}$skill"
  done

  # Paths the agent may write, with {bug_dir} filled in.
  local writes=() path
  while IFS= read -r path; do
    [[ -n "$path" ]] && writes+=("$path")
  done < <(list_field "$file" writes | sed "s|{bug_dir}|$BUG_DIR|g")

  # "Bash(npm test:*)" makes the Bash tool available but approves only that command.
  # Write and Edit are approved for the agent's write paths only.
  local allowed=() may_write=0
  while IFS= read -r entry; do
    case "$entry" in
      Write | Edit) may_write=1 ;;
      *) allowed+=("$entry") ;;
    esac
  done < <(tr ',' '\n' <<<"$tools" | sed 's/^ *//; s/ *$//')
  if [[ "$may_write" == 1 ]]; then
    [[ ${#writes[@]} -gt 0 ]] || die "$name: may write but lists no write paths"
    for path in "${writes[@]}"; do allowed+=("Edit(./$path)"); done
  fi
  tool_names="$(tr ',' '\n' <<<"$tools" | sed 's/^ *//; s/ *$//; s/(.*//' | awk '!seen[$0]++' | paste -sd, -)"

  # Old logs hold earlier answers, so no agent may read them.
  local denied=("Read(./logs/**)") added=() rule existing
  while IFS= read -r rule; do
    [[ -n "$rule" ]] || continue
    added+=("--add-only=$rule")
    while IFS= read -r existing; do
      denied+=("Edit(./${existing#"$ROOT"/})")
    done < <(find "$ROOT/${rule%/\*\*}" -type f)
  done < <(list_field "$file" add_only)

  echo "==> $name"
  echo "    model:  $model"
  echo "    tools:  $tools"
  echo "    skills: ${skills:-none}"
  echo "    writes: ${writes[*]:-nothing}"
  [[ ${#added[@]} -eq 0 ]] || echo "    add-only: ${added[*]#--add-only=}"
  [[ "$DRY_RUN" == 1 ]] && return 0

  mkdir -p "$LOG_DIR"
  local out="$LOG_DIR/$name.json" err="$LOG_DIR/$name.err" status=0 before
  before="$(mktemp)"
  node "$ROOT/scripts/boundaries.mjs" snapshot "$ROOT" "$before"
  (
    cd "$ROOT"
    claude -p "$prompt" \
      --model "$model" \
      --append-system-prompt "$system" \
      --tools "$tool_names" \
      --allowedTools "${allowed[@]}" \
      --disallowedTools "${denied[@]}" \
      --permission-mode dontAsk \
      --setting-sources "" \
      --strict-mcp-config \
      --no-session-persistence \
      --max-budget-usd "$BUDGET_USD" \
      --output-format json </dev/null >"$out" 2>"$err"
  ) || status=$?

  # Checked first, so a failed run cannot hide an out-of-bounds change.
  node "$ROOT/scripts/boundaries.mjs" check "$ROOT" "$before" ${writes[@]+"${writes[@]}"} ${added[@]+"${added[@]}"} ||
    die "$name: changed files it must not change"
  rm -f "${before:?}"
  [[ "$status" == 0 ]] || die "$name: the CLI failed, see logs/$name.err and logs/$name.json"

  # Fails on an error result, or if the requested model did not run.
  node -e '
    const [file, model] = process.argv.slice(1);
    const run = JSON.parse(require("fs").readFileSync(file, "utf8"));
    const used = Object.keys(run.modelUsage ?? {});
    console.log(run.result);
    console.log(`    used:   ${used.join(", ")} | ${Math.round(run.duration_ms / 1000)} s | $${run.total_cost_usd.toFixed(2)}`);
    if (run.is_error || run.subtype !== "success") process.exit(1);
    if (!used.some((id) => id.startsWith(model))) process.exit(2);
  ' "$out" "$model" || die "$name: run failed or used another model, see logs/$name.json"
}

# require_status <file> <label> <value>: the file must hold "<label>: <value>" once.
require_status() {
  [[ "$(grep -c "^$2:" "$ROOT/$1")" == 1 ]] && grep -qE "^$2: $3[[:space:]]*$" "$ROOT/$1" ||
    die "$1 does not say \"$2: $3\""
}

# Runs the tests and the typecheck here, so no agent's report has to be trusted.
# The test count goes to the note file for the summary.
run_checks() {
  local log="$LOG_DIR/$1.checks.log"
  mkdir -p "$LOG_DIR"
  (cd "$ROOT" && NO_COLOR=1 npm test) >"$log" 2>&1 || die "tests fail, see logs/$1.checks.log"
  (cd "$ROOT" && NO_COLOR=1 npm run typecheck) >>"$log" 2>&1 || die "typecheck fails, see logs/$1.checks.log"
  local count
  count="$(sed -nE 's/^ *Tests +(.*)$/\1/p' "$log" | head -1)"
  echo "    checks: typecheck passed, tests $count"
  if [[ -n "${NOTE_FILE:-}" ]]; then echo "tests: $count" >"$NOTE_FILE"; fi
}

# execute_stage <agent> <prompt> <output> [<status label> <required value>]
execute_stage() {
  local name="$1" prompt="$2" output="$BUG_DIR/$3" label="${4:-}" wanted="${5:-}"
  run_agent "$name" "$prompt"
  [[ -s "$ROOT/$output" ]] || die "$name did not write $output"
  [[ -z "$label" ]] || require_status "$output" "$label" "$wanted"
  case "$name" in
    bug-fixer | unit-test-generator) run_checks "$name" ;;
  esac
}

# Cost and model of a finished agent run, as "cost|models".
metrics() {
  node -e '
    const run = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    console.log(`${(run.total_cost_usd ?? 0).toFixed(2)}|${Object.keys(run.modelUsage ?? {}).join(" ")}`);
  ' "$LOG_DIR/$1.json" 2>/dev/null || echo "0.00|-"
}

ROWS=()      # one "stage|status|seconds|cost|model|note" per stage
BLOCKED=""   # reason why the remaining stages are skipped
FAILED=0
TOTAL_SECONDS=0

# Runs one stage and records it. Never call it inside "if" or "||":
# Bash would then ignore errors inside the stage.
run_stage() {
  local name="$1" start seconds status note
  if [[ -n "$BLOCKED" ]]; then
    ROWS+=("$name|skipped|0|0.00|-|$BLOCKED")
    return 0
  fi

  rm -f "${LOG_DIR:?}/${name:?}.json"
  : >"$REASON_FILE"
  : >"$NOTE_FILE"
  start="$(date +%s)"
  set +e
  (
    set -e
    execute_stage "$@"
  )
  status=$?
  set -e
  seconds=$(($(date +%s) - start))
  TOTAL_SECONDS=$((TOTAL_SECONDS + seconds))

  if [[ "$status" == 0 ]]; then
    note="$(cat "$NOTE_FILE")"
    ROWS+=("$name|passed|$seconds|$(metrics "$name")|$note")
  else
    FAILED=1
    note="$(cat "$REASON_FILE")"
    ROWS+=("$name|failed|$seconds|$(metrics "$name")|${note:-stopped unexpectedly}")
  fi
}

# Skips the remaining stages if the last one did not pass.
gate() {
  local last="${ROWS[${#ROWS[@]} - 1]}"
  [[ -n "$BLOCKED" || "$last" == *"|passed|"* ]] || BLOCKED="stopped at ${last%%|*}"
}

write_summary() {
  local file="$ROOT/$BUG_DIR/pipeline-summary.md" result=PASS row name status seconds cost model note total=0
  [[ "$FAILED" == 0 ]] || result=FAIL
  for row in "${ROWS[@]}"; do
    IFS='|' read -r name status seconds cost model note <<<"$row"
    total="$(awk -v a="$total" -v b="$cost" 'BEGIN { printf "%.2f", a + b }')"
  done

  {
    echo "# Pipeline Summary: ${BUG_DIR##*/}"
    echo
    echo "Pipeline Result: $result"
    echo
    echo "Finished $(date -u '+%Y-%m-%d %H:%M UTC'). Total: ${TOTAL_SECONDS} s, \$$total."
    echo
    echo "| Stage | Status | Time (s) | Cost (\$) | Model | Note |"
    echo "|-------|--------|----------|----------|-------|------|"
    for row in "${ROWS[@]}"; do
      IFS='|' read -r name status seconds cost model note <<<"$row"
      echo "| $name | $status | $seconds | $cost | $model | $note |"
    done
    echo
    echo "## Verdicts"
    echo
    local report
    for report in $OUTPUTS; do
      [[ "$report" != pipeline-summary.md && -f "$ROOT/$BUG_DIR/$report" ]] || continue
      grep -E '^(Verification Result|Research Quality|Plan Status|Overall Status|Security Verdict|Test Status):' \
        "$ROOT/$BUG_DIR/$report" | sed "s|^|- |; s|\$| (\`$report\`)|" || true
    done
  } >"$file"

  echo
  cat "$file"
}

baseline_commit() {
  local ref
  ref="$(cat "$ROOT/$BUG_DIR/baseline-commit")"
  git -C "$ROOT" rev-parse --verify --quiet "$ref^{commit}" >/dev/null ||
    die "the starting commit $ref is not in this repository"
  echo "$ref"
}

# The agents must start from the unfixed app, or there is nothing to find.
check_starting_state() {
  if [[ ! -f "$ROOT/$BUG_DIR/baseline-commit" ]]; then
    echo "    no baseline-commit file, starting state not checked"
    return 0
  fi
  local ref
  ref="$(baseline_commit)"
  git -C "$ROOT" diff --quiet "$ref" -- src tests &&
    [[ -z "$(git -C "$ROOT" ls-files --others --exclude-standard -- src tests)" ]] ||
    die "src/ or tests/ differ from the starting state, run: ./run-pipeline.sh --reset"
}

reset_app() {
  [[ -f "$ROOT/$BUG_DIR/baseline-commit" ]] || die "$BUG_DIR/baseline-commit is missing"
  local ref backup report path
  ref="$(baseline_commit)"
  # Keep what is about to be replaced.
  backup="$LOG_DIR/reset-$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$backup/$BUG_DIR/research"
  cp -R "$ROOT/src" "$ROOT/tests" "$backup/"
  for report in $OUTPUTS; do
    [[ ! -f "$ROOT/$BUG_DIR/$report" ]] || mv "$ROOT/$BUG_DIR/$report" "$backup/$BUG_DIR/$report"
  done
  git -C "$ROOT" restore --source="$ref" --worktree -- src tests
  # Files added since the starting commit, all of them copied to the backup above.
  while IFS= read -r -d '' path; do
    rm -f "${ROOT:?}/${path:?}"
  done < <(git -C "$ROOT" ls-files -z --others --exclude-standard -- src tests)
  echo "==> src/ and tests/ are back at ${ref:0:7}; the previous files are in logs/${backup##*/}"
}

preflight() {
  echo "==> preflight"
  command -v claude >/dev/null || die "the claude CLI is not installed"
  # Claude Code refuses writes under .claude/, so every agent would fail there.
  [[ "$ROOT/" != */.claude/* ]] || die "move the project out of the .claude/ folder first"
  [[ -x "$ROOT/node_modules/.bin/vitest" ]] || die "dependencies are missing, run: npm ci"
  [[ -s "$ROOT/$BUG_DIR/bug-context.md" ]] || die "missing input: $BUG_DIR/bug-context.md"
  check_starting_state
  run_checks preflight
}

run_pipeline() {
  preflight

  # Reports of an earlier run must not pass for results of this one.
  local report
  for report in $OUTPUTS; do rm -f "${ROOT:?}/${BUG_DIR:?}/${report:?}"; done
  mkdir -p "$ROOT/$BUG_DIR/research"

  REASON_FILE="$(mktemp)"
  NOTE_FILE="$(mktemp)"

  run_stage bug-researcher "Research the problems in $BUG_DIR." research/codebase-research.md
  gate
  run_stage research-verifier "Verify the research in $BUG_DIR." research/verified-research.md \
    "Verification Result" PASS
  gate
  run_stage bug-planner "Plan the fixes for $BUG_DIR." implementation-plan.md "Plan Status" READY
  gate
  run_stage bug-fixer "Apply the plan in $BUG_DIR." fix-summary.md "Overall Status" PASS
  gate
  # These two are independent of each other, so one failing does not skip the other.
  run_stage security-verifier "Review the changes described in $BUG_DIR." security-report.md \
    "Security Verdict" PASS
  run_stage unit-test-generator "Test the changes described in $BUG_DIR." test-report.md \
    "Test Status" PASS

  write_summary
  rm -f "${REASON_FILE:?}" "${NOTE_FILE:?}"
  return "$FAILED"
}

main() {
  local arg reset=0
  for arg in "$@"; do
    case "$arg" in
      --dry-run) DRY_RUN=1 ;;
      --reset) reset=1 ;;
      -*) die "unknown option: $arg" ;;
      *) BUG_DIR="${arg%/}" ;;
    esac
  done
  # The folder name goes into permission rules, so keep it to plain characters.
  [[ "$BUG_DIR" =~ ^context/bugs/[A-Za-z0-9_-]+$ ]] || die "bug folder must look like context/bugs/001"

  if [[ "$reset" == 1 ]]; then
    reset_app
  elif [[ "$DRY_RUN" == 1 ]]; then
    local name
    for name in $AGENTS; do run_agent "$name" ""; done
  else
    run_pipeline
  fi
}

# Sourcing the script exposes the functions without running the pipeline.
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
