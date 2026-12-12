import api from './axiosClient.js';

// All of these are OWNER-only on the backend (/api/staff/**).

// [{ id, fullName, email, role, active, mustChangePassword, lastLoginAt, createdAt }]
export const fetchStaff = () => api.get('/api/staff').then((res) => res.data);

export const updateStaffRole = (id, role) =>
  api.patch(`/api/staff/${id}/role`, { role }).then((res) => res.data);

export const setStaffActive = (id, active) =>
  api.patch(`/api/staff/${id}/${active ? 'activate' : 'deactivate'}`).then((res) => res.data);

// [{ id, role, status, createdAt, expiresAt, createdByName, usedAt, usedByName }]
export const fetchInvites = () => api.get('/api/staff/invites').then((res) => res.data);

// Returns { id, code, role, expiresAt }. The code is only ever returned here.
export const createInvite = ({ role, expiresInDays }) =>
  api.post('/api/staff/invites', { role, expiresInDays }).then((res) => res.data);

export const revokeInvite = (id) => api.delete(`/api/staff/invites/${id}`);