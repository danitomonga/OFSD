import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api/v1';

function getAccessToken() {
  const token = localStorage.getItem('access_token');
  if (!token || token === 'null' || token === 'undefined') return null;
  if (token.split('.').length !== 3) return null;
  return token;
}

const reportAxios = axios.create({
  baseURL: API_BASE_URL,
});

reportAxios.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * Reports (Valuation Runs)
 */
export async function getReports({ fundId = null } = {}) {
  const params = {};
  if (fundId) params.fund_id = fundId;
  const response = await reportAxios.get('/reports', { params });
  return response.data;
}

/**
 * Get detailed report for a specific valuation run (report)
 */
export async function getReportDetail(valuationRunId) {
  const response = await reportAxios.get(`/reports/${valuationRunId}`);
  return response.data;
}

/**
 * Generate and download PDF for a valuation run report
 */
export async function downloadReportPDF(valuationRunId) {
  try {
    const response = await reportAxios.get(`/reports/${valuationRunId}/pdf`, {
      responseType: 'blob',
    });
    
    // Create a blob and trigger download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Valuation_Report_${valuationRunId}_${new Date().toISOString().split('T')[0]}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    return { success: true, message: 'PDF downloaded successfully' };
  } catch (error) {
    throw error;
  }
}

// Backwards-compatible exports (existing imports may still use these names)
export async function getValuationRuns(fundId = null) {
  return getReports({ fundId });
}

export async function getValuationRunDetail(valuationRunId) {
  return getReportDetail(valuationRunId);
}

export async function generateValuationRunPDF(valuationRunId) {
  return downloadReportPDF(valuationRunId);
}

/**
 * Get all batches with summary data (legacy)
 */
export async function getAllBatches() {
  const response = await reportAxios.get('/batches');
  return response.data;
}

/**
 * Get comprehensive batch summary (legacy)
 */
export async function getBatchSummary(batchId) {
  const response = await reportAxios.get(`/batches/${batchId}/summary`);
  return response.data;
}

/**
 * Generate and download investor statement PDF for a specific investor
 */
export async function generateInvestorStatementPDF(clientCode) {
  try {
    const response = await reportAxios.get(`/investors/${clientCode}/statement/pdf`, {
      responseType: 'blob',
    });
    
    // Create a blob and trigger download
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Statement_${clientCode}_${new Date().toISOString().split('T')[0]}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    return { success: true, message: 'PDF downloaded successfully' };
  } catch (error) {
    throw error;
  }
}

/**
 * Get investor statement data (JSON)
 */
export async function getInvestorStatementData(clientCode, { period, fundId } = {}) {
  const params = {};
  if (period) params.period = period;
  if (fundId) params.fund_id = fundId;
  const response = await reportAxios.get(`/investors/${clientCode}/statement`, { params });
  return response.data;
}

/**
 * Generate and download batch summary report (Excel) (legacy)
 */
export async function generateBatchSummaryReport(batchId) {
  try {
    const response = await reportAxios.get(`/reports/batch/${batchId}/summary`, {
      responseType: 'blob',
    });
    
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Batch_Report_${batchId}_${new Date().toISOString().split('T')[0]}.xlsx`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    return { success: true, message: 'Batch report downloaded successfully' };
  } catch (error) {
    throw error;
  }
}

/**
 * Get batch reconciliation report (legacy)
 */
export async function getBatchReconciliationReport(batchId) {
  const response = await reportAxios.get(`/reports/batch/${batchId}/reconciliation`);
  return response.data;
}

/**
 * Generate and download multi-batch portfolio report (Excel) (legacy)
 */
export async function generateMultiBatchPortfolioReport(batchIds, fundFilter = '') {
  try {
    const ids = Array.isArray(batchIds) ? batchIds : String(batchIds || '').split(',');
    const normalized = ids
      .map((x) => String(x || '').trim())
      .filter(Boolean)
      .map((x) => (x.includes(':') ? x.split(':')[0] : x))
      .map((x) => x.replace(/[^\d]/g, ''))
      .filter(Boolean);
    const batchIdString = Array.from(new Set(normalized)).join(',');
    const params = { batch_ids: batchIdString };
    
    if (fundFilter) {
      params.fund_name = fundFilter;
    }
    
    const response = await reportAxios.get('/reports/portfolio/multi-batch', {
      params,
      responseType: 'blob',
    });
    
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Portfolio_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    return { success: true, message: 'Portfolio report downloaded successfully' };
  } catch (error) {
    throw error;
  }
}

/**
 * Export batch to Excel (legacy)
 */
export async function exportBatchToExcel(batchId) {
  try {
    const response = await reportAxios.get(`/reports/batch/${batchId}/summary`, {
      responseType: 'blob',
    });
    
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `batch_${batchId}_export.xlsx`);
    document.body.appendChild(link);
    link.click();
    link.parentNode.removeChild(link);
    window.URL.revokeObjectURL(url);
    
    return { success: true, message: 'Excel file downloaded successfully' };
  } catch (error) {
    throw error;
  }
}

/**
 * Get fund distributions by batch (legacy)
 */
export async function getFundDistributions(batchId, fundName) {
  const response = await reportAxios.get(`/batches/${batchId}/funds/${fundName}/distributions`);
  return response.data;
}
