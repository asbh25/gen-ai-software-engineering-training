"""Archive instrumented coverage totals and create a browsable evidence summary."""
from pathlib import Path
from datetime import datetime, timezone
import json

root = Path(__file__).resolve().parent.parent
blocks = {}
for line in (root / "docs/coverage.out").read_text().splitlines()[1:]:
    location, statements, count = line.rsplit(" ", 2)
    old = blocks.get(location, (int(statements), 0))
    blocks[location] = (int(statements), old[1] + int(count))
total = sum(n for n, count in blocks.values())
covered = sum(n for n, count in blocks.values() if count)
frontend = json.loads((root / "frontend/coverage/coverage-summary.json").read_text())
archived = {"total": frontend["total"]}
for name, value in frontend.items():
    if name != "total":
        archived[str(Path(name).relative_to(root))] = value
(root / "docs/frontend-coverage-summary.json").write_text(json.dumps(archived, indent=2) + "\n")
metrics = frontend["total"]
backend_date = datetime.fromtimestamp((root / "docs/coverage.out").stat().st_mtime, timezone.utc).date()
frontend_date = datetime.fromtimestamp((root / "frontend/coverage/coverage-summary.json").stat().st_mtime, timezone.utc).date()
rows = "".join(f'<tr><td>Frontend {key}</td><td>{metrics[key]["covered"]}/{metrics[key]["total"]}</td><td>{metrics[key]["pct"]}%</td></tr>' for key in ["statements", "lines", "functions", "branches"])
(root / "docs/verification.html").write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Homework 2 coverage evidence</title><style>
body{{font-family:system-ui;background:#f5f4ee;color:#203b36;margin:60px;max-width:1100px}}h1{{font-size:44px}}p{{line-height:1.7}}table{{border-collapse:collapse;width:100%;background:white;margin:30px 0}}td,th{{text-align:left;border-bottom:1px solid #d4d9cc;padding:20px}}th{{background:#203f36;color:white}}small{{color:#65755f}}a{{color:#315e48}}
</style></head><body><p>HOMEWORK 2 / INSTRUMENTED COVERAGE</p><h1>Intelligent Customer Support System</h1><p>Go profile: {backend_date}. React frontend report: {frontend_date} (UTC file timestamps). Totals below come directly from Go's all-package coverage profile and Vitest's V8 JSON report. Backend and frontend percentages are reported separately.</p><table><thead><tr><th>Scope</th><th>Covered / total</th><th>Coverage</th></tr></thead><tbody><tr><td>Go statements (including startup)</td><td>{covered}/{total}</td><td>{covered/total*100:.4f}%</td></tr>{rows}</tbody></table><p>Required statement coverage: strictly greater than 85%. React statement, line, function and branch coverage gates are each strictly greater than 85%.</p><p><a href="backend-coverage.html">Go source coverage report</a> · <a href="frontend-coverage-summary.json">Archived frontend totals</a></p><small>Reproduce: sh scripts/verify.sh · No averaged or rounded pass threshold.</small></body></html>''')
