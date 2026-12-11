import axios from 'axios';

const resolveDefaultApiBaseUrl = () => {
  if (typeof window !== 'undefined' && window.location?.hostname === '127.0.0.1') {
    return 'http://127.0.0.1:5000/api/v1';
  }
  return 'http://localhost:5000/api/v1';
};

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || resolveDefaultApiBaseUrl(),
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = error?.config?.url || '';
    const isAuthBootstrap = requestUrl.includes('/auth/me') || requestUrl.includes('/auth/login');

    if (status === 401 && !isAuthBootstrap && typeof unauthorizedHandler === 'function') {
      unauthorizedHandler();
    }

    return Promise.reject(error);
  }
);

export default axiosClient;
