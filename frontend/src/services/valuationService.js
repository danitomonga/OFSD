import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/v1';

function getAccessToken() {
  const token = localStorage.getItem('access_token');
  if (!token || token === 'null' || token === 'undefined') return null;
  if (token.split('.').length !== 3) return null;
  return token;
}

const valuationAxios = axios.create({
  baseURL: API_BASE_URL,
});

valuationAxios.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export async function fetchInvestorStatement(clientCode, fundId) {
  const response = await valuationAxios.get(`/investors/${encodeURIComponent(clientCode)}/statement`, {
    params: fundId ? { fund_id: fundId } : undefined,
  });
  return response.data;
}

export async function fetchBatchValuationSummary(batchId) {
  const response = await valuationAxios.get(`/batches/${batchId}/valuation-summary`);
  return response.data;
}

export async function listFunds() {
  const response = await valuationAxios.get('/funds');
  return response.data;
}

export async function dryRunEpochValuation({
  fundName,
  startDate,
  endDate,
  performanceRatePercent,
  headOfficeTotal,
}) {
  const response = await valuationAxios.post('/valuation/dry-run', {
    fund_name: String(fundName),
    start_date: startDate,
    end_date: endDate,
    performance_rate_percent: Number(performanceRatePercent),
    head_office_total: Number(headOfficeTotal),
  });
  return response.data;
}

export async function commitEpochValuation({
  fundName,
  startDate,
  endDate,
  performanceRatePercent,
  headOfficeTotal,
}) {
  // Send the SAME payload as dry-run for consistency
  const response = await valuationAxios.post('/valuation/confirm', {
    fund_name: String(fundName),
    start_date: startDate,
    end_date: endDate,
    performance_rate_percent: Number(performanceRatePercent),
    head_office_total: Number(headOfficeTotal),
  });
  return response.data;
}

