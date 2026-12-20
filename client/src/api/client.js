const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');

export class ApiClientError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details || [];
  }
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      signal: controller.signal,
      ...options,
    });

    const isJson = response.headers.get('content-type')?.includes('application/json');
    const payload = isJson ? await response.json() : null;

    if (!response.ok) {
      const message =
        payload?.error?.message || `Request failed with status ${response.status}`;
      throw new ApiClientError(message, response.status, payload?.error?.details);
    }

    return payload;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new ApiClientError('Request timed out. Please verify the API server is running.', 408);
    }
    if (err instanceof ApiClientError) throw err;
    throw new ApiClientError(
      'Unable to reach the backend API. Make sure the Express server is running.',
      0
    );
  } finally {
    clearTimeout(timeoutId);
  }
}

function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });
  const str = query.toString();
  return str ? `?${str}` : '';
}

export const api = {
  health: () => request('/health'),

  getMetricsOverview: () => request('/metrics/overview'),

  listServices: (params) => request(`/services${buildQuery(params)}`),
  getService: (id) => request(`/services/${id}`),
  createService: (body) =>
    request('/services', { method: 'POST', body: JSON.stringify(body) }),
  updateService: (id, body) =>
    request(`/services/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteService: (id) => request(`/services/${id}`, { method: 'DELETE' }),

  listIncidents: (params) => request(`/incidents${buildQuery(params)}`),
  getIncident: (id) => request(`/incidents/${id}`),
  createIncident: (body) =>
    request('/incidents', { method: 'POST', body: JSON.stringify(body) }),
  updateIncident: (id, body) =>
    request(`/incidents/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  addTimelineUpdate: (id, body) =>
    request(`/incidents/${id}/updates`, { method: 'POST', body: JSON.stringify(body) }),
  deleteIncident: (id) => request(`/incidents/${id}`, { method: 'DELETE' }),
};
