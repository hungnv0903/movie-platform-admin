import axios from 'axios';

const API_URL = (import.meta as { env?: { VITE_API_URL?: string } }).env?.VITE_API_URL || 'http://localhost:3000';
const AUTH_CLIENT_HEADER = { 'X-Auth-Client': 'admin' };

function getJwtRole(token: string | null): string | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const payload = JSON.parse(atob(padded)) as { role?: string };
    return typeof payload.role === 'string' ? payload.role : null;
  } catch {
    return null;
  }
}

function redirectToLogin() {
  if (window.location.pathname !== '/login') {
    localStorage.removeItem('user');
    localStorage.removeItem('access_token');
    window.location.href = '/login';
  }
}

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    ...AUTH_CLIENT_HEADER,
  },
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (config.headers) {
    config.headers['X-Auth-Client'] = 'admin';
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: string | null) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (res) => res.data,
  async (err) => {
    const originalRequest = err.config;

    // Auto-heal if a non-admin token somehow ended up in admin localStorage (e.g., before cookie isolation)
    if (
      err.response?.status === 403 &&
      !originalRequest?.url?.includes('/auth/login')
    ) {
      const currentRole = getJwtRole(localStorage.getItem('access_token'));
      if (currentRole && currentRole !== 'admin') {
        redirectToLogin();
        return Promise.reject(err.response?.data || err.message || err);
      }
    }

    if (
      err.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/login') &&
      !originalRequest.url?.includes('/auth/refresh')
    ) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (token && originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return apiClient(originalRequest);
          })
          .catch((queuedErr) => Promise.reject(queuedErr));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshRes = await axios.post<{ access_token?: string; user?: { role?: string } }>(
          `${API_URL}/auth/refresh`,
          {},
          { withCredentials: true, headers: AUTH_CLIENT_HEADER }
        );

        const refreshedRole = refreshRes.data?.user?.role;
        if (refreshedRole && refreshedRole !== 'admin') {
          throw new Error('Phiên làm mới không có quyền quản trị');
        }

        const newAccessToken = refreshRes.data?.access_token;
        if (newAccessToken) {
          const decodedRole = getJwtRole(newAccessToken);
          if (decodedRole && decodedRole !== 'admin') {
            throw new Error('Token làm mới không có quyền quản trị');
          }
          localStorage.setItem('access_token', newAccessToken);
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          }
        }

        processQueue(null, newAccessToken ?? null);
        return apiClient(originalRequest);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        redirectToLogin();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    if (
      err.response?.status === 401 &&
      !originalRequest?.url?.includes('/auth/login') &&
      !originalRequest?.url?.includes('/auth/refresh') &&
      !originalRequest?.url?.includes('/auth/logout')
    ) {
      redirectToLogin();
    }

    return Promise.reject(err.response?.data || err.message || err);
  }
);


