import { execSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function backupData(dataFile: string, name: string): string {
  if (!existsSync(dataFile)) throw new Error('there is nothing to back up yet');

  const backupDir = join(dirname(dataFile), 'backups');
  mkdirSync(backupDir, { recursive: true });

  const target = join(backupDir, `${name}.json`);
  execSync(`cp "${dataFile}" "${target}"`, { stdio: 'pipe' });
  return target;
}
