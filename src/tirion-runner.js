import { spawn } from 'node:child_process';

export async function runTirionFix(prompt, timeoutMs = 300000) {
  return new Promise((resolve, reject) => {
    const child = spawn('tirion', ['--prompt', prompt, '--headless'], { shell: true });
    
    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
      reject(new Error('Tirion process timed out'));
    }, timeoutMs);

    child.stdout.on('data', (data) => { stdout += data; });
    child.stderr.on('data', (data) => { stderr += data; });

    child.on('close', (code) => {
      clearTimeout(timer);
      if (timedOut) return;
      if (code === 0) {
        resolve({ success: true, output: stdout });
      } else {
        reject(new Error(`Tirion failed with code ${code}: ${stderr}`));
      }
    });

    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}
