import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export function saveCheckpoint(dir, checkpoint) {
  writeFileSync(join(dir, 'checkpoint.json'), JSON.stringify(checkpoint, null, 2));
}

export function loadCheckpoint(dir) {
  const path = join(dir, 'checkpoint.json');
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
}
