#!/usr/bin/env bash
# Runs the agent pipeline with Claude Code in non-interactive mode.
#
# Usage: ./run-pipeline.sh [--dry-run] [bug-dir]     (default: context/bugs/001)
#   --dry-run   print each agent's model, tools, skills and write paths without calling the CLI
#   BUDGET_USD  spending cap per agent, in US dollars (default: 2)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
LOG_DIR="$ROOT/logs"
BUDGET_USD="${BUDGET_USD:-2}"
DRY_RUN=0
BUG_DIR="context/bugs/001"
# Run order of the six agents. A dry run lists all of them.
AGENTS="bug-researcher research-verifier bug-planner bug-fixer security-verifier unit-test-generator"

die() {
  echo "pipeline: $*" >&2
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

  echo "==> $name"
  echo "    model:  $model"
  echo "    tools:  $tools"
  echo "    skills: ${skills:-none}"
  echo "    writes: ${writes[*]:-nothing}"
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
      --permission-mode dontAsk \
      --setting-sources "" \
      --strict-mcp-config \
      --no-session-persistence \
      --max-budget-usd "$BUDGET_USD" \
      --output-format json </dev/null >"$out" 2>"$err"
  ) || status=$?

  # Checked first, so a failed run cannot hide an out-of-bounds change.
  node "$ROOT/scripts/boundaries.mjs" check "$ROOT" "$before" ${writes[@]+"${writes[@]}"} ||
    die "$name: changed files it must not change"
  rm -f "$before"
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

stage_research_verifier() {
  local input="$BUG_DIR/research/codebase-research.md"
  local output="$BUG_DIR/research/verified-research.md"

  if [[ "$DRY_RUN" == 0 ]]; then
    [[ -s "$ROOT/$input" ]] || die "missing input: $input"
    # A report left by an earlier run must not pass the gate below.
    rm -f "$ROOT/$output"
  fi

  run_agent research-verifier "Verify the research in $BUG_DIR."
  [[ "$DRY_RUN" == 1 ]] && return 0

  [[ -s "$ROOT/$output" ]] || die "research-verifier did not write $output"
  [[ "$(grep -c '^Verification Result:' "$ROOT/$output")" == 1 ]] &&
    grep -qE '^Verification Result: PASS[[:space:]]*$' "$ROOT/$output" ||
    die "research did not pass verification, see $output"
}

main() {
  local arg
  for arg in "$@"; do
    case "$arg" in
      --dry-run) DRY_RUN=1 ;;
      -*) die "unknown option: $arg" ;;
      *) BUG_DIR="${arg%/}" ;;
    esac
  done
  # The folder name goes into permission rules, so keep it to plain characters.
  [[ "$BUG_DIR" =~ ^context/bugs/[A-Za-z0-9_-]+$ ]] || die "bug folder must look like context/bugs/001"

  if [[ "$DRY_RUN" == 1 ]]; then
    local name
    for name in $AGENTS; do run_agent "$name" ""; done
    return 0
  fi

  command -v claude >/dev/null || die "the claude CLI is not installed"
  # Claude Code refuses writes under .claude/, so every agent would fail there.
  [[ "$ROOT/" != */.claude/* ]] || die "move the project out of the .claude/ folder first"

  # Only the verifier stage is connected. The other five stages are not wired yet.
  stage_research_verifier

  echo "==> pipeline finished"
}

# Sourcing the script exposes the functions without running the pipeline.
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
