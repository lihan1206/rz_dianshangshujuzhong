import axios from 'axios';

const http = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem('ecom-token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

http.interceptors.response.use(
  (resp) => resp,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ecom-token');
      localStorage.removeItem('ecom-user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export function takeErrMsg(error: unknown) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.detail || error.message || '请求失败';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return '发生未知异常';
}

export default http;

