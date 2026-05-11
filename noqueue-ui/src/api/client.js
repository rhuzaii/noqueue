import axios from 'axios';

// In dev, Vite proxies /api → http://localhost:8080
// In production, change this to your actual gateway URL
const BASE_URL = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = localStorage.getItem('refreshToken');
        const { data } = await axios.post(`${BASE_URL}/api/v1/users/refresh-token`, { refreshToken: refresh });
        const newToken = data.data.accessToken;
        localStorage.setItem('accessToken', newToken);
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─── Auth ───────────────────────────────────────────────────────────────────
export const authApi = {
  register: (body) => api.post('/api/v1/users/register', body),
  login: (body) => api.post('/api/v1/users/login', body),
  refreshToken: (refreshToken) => api.post('/api/v1/users/refresh-token', { refreshToken }),
  getProfile: () => api.get('/api/v1/users/profile'),
};

// ─── Business ───────────────────────────────────────────────────────────────
export const businessApi = {
  register: (body) => api.post('/api/v1/business/register', body),
  getMyBusinesses: () => api.get('/api/v1/business/my-businesses'),
  getMyBusiness: () => api.get('/api/v1/business/my-businesses'), // alias
  addLocation: (body) => api.post('/api/v1/business/location', body),
  getById: (businessId) => api.get(`/api/v1/business/${businessId}`),
};

// ─── Queue ───────────────────────────────────────────────────────────────────
export const queueApi = {
  create: (body) => api.post('/api/v1/queue', body),
  getByBusiness: (businessId) => api.get(`/api/v1/queue/business/${businessId}`),
  join: (body) => api.post('/api/v1/queue/join', body),
  leave: (queueId) => api.post(`/api/v1/queue/leave/${queueId}`),
  myQueues: () => api.get('/api/v1/queue/my-queues'),
  myEntry: (queueId) => api.get('/api/v1/queue/my-queues'), // returns all; filter by queueId in component
  waitingList: (queueId) => api.get(`/api/v1/queue/waiting-list/${queueId}`),
  callNext: (queueId) => api.post(`/api/v1/queue/callNext/${queueId}`),
  complete: (entryId) => api.post(`/api/v1/queue/complete/${entryId}`),
  skip: (entryId) => api.post(`/api/v1/queue/skip/${entryId}`),
  status: (queueId) => api.get(`/api/v1/queue/status/${queueId}`),
  addWalkin: (body) => api.post('/api/v1/queue/walkin', body),
  pause: (queueId) => api.put(`/api/v1/queue/pause/${queueId}`),
  resume: (queueId) => api.put(`/api/v1/queue/resume/${queueId}`),
  close: (queueId) => api.put(`/api/v1/queue/close/${queueId}`),
};

// ─── Discovery ───────────────────────────────────────────────────────────────
export const discoveryApi = {
  nearby: (params) => api.get('/api/v1/businesses/nearby', { params }),
};

// ─── Prediction ──────────────────────────────────────────────────────────────
export const predictionApi = {
  waitTime: (params) => api.get('/api/v1/predictions/wait-time', { params }),
};

// ─── Analytics ───────────────────────────────────────────────────────────────
export const analyticsApi = {
  dashboard: (businessId, days = 7) => api.get(`/api/v1/analytics/business/${businessId}?days=${days}`),
};

export default api;
