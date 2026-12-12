import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

/*
 * The access token (valid ~15 minutes) lives ONLY in this variable, in memory.
 * It is never put in localStorage, so a script injected into the page can't
 * steal it. The long-lived refresh token is an httpOnly cookie that
 * JavaScript can't read at all; the browser sends it automatically.
 */
let accessToken = null;
let onSessionExpired = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

export const setSessionExpiredHandler = (handler) => {
  onSessionExpired = handler;
};

const defaults = {
  baseURL: API_URL,
  withCredentials: true, // lets the browser send/receive the refresh cookie
  headers: { 'X-Requested-With': 'XMLHttpRequest' }, // required by /refresh and /logout
};

// The main client used by the whole app
const api = axios.create(defaults);

// A plain client with no interceptors, used only for refreshing
// (so a failed refresh can never trigger another refresh)
const bare = axios.create(defaults);

/*
 * "Single flight": if five requests all find the token expired at the same
 * moment, only ONE refresh call goes out and they all share its result.
 * This matters because the backend rotates the refresh token on every use;
 * a second simultaneous call would be rejected as a reused token.
 */
let refreshPromise = null;

export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = bare
      .post('/api/auth/refresh')
      .then((response) => {
        accessToken = response.data.accessToken;
        return response.data;
      })
      .catch((error) => {
        accessToken = null;
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

// Attach "Authorization: Bearer <token>" to every request
api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// URLs where a 401 means "wrong credentials", not "token expired"
const NO_REFRESH_URLS = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/logout',
];

// If a request fails with 401: refresh once, then retry it automatically
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const skip = NO_REFRESH_URLS.some((url) => original?.url?.startsWith(url));

    if (status === 401 && original && !original._retried && !skip) {
      original._retried = true;
      try {
        const data = await refreshSession();
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        if (onSessionExpired) onSessionExpired();
      }
    }

    return Promise.reject(error);
  }
);

export default api;