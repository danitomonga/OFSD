import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/v1';

function getAccessToken() {
  const token = localStorage.getItem('access_token');
  if (!token || token === 'null' || token === 'undefined') return null;
  if (token.split('.').length !== 3) return null;
  return token;
}

const adminAxios = axios.create({ baseURL: API_BASE_URL });

adminAxios.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---- Funds (core funds) ----
export async function getCoreFunds() {
  const res = await adminAxios.get('/funds');
  return res.data;
}

export async function createCoreFund(fund_name) {
  const res = await adminAxios.post('/funds', { name: fund_name, status: 'Active' });
  return res.data;
}

export async function updateCoreFund(fundId, patch) {
  const res = await adminAxios.patch(`/funds/${fundId}`, patch);
  return res.data;
}

export async function deactivateCoreFund(fundId) {
  const res = await adminAxios.delete(`/funds/${fundId}`);
  return res.data;
}

// ---- Investors ----
export async function getInvestorsRegistry() {
  const res = await adminAxios.get('/investors');
  return res.data;
}

export async function getInvestorProfile(clientCode) {
  const res = await adminAxios.get(`/investors/${encodeURIComponent(clientCode)}`);
  return res.data;
}

export async function updateInvestorProfile(clientCode, patch) {
  const res = await adminAxios.patch(`/investors/${encodeURIComponent(clientCode)}`, patch);
  return res.data;
}

// ---- Withdrawals ----
export async function listWithdrawals(status) {
  const res = await adminAxios.get('/withdrawals', { params: status ? { status } : undefined });
  return res.data;
}

export async function createWithdrawal(payload) {
  const res = await adminAxios.post('/withdrawals', payload);
  return res.data;
}

export async function updateWithdrawal(withdrawalId, patch) {
  const res = await adminAxios.patch(`/withdrawals/${withdrawalId}`, patch);
  return res.data;
}

// ---- Withdrawal Upload ----
export async function uploadWithdrawals(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await adminAxios.post('/withdrawals/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

