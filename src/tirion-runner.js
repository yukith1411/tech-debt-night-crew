import { execSync } from 'node:child_process';

export async function runTirionFix(prompt) {
  // Invoking tirion headlessly as per instructions
  try {
    const result = execSync(`tirion --prompt "${prompt}" --headless`, { encoding: 'utf8' });
    return { success: true, output: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
