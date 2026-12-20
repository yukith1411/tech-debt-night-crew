import { agent, defineWorkflow, inputStep, toolStep, agentStep, outputStep, workflowEdge } from "@future-agi/omega-core";

// Define Agents
const triagerAgent = agent({
  id: "triager",
  name: "Triager",
  instructions: "Analyze SonarQube issues and select the most isolated, safe issue to fix next.",
  model: "gemini-3.1-flash-lite",
  tools: []
});

const remediatorAgent = agent({
  id: "remediator",
  name: "Remediator",
  instructions: "Invoke tirion to fix the selected issue, run tests, and verify the fix.",
  model: "gemini-3.1-flash-lite",
  tools: []
});

// Define Workflow
export const remediationWorkflow = defineWorkflow({
  id: "sonar-remediation",
  name: "SonarQube Remediation",
  steps: [
    inputStep(),
    agentStep("triage", triagerAgent, { input: "Analyze these issues: {{input.issues}}" }),
    agentStep("remediate", remediatorAgent, { input: "Fix this issue: {{nodes.triage.content}}" }),
    outputStep("final", { inputFrom: "nodes.remediate.content" })
  ],
  edges: [
    workflowEdge("input", "triage"),
    workflowEdge("triage", "remediate"),
    workflowEdge("remediate", "final")
  ]
});
