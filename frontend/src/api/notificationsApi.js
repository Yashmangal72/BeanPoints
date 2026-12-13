import api from './axiosClient.js';

// [{ id, type: 'EXPIRING' | 'BIRTHDAY' | 'TIER', title, message, link }]
export const fetchNotifications = () => api.get('/api/notifications').then((res) => res.data);