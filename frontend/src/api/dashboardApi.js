import api from './axiosClient.js';

// days: 7, 30 or 90
export const fetchDashboard = (days) =>
  api.get('/api/dashboard', { params: { days } }).then((res) => res.data);

export const fetchPointsActivity = (days) =>
  api.get('/api/dashboard/points-activity', { params: { days } }).then((res) => res.data);

// Points expiring soon + top earners. `days` only affects the top earners.
export const fetchDashboardInsights = (days) =>
  api.get('/api/dashboard/insights', { params: { days } }).then((res) => res.data);