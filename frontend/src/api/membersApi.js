import api from './axiosClient.js';

// Members list. `search`, `tier` ('ALL' or BRONZE/SILVER/GOLD/PLATINUM), `sort`
// (newest | oldest | name | points), `page` starts at 0.
// axios leaves out any parameter whose value is undefined.
export const fetchMembers = ({ search, tier, sort, page, size }) =>
  api
    .get('/api/members', {
      params: {
        search: search || undefined,
        tier: tier && tier !== 'ALL' ? tier : undefined,
        sort,
        page,
        size,
      },
    })
    .then((res) => res.data);

// { ALL: 1284, BRONZE: 526, SILVER: 436, GOLD: 233, PLATINUM: 89 }
export const fetchTierCounts = () => api.get('/api/members/tier-counts').then((res) => res.data);

export const fetchMember = (id) => api.get(`/api/members/${id}`).then((res) => res.data);

// Profile + totals + progress to the next tier
export const fetchMemberOverview = (id) => api.get(`/api/members/${id}/overview`).then((res) => res.data);

export const fetchMemberPurchases = (id, { page = 0, size = 10 } = {}) =>
  api.get(`/api/members/${id}/purchases`, { params: { page, size } }).then((res) => res.data);

export const fetchMemberRedemptions = (id, { page = 0, size = 10 } = {}) =>
  api.get(`/api/members/${id}/redemptions`, { params: { page, size } }).then((res) => res.data);

export const fetchMemberTransactions = (id, { page = 0, size = 10 } = {}) =>
  api.get(`/api/members/${id}/transactions`, { params: { page, size } }).then((res) => res.data);

export const createMember = (payload) => api.post('/api/members', payload).then((res) => res.data);

export const updateMember = (id, payload) => api.put(`/api/members/${id}`, payload).then((res) => res.data);

// Add or remove points with a reason (Owner / Manager only). points > 0 adds, points < 0 removes.
export const adjustMemberPoints = (id, { points, reason }) =>
  api.post(`/api/members/${id}/adjustments`, { points, reason }).then((res) => res.data);