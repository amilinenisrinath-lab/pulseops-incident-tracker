import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 60000,
});

export function extractErrorMessage(err) {
  const apiError = err?.response?.data?.error;
  if (apiError?.details?.length) {
    const first = apiError.details[0];
    if (first?.message) return `${apiError.message}: ${first.message}`;
  }
  return apiError?.message || err?.message || 'Unexpected network error';
}

export const healthApi = {
  check: () => api.get('/health').then((r) => r.data),
};

export const serviceApi = {
  list: () => api.get('/services').then((r) => r.data.data),
  create: (payload) => api.post('/services', payload).then((r) => r.data.data),
  update: (id, payload) => api.patch(`/services/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/services/${id}`).then((r) => r.data.data),
};

export const incidentApi = {
  list: (params) => api.get('/incidents', { params }).then((r) => r.data),
  metrics: () => api.get('/incidents/metrics').then((r) => r.data.data),
  getById: (id) => api.get(`/incidents/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/incidents', payload).then((r) => r.data.data),
  updateStatus: (id, payload) => api.patch(`/incidents/${id}/status`, payload).then((r) => r.data.data),
  addTimeline: (id, payload) => api.post(`/incidents/${id}/timeline`, payload).then((r) => r.data.data),
};

export default api;