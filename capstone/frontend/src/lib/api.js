import axios from 'axios';

function resolveApiBase() {
  const raw = import.meta.env.VITE_API_URL?.trim();
  if (!raw) return '/api';
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

const API_BASE = resolveApiBase();

const api = axios.create({
  baseURL: API_BASE,
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('monetra_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to reach Monetra server. Check your connection and try again.';
    return Promise.reject({
      status: error.response?.status || 0,
      message,
      errors: error.response?.data?.errors || [],
    });
  }
);

export default api;
export { API_BASE };
