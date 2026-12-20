import { logger } from './logger.js';
import { fetchIssues } from './sonar.js';
import { loadCheckpoint, saveCheckpoint } from './state.js';
import { remediationWorkflow } from './workflow.js';
import { OmegaRuntime, ProviderRegistry, ToolRegistry, AgentWorkflowRunner } from "@future-agi/omega-core";
import { scriptedModel } from "@future-agi/omega-core/testing";
import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';

const dir = process.cwd();
const log = logger(dir);
const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS) || 10 * 60 * 1000; // 10 min default
const checkpointFile = path.join(dir, 'checkpoint.json');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runCycle() {
  const provider = scriptedModel({
    id: 'gemini-3.1-flash-lite',
    turns: [
      () => ({ content: 'Selected issue for remediation.' }),
      () => ({ content: 'Remediation complete.' })
    ]
  });
  const providers = new ProviderRegistry().register(provider);
  const runtime = new OmegaRuntime({ tools: new ToolRegistry(), providers });
  const runner = new AgentWorkflowRunner({ runtime, agents: remediationWorkflow.agents.map(a => a.spec) });

  const checkpoint = loadCheckpoint(dir);

  if (checkpoint) {
    log(`Resuming from checkpoint: ${checkpoint.issueKey || 'last saved step'}`);
    const result = await runner.resume(remediationWorkflow.workflow, { input: checkpoint.input }, { checkpoint });
    log(`Resumed workflow status: ${result.status}`);
    if (result.status === 'succeeded' && fs.existsSync(checkpointFile)) {
      fs.unlinkSync(checkpointFile);
    }
    return;
  }

  log('Starting fresh cycle.');
  const issuesList = await fetchIssues(process.env.SONAR_URL, process.env.PROJECT_KEY, process.env.SONAR_TOKEN);
  log(`Found ${issuesList.length} open issues on SonarQube Cloud.`);

  // Save checkpoint before executing workflow so Ctrl+C mid-run can resume
  const issueKey = issuesList[0]?.key || `cycle-${Date.now()}`;
  saveCheckpoint(dir, { issueKey, input: { issues: issuesList }, savedAt: new Date().toISOString() });
  log(`Saved checkpoint: ${issueKey}`);

  const run = await runner.run(remediationWorkflow.workflow, { input: { issues: issuesList } });
  log(`Workflow finished with status: ${run.status}`);

  if (run.steps) {
    for (const step of run.steps) {
      if (step.status === 'failed') {
        log(`Step ${step.nodeId} failed: ${JSON.stringify(step.metadata)}`);
      }
    }
  }

  if (run.status === 'succeeded' && fs.existsSync(checkpointFile)) {
    fs.unlinkSync(checkpointFile);
  }
}

async function main() {
  log(`Starting SonarQube remediation agent (poll interval: ${POLL_INTERVAL_MS / 1000}s)...`);

  let running = true;
  process.on('SIGINT', () => {
    log('Stopping agent...');
    running = false;
  });

  const maxCycles = 144; // 24 hours at 10-minute intervals
  for (let cycle = 0; cycle < maxCycles; cycle++) {
    if (!running) break;
    try {
      await runCycle();
    } catch (err) {
      log(`Cycle error: ${err.message}`);
    }
    if (running && cycle + 1 < maxCycles) {
      log(`Sleeping for ${POLL_INTERVAL_MS / 1000}s before next check...`);
      await sleep(POLL_INTERVAL_MS);
    }
  }
}
main().catch((err) => {
  log(`Fatal error: ${err.message}`);
  process.exit(1);
});