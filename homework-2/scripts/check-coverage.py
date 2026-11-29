"""Check the unrounded statement coverage from a Go coverage profile."""
from pathlib import Path
import sys

covered = total = 0
blocks = {}
for line in Path(sys.argv[1]).read_text().splitlines()[1:]:
    location, statements, count = line.rsplit(" ", 2)
    previous = blocks.get(location, (int(statements), 0))
    blocks[location] = (int(statements), previous[1] + int(count))
for statements, count in blocks.values():
    total += statements
    if count > 0:
        covered += statements
percentage = covered / total * 100 if total else 0
print(f"Go statement coverage: {covered}/{total} = {percentage:.4f}% (all packages)")
if percentage <= 85:
    raise SystemExit("Coverage must be strictly greater than 85%")
