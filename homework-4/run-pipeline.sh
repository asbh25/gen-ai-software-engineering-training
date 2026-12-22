#!/usr/bin/env bash
# Runs the agent pipeline with Claude Code in non-interactive mode.
#
# Usage: ./run-pipeline.sh [--dry-run] [bug-dir]     (default: context/bugs/001)
#   --dry-run   print each agent's model, tools and skills without calling the CLI
#   BUDGET_USD  spending cap per agent, in US dollars (default: 2)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
LOG_DIR="$ROOT/logs"
BUDGET_USD="${BUDGET_USD:-2}"
DRY_RUN=0
BUG_DIR="context/bugs/001"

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
    listing && /^[ \t]*-[ \t]+/ { sub(/^[ \t]*-[ \t]+/, ""); print; next }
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

  # "Bash(npm test:*)" makes the Bash tool available but approves only that command.
  # Write and Edit are approved inside the project folder only.
  local allowed=()
  while IFS= read -r entry; do
    case "$entry" in
      Write | Edit) allowed+=("Edit(./**)") ;;
      *) allowed+=("$entry") ;;
    esac
  done < <(tr ',' '\n' <<<"$tools" | sed 's/^ *//; s/ *$//')
  tool_names="$(tr ',' '\n' <<<"$tools" | sed 's/^ *//; s/ *$//; s/(.*//' | awk '!seen[$0]++' | paste -sd, -)"

  echo "==> $name"
  echo "    model:  $model"
  echo "    tools:  $tools"
  echo "    skills: ${skills:-none}"
  [[ "$DRY_RUN" == 1 ]] && return 0

  mkdir -p "$LOG_DIR"
  local out="$LOG_DIR/$name.json" err="$LOG_DIR/$name.err"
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
  ) || die "$name: the CLI failed, see logs/$name.err and logs/$name.json"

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

  if [[ "$DRY_RUN" == 0 ]]; then
    command -v claude >/dev/null || die "the claude CLI is not installed"
    # Claude Code refuses writes under .claude/, so every agent would fail there.
    [[ "$ROOT/" != */.claude/* ]] || die "move the project out of the .claude/ folder first"
  fi

  # Order: Bug Researcher, Research Verifier, Bug Planner, Bug Fixer,
  # then Security Verifier and Unit Test Generator. Stages are added as agents are written.
  stage_research_verifier

  echo "==> pipeline finished"
}

# Sourcing the script exposes the functions without running the pipeline.
if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
  main "$@"
fi
