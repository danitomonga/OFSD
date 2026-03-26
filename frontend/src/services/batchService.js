import axios from 'axios';

// API Base Configuration
const API_BASE_URL = 'http://localhost:5000/api/v1';

// Create Axios instance
const batchAxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

function isLikelyJwt(token) {
  if (!token) return false;
  if (token === 'null' || token === 'undefined') return false;
  // Basic JWT shape: header.payload.signature
  return token.split('.').length === 3;
}

// Add token to requests if available
batchAxiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (isLikelyJwt(token)) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      // Avoid sending malformed tokens that trigger 422s
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle response errors
batchAxiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 422) {
      // Token expired/invalid/malformed - clear and redirect
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user_role');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * Batch Service
 * Handles all batch-related API calls
 */
const batchService = {
  /**
   * Get all batches
   * @returns {Promise} API response with batch list
   */
  getAllBatches: async () => {
    try {
      const response = await batchAxiosInstance.get('/batches');
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Create a new batch
   * @param {Object} batchData - Batch information
   * @param {string} batchData.batch_name - Name of the batch
   * @param {string} batchData.date_deployed - Deployment date (YYYY-MM-DD format)
   * @returns {Promise} API response with created batch
   */
  createBatch: async (batchData) => {
    try {
      const response = await batchAxiosInstance.post('/batches', batchData);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Upload Excel file with batch and investment data
   * @param {File} file - Excel file (.xlsx)
   * @returns {Promise} API response with upload result
   */
  uploadExcelBatch: async (file) => {
    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('file', file);

      // Use FormData content type (multipart/form-data)
      const response = await batchAxiosInstance.post(
        '/batches/upload-excel',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Upload Excel file with investor data to a specific batch via the new investment endpoint
   * @param {number} batchId - Batch ID
   * @param {File} file - Excel file (.xlsx)
   * @returns {Promise} API response with upload result
   */
  uploadInvestorsExcel: async (batchId, file) => {
    try {
      const formData = new FormData();
      formData.append('batch_id', batchId);
      formData.append('file', file);

      const response = await batchAxiosInstance.post(
        '/investments/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Add a single investor investment (manual entry)
   */
  addInvestment: async (payload) => {
    try {
      const response = await batchAxiosInstance.post('/investments', payload);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Get batch details
   * @param {number} batchId - Batch ID
   * @returns {Promise} API response with batch details
   */
  getBatchById: async (batchId) => {
    try {
      const response = await batchAxiosInstance.get(`/batches/${batchId}`);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Get batch summary
   * @param {number} batchId - Batch ID
   * @returns {Promise} API response with batch summary
   */
  getBatchSummary: async (batchId) => {
    try {
      const response = await batchAxiosInstance.get(`/batches/${batchId}/summary`);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Get funds in a batch
   * @param {number} batchId - Batch ID
   * @returns {Promise} API response with funds list
   */
  getFundsInBatch: async (batchId) => {
    try {
      const response = await batchAxiosInstance.get(`/batches/${batchId}/funds`);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Delete a batch
   * @param {number} batchId - Batch ID
   * @returns {Promise} API response
   */
  deleteBatch: async (batchId) => {
    try {
      const response = await batchAxiosInstance.delete(`/batches/${batchId}`);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Update a batch
   * @param {number} batchId - Batch ID
   * @param {Object} batchData - Updated batch information
   * @param {string} batchData.batch_name - Name of the batch
   * @param {string} batchData.date_deployed - Deployment date (YYYY-MM-DD format)
   * @returns {Promise} API response with updated batch
   */
  updateBatch: async (batchId, batchData) => {
    try {
      const response = await batchAxiosInstance.put(`/batches/${batchId}`, batchData);
      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Upload Excel file for a specific batch
   * @param {number} batchId - Batch ID
   * @param {File} file - Excel file (.xlsx, .xls, or .csv)
   * @returns {Promise} API response with upload result
   */
  uploadExcelByBatchId: async (batchId, file) => {
    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append('file', file);

      // Use FormData content type (multipart/form-data)
      const response = await batchAxiosInstance.post(
        `/batches/${batchId}/upload-excel`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      return {
        success: true,
        data: response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Get a single batch by ID with investments
   * @param {number} batchId - Batch ID
   * @returns {Promise} API response with batch details
   */
  getBatchById: async (batchId) => {
    try {
      const response = await batchAxiosInstance.get(`/batches/${batchId}`);
      return {
        success: true,
        data: response.data?.data || response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Toggle transferred status of a batch
   * @param {number} batchId - Batch ID
   * @returns {Promise} API response with updated status
   */
  toggleTransferred: async (batchId) => {
    try {
      const response = await batchAxiosInstance.patch(`/batches/${batchId}/toggle-transferred`);
      return {
        success: true,
        data: response.data?.data || response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Toggle active status of a batch
   * @param {number} batchId - Batch ID
   * @returns {Promise} API response with updated status
   */
  toggleActive: async (batchId) => {
    try {
      const response = await batchAxiosInstance.patch(`/batches/${batchId}/toggle-active`);
      return {
        success: true,
        data: response.data?.data || response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },

  /**
   * Update batch deployment confirmation status
   * @param {number} batchId - Batch ID
   * @param {boolean} confirmed - Whether deployment is confirmed
   * @returns {Promise} API response with updated status
   */
  toggleDeploymentConfirmed: async (batchId, confirmed) => {
    try {
      const response = await batchAxiosInstance.patch(`/batches/${batchId}`, {
        deployment_confirmed: confirmed,
      });
      return {
        success: true,
        data: response.data?.data || response.data,
        status: response.status,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || error.message,
        status: error.response?.status,
      };
    }
  },
};

export default batchService;
