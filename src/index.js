import { logger } from './logger.js';
import { fetchIssues } from './sonar.js';
import { loadCheckpoint, saveCheckpoint } from './state.js';
import { remediationWorkflow } from './workflow.js';
import { OmegaRuntime, ProviderRegistry, ToolRegistry, AgentWorkflowRunner } from "@future-agi/omega-core";
import { scriptedModel } from "@future-agi/omega-core/testing"; 
import 'dotenv/config';

const dir = process.cwd();
const log = logger(dir);

async function main() {
  log('Starting SonarQube remediation agent...');
  
  const provider = scriptedModel({
  id: 'gemini-3.1-flash-lite',
  turns: [
    () => ({ content: 'Selected issue for remediation.' }),
    () => ({ content: 'Remediation complete.' })
  ]
});
  const providers = new ProviderRegistry().register(provider);
  
  // Try passing the agent directly in the runner options (instead of using the Agents list)
  const runtime = new OmegaRuntime({ 
      tools: new ToolRegistry(), 
      providers 
  });
  
  let checkpoint = loadCheckpoint(dir);
  
  if (checkpoint) {
    log(`Resuming from checkpoint: ${checkpoint.issueKey}`);
    const runner = new AgentWorkflowRunner({ runtime, agents: remediationWorkflow.agents.map(a => a.spec) });
    const result = await runner.resume(remediationWorkflow.workflow, { input: checkpoint.input }, { checkpoint });
    log(`Resumed workflow status: ${result.status}`);
  } else {
    log('Starting fresh run.');
    const issuesList = await fetchIssues(process.env.SONAR_URL, process.env.PROJECT_KEY, process.env.SONAR_TOKEN);
    log(`Found ${issuesList.length} issues.`);
    
    // The agentStep uses agentId. The runner needs the agents.
    const runner = new AgentWorkflowRunner({ runtime, agents: remediationWorkflow.agents.map(a => a.spec) });
    try {
        log('Starting workflow run...');
        const run = await runner.run(remediationWorkflow.workflow, { input: { issues: issuesList } });
        log(`Workflow finished with status: ${run.status}`);
        
        if (run.steps) {
            run.steps.forEach(step => {
                if (step.status === 'failed') {
                    log(`Step ${step.nodeId} failed: ${JSON.stringify(step.metadata)}`);
                }
            });
        }
    } catch (e) {
        log(`Workflow exception: ${e.message}`);
        log(`Stack: ${e.stack}`);
    }
  }
}

main().catch(err => {
  log(`Error: ${err.message}`);
  process.exit(1);
});
