const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) {
        message = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return response.json();
}

export const api = {
  getHealth: () => request('/health'),

  getDashboardStats: () => request('/dashboard/stats'),

  getDashboardAnalytics: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.state && filters.state !== 'All') params.set('state', filters.state);
    if (filters.crop && filters.crop !== 'All') params.set('crop', filters.crop);
    if (filters.season && filters.season !== 'All') params.set('season', filters.season);
    if (filters.year && filters.year !== 'All') params.set('year', String(filters.year));
    const qs = params.toString();
    return request(`/dashboard/analytics${qs ? `?${qs}` : ''}`);
  },

  getDashboardExportUrl: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.state && filters.state !== 'All') params.set('state', filters.state);
    if (filters.crop && filters.crop !== 'All') params.set('crop', filters.crop);
    if (filters.season && filters.season !== 'All') params.set('season', filters.season);
    if (filters.year && filters.year !== 'All') params.set('year', String(filters.year));
    const qs = params.toString();
    return `${API_BASE}/dashboard/export${qs ? `?${qs}` : ''}`;
  },

  predictYield: (payload) =>
    request('/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getModelPerformance: () => request('/models/performance'),

  getFeatureImportance: () => request('/models/feature-importance'),

  retrainModels: (preferUploaded = false) =>
    request('/models/train', {
      method: 'POST',
      body: JSON.stringify({ prefer_uploaded: preferUploaded }),
    }),

  uploadDataset: (file, retrain = true) => {
    const formData = new FormData();
    formData.append('file', file);
    return request(`/dataset/upload?retrain=${retrain}`, {
      method: 'POST',
      body: formData,
    });
  },

  getHistory: (paramsObj = {}) => {
    const params = new URLSearchParams();
    Object.entries(paramsObj).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return request(`/history${qs ? `?${qs}` : ''}`);
  },

  deleteHistory: (id) =>
    request(`/history/${id}`, {
      method: 'DELETE',
    }),

  getHistoryExportUrl: (paramsObj = {}) => {
    const params = new URLSearchParams();
    Object.entries(paramsObj).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'All') {
        params.set(k, String(v));
      }
    });
    const qs = params.toString();
    return `${API_BASE}/history/export${qs ? `?${qs}` : ''}`;
  },
};
