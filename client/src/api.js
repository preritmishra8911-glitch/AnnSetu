import axios from 'axios';

export const API = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({ baseURL: API + '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('annsetu_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const errMsg = (e) => e?.response?.data?.message || e.message || 'Something went wrong';

export default api;
