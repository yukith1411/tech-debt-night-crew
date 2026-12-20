import { appendFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export function logger(dir) {
  mkdirSync(join(dir, 'runs'), { recursive: true });
  const logFile = join(dir, 'runs', `run-${new Date().toISOString().replace(/[:.]/g, '-')}.log`);
  
  return (message) => {
    const entry = `[${new Date().toISOString()}] ${message}\n`;
    appendFileSync(logFile, entry);
    process.stdout.write(entry);
  };
}
