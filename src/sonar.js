// SonarQube client stub
export async function fetchIssues(sonarUrl, projectKey) {
  // TODO: Implement actual SonarQube API calls
  return [
    { key: 'issue-1', type: 'CODE_SMELL', message: 'Improve this code.' },
    { key: 'issue-2', type: 'BUG', message: 'Potential null pointer.' }
  ];
}

export async function verifyIssue(sonarUrl, issueKey) {
  // TODO: Check if issue is resolved
  return true;
}
