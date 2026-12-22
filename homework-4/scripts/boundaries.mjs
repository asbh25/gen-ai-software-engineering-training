// Detects files an agent changed outside its write paths.
//
//   node scripts/boundaries.mjs snapshot <root> <snapshot-file>
//   node scripts/boundaries.mjs check <root> <snapshot-file> <allowed-path>...
//
// An allowed path is a file, or a folder followed by /**. Both are relative to <root>.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, readlinkSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

// Written by the tools themselves, at the top of the project only.
const IGNORED = new Set(['.git', 'node_modules', 'logs']);

function snapshot(root, folder = root, files = {}) {
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (folder === root && IGNORED.has(entry.name)) continue;
    const path = join(folder, entry.name);
    if (entry.isDirectory()) {
      snapshot(root, path, files);
    } else {
      const content = entry.isSymbolicLink() ? `link:${readlinkSync(path)}` : readFileSync(path);
      files[relative(root, path)] = createHash('sha256').update(content).digest('hex');
    }
  }
  return files;
}

const isAllowed = (path, allowed) =>
  allowed.some((rule) => (rule.endsWith('/**') ? path.startsWith(rule.slice(0, -2)) : path === rule));

const [command, root, file, ...allowed] = process.argv.slice(2);

if (command === 'snapshot') {
  writeFileSync(file, JSON.stringify(snapshot(root)));
} else if (command === 'check') {
  const before = JSON.parse(readFileSync(file, 'utf8'));
  const after = snapshot(root);
  const outside = Object.keys({ ...before, ...after })
    .filter((path) => before[path] !== after[path] && !isAllowed(path, allowed))
    .sort();
  if (outside.length > 0) {
    console.error(`changed outside the allowed paths:\n  ${outside.join('\n  ')}`);
    process.exit(1);
  }
} else {
  console.error('usage: boundaries.mjs snapshot|check <root> <snapshot-file> [allowed-path...]');
  process.exit(2);
}
