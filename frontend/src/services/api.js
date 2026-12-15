import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const TOKEN_STORAGE_KEY = 'cloudwaste_token';

let onUnauthorizedCallback = null;

export const setUnauthorizedHandler = (handler) => {
  onUnauthorizedCallback = handler;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const destination = new URL(api.getUri(config), window.location.href);
  const apiOrigin = new URL(API_BASE_URL, window.location.href).origin;
  if (token && destination.origin === apiOrigin && !['/auth/register', '/auth/login'].includes(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      const isAuthEndpoint =
        requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

      const current = localStorage.getItem(TOKEN_STORAGE_KEY);
      if (!isAuthEndpoint && current && error.config?.headers?.Authorization === 'Bearer ' + current) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        if (onUnauthorizedCallback) {
          onUnauthorizedCallback();
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },
  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data;
  },
  me: async (signal) => {
    const { data } = await api.get('/auth/me', { signal });
    return data;
  },
};


export const dashboardApi = {
  getSummary: async () => {
    const { data } = await api.get('/dashboard/summary');
    return data;
  },
  getHeatmap: async (days = 30, limit = 20) => {
    const { data } = await api.get('/dashboard/heatmap', {
      params: { days, limit },
    });
    return data;
  },
};

export const analysisApi = {
  runAll: async (windowDays = 30) => {
    const { data } = await api.post('/analysis/run', { windowDays }, { timeout: 120000 });
    return data;
  },
  runResource: async (resourceId, windowDays = 30) => {
    const { data } = await api.post(`/analysis/resources/${resourceId}`, { windowDays });
    return data;
  },
  getResource: async (resourceId) => {
    const { data } = await api.get(`/analysis/resources/${resourceId}`);
    return data;
  },
};

export const resourcesApi = {
  lookup: async (ids) => (await api.post('/resources/lookup', { ids })).data,
  list: async (params = {}) => {
    const { data } = await api.get('/resources', { params });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/resources/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/resources', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/resources/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/resources/${id}`);
    return data;
  },
};

export const metricsApi = {
  list: async (resourceId, params = {}) => {
    const { data } = await api.get(`/resources/${resourceId}/metrics`, { params });
    return data;
  },
  create: async (resourceId, payload) => {
    const { data } = await api.post(`/resources/${resourceId}/metrics`, payload);
    return data;
  },
  bulkCreate: async (resourceId, metrics) => {
    const response = await api.post(`/resources/${resourceId}/metrics/bulk`, { metrics });
    return { ...response.data, status: response.status };
  },
  remove: async (resourceId, metricId) => {
    const { data } = await api.delete(`/resources/${resourceId}/metrics/${metricId}`);
    return data;
  },
};

export const recommendationsApi = {
  list: async (params = {}) => {
    const { data } = await api.get('/recommendations', { params });
    return data;
  },
  getById: async (id) => {
    const { data } = await api.get(`/recommendations/${id}`);
    return data;
  },
  updateStatus: async (id, actionStatus) => {
    const { data } = await api.patch(`/recommendations/${id}/status`, { actionStatus });
    return data;
  },
};

export const catalogueApi = {
  list: async (params = {}) => {
    const { data } = await api.get('/catalogue', { params });
    return data;
  },
};

export const demoApi = {
  seed: async () => {
    const { data } = await api.post('/demo/seed', {}, { timeout: 120000 });
    return data;
  },
};

export default api;
