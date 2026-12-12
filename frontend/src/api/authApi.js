import api from './axiosClient.js';

// Each function returns the response body (res.data) so callers stay simple.

export const loginRequest = (email, password) =>
  api.post('/api/auth/login', { email, password }).then((res) => res.data);

export const registerRequest = ({ fullName, email, password, inviteCode }) =>
  api
    .post('/api/auth/register', { fullName, email, password, inviteCode })
    .then((res) => res.data);

export const logoutRequest = () =>
  api.post('/api/auth/logout').then((res) => res.data);

// Answers with a brand-new session (the backend signs out every old one)
export const changePasswordRequest = ({ currentPassword, newPassword }) =>
  api
    .post('/api/auth/change-password', { currentPassword, newPassword })
    .then((res) => res.data);