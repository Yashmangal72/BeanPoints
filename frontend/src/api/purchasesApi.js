import api from './axiosClient.js';

// { amountPerBlock: 100, pointsPerBlock: 10, expiryDays: 90 }
export const fetchEarningRules = () => api.get('/api/purchases/earning-rules').then((res) => res.data);

// Returns { id, memberId, memberName, amount, pointsEarned, pointsBalance, createdAt }
export const recordPurchase = ({ memberId, amount }) =>
  api.post('/api/purchases', { memberId, amount }).then((res) => res.data);

// Newest first. `page` starts at 0.
export const fetchPurchases = ({ page = 0, size = 10 } = {}) =>
  api.get('/api/purchases', { params: { page, size } }).then((res) => res.data);

// What voiding would do: { pointsEarned, pointsRemovable, pointsAlreadyUsed, alreadyVoided, ... }
export const fetchVoidPreview = (id) => api.get(`/api/purchases/${id}/void-preview`).then((res) => res.data);

// Cancels a purchase (Owner / Manager only)
export const voidPurchase = (id, reason) =>
  api.post(`/api/purchases/${id}/void`, { reason }).then((res) => res.data);