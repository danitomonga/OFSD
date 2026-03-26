import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/v1';

function getAccessToken(): string | null {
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

export type EpochLedgerRow = {
  id: number;
  fund_name: string;
  epoch_start: string;
  epoch_end: string;
  opening: number;
  profit: number;
  closing: number;
  deposits: number;
  withdrawals: number;
  previous_hash: string;
  current_hash: string;
};

export async function fetchInvestorStatement(clientCode: string, fundId?: number) {
  const response = await valuationAxios.get<{
    status: number;
    message: string;
    count: number;
    data: EpochLedgerRow[];
  }>(`/investors/${encodeURIComponent(clientCode)}/statement`, {
    params: fundId ? { fund_id: fundId } : undefined,
  });
  return response.data;
}

export async function fetchBatchValuationSummary(batchId: string | number) {
  const response = await valuationAxios.get<{
    status: number;
    message: string;
    data: {
      batch_id: number;
      initial_capital: number;
      total_profit_earned: number;
      current_value: number;
    };
  }>(`/batches/${batchId}/valuation-summary`);
  return response.data;
}

