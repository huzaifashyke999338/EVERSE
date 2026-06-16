import axios from 'axios';
import toast from 'react-hot-toast';

const baseURL = (import.meta.env.VITE_API_URL || '') + '/api';

const api = axios.create({ baseURL });

// Attach JWT from localStorage to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('everse_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global response error handling
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || error.message || 'Something went wrong';

    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      // token invalid/expired — clear and bounce to login
      localStorage.removeItem('everse_token');
      if (!window.location.pathname.startsWith('/login')) {
        window.location.href = '/login';
      }
    }
    error.message = message;
    return Promise.reject(error);
  }
);

// Helper that shows a toast on failure automatically
export const withToast = async (promise, { success } = {}) => {
  try {
    const res = await promise;
    if (success) toast.success(success);
    return res.data;
  } catch (err) {
    toast.error(err.message);
    throw err;
  }
};

export default api;
