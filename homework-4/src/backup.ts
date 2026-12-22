import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export function backupData(dataFile: string, name: string): string {
  if (!/^[A-Za-z0-9_-]+$/.test(name)) {
    throw new Error('invalid backup name: use only letters, digits, "-" and "_"');
  }
  if (!existsSync(dataFile)) throw new Error('there is nothing to back up yet');

  const backupDir = join(dirname(dataFile), 'backups');
  mkdirSync(backupDir, { recursive: true });

  const target = join(backupDir, `${name}.json`);
  copyFileSync(dataFile, target);
  return target;
}
