// SonarQube client using fetch
export async function fetchIssues(sonarUrl, projectKey, token) {
  const url = `${sonarUrl}/api/issues/search?componentKeys=${projectKey}&statuses=OPEN&types=CODE_SMELL,BUG`;
  const response = await fetch(url, {
    headers: {
      'Authorization': `Basic ${Buffer.from(token + ':').toString('base64')}`,
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    throw new Error(`SonarQube API error: ${response.statusText}`);
  }

  const data = await response.json();
  return data.issues || [];
}

export async function verifyIssue(sonarUrl, issueKey, token) {
  const url = `${sonarUrl}/api/issues/search?issues=${issueKey}`;
  const response = await fetch(url, {
    headers: {
      'Authorization': `Basic ${Buffer.from(token + ':').toString('base64')}`,
      'Accept': 'application/json'
    }
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`SonarQube API error: ${response.status} ${response.statusText} - ${body}`);
  }

  const data = await response.json();
  // Issue is verified if it no longer exists or its status is closed/fixed
  return data.issues.length === 0 || data.issues[0].status === 'CLOSED';
}
