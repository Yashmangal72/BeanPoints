import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

// A plain client for the public pages. It deliberately does NOT use the staff client
// (axiosClient.js), which attaches login tokens and tries to refresh them on a 401.
const publicApi = axios.create({ baseURL: API_URL });

// phone: "9876543210", dateOfBirth: "2002-05-15"
export const lookupMember = ({ phone, dateOfBirth }) =>
  publicApi.post('/api/public/lookup', { phone, dateOfBirth }).then((res) => res.data);
