import api from './axiosClient.js';

// [{ id, name, description, pointsCost, imageUrl, active, createdAt }], cheapest first
export const fetchRewards = () => api.get('/api/rewards').then((res) => res.data);

// payload: { name, description, pointsCost, imageUrl }
export const createReward = (payload) => api.post('/api/rewards', payload).then((res) => res.data);

// payload: { name, description, pointsCost, imageUrl, active }
export const updateReward = (id, payload) => api.put(`/api/rewards/${id}`, payload).then((res) => res.data);

// Answers 204 (no body). Fails with 409 when the reward was already redeemed.
export const deleteReward = (id) => api.delete(`/api/rewards/${id}`);