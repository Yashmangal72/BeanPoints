import api from './axiosClient.js';

export const fetchRedemptions = ({ page = 0, size = 10 } = {}) =>
  api.get('/api/redemptions', { params: { page, size } }).then((res) => res.data);

export const redeemReward = ({ memberId, rewardId }) =>
  api.post('/api/redemptions', { memberId, rewardId }).then((res) => res.data);