import api from './axiosClient.js';

export const fetchTransactions = ({ kind, search, from, to, page = 0, size = 10 } = {}) =>
  api
    .get('/api/transactions', {
      params: {
        kind: kind && kind !== 'ALL' ? kind : undefined,
        search: search || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        size,
      },
    })
    .then((res) => res.data);