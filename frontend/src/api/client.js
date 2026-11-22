const BASE_URL = '';

async function handleResponse(response) {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `HTTP error! Status: ${response.status}`);
  }
  return response.json();
}

export const apiClient = {
  async getScores() {
    const res = await fetch(`${BASE_URL}/api/ures/scores`);
    return handleResponse(res);
  },

  async getTimeline() {
    const res = await fetch(`${BASE_URL}/api/ures/timeline`);
    return handleResponse(res);
  },

  async injectScenario(scenarioId) {
    const res = await fetch(`${BASE_URL}/api/demo/inject/${scenarioId}`, {
      method: 'POST'
    });
    return handleResponse(res);
  },

  async remediateScenario(scenarioId, action = 'MARK_LEGITIMATE') {
    const res = await fetch(`${BASE_URL}/api/remediate/${scenarioId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action })
    });
    return handleResponse(res);
  },

  async setSimulatedHour(hour) {
    const res = await fetch(`${BASE_URL}/api/demo/set_hour`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ hour })
    });
    return handleResponse(res);
  },

  async resetDemo() {
    const res = await fetch(`${BASE_URL}/api/demo/reset`, {
      method: 'POST'
    });
    return handleResponse(res);
  }
};
export default apiClient;
