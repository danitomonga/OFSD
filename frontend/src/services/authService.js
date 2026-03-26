import axios from 'axios';

// API Base Configuration
const API_BASE_URL = 'http://localhost:5000/api/v1';

// Create Axios instance
const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

function isLikelyJwt(token) {
  if (!token) return false;
  if (token === 'null' || token === 'undefined') return false;
  return token.split('.').length === 3;
}

// Add token to requests if available
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (isLikelyJwt(token)) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle response errors
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 || error.response?.status === 422) {
      // Token expired/invalid/malformed - clear localStorage and redirect to login
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user_role');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * Authentication Service
 * Handles all authentication-related API calls
 */
const authService = {
  /**
   * Register a new user
   * @param {Object} userData - User registration data
   * @param {string} userData.name - User's full name
   * @param {string} userData.email - User's email address
   * @param {string} userData.password - User's password
   * @param {string} userData.user_role - User's role (admin, user, etc.)
   * @returns {Promise} API response with user data
   */
  register: async (userData) => {
    try {
      const response = await axiosInstance.post('/users', userData);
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
   * Login user
   * @param {Object} credentials - Login credentials
   * @param {string} credentials.email - User's email address
   * @param {string} credentials.password - User's password
   * @returns {Promise} API response with access token and user role
   */
  login: async (credentials) => {
    try {
      const response = await axiosInstance.post('/login', credentials);
      const { value } = response.data;

      // Store tokens and user role in localStorage
      if (value.access_token) {
        localStorage.setItem('access_token', value.access_token);
        if (value.refresh_token) {
          localStorage.setItem('refresh_token', value.refresh_token);
        }
        if (value.user_role) {
          localStorage.setItem('user_role', value.user_role);
        }
      }

      return {
        success: true,
        data: value,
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
   * Logout user
   * Clears authentication data from localStorage
   */
  logout: () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('user_role');
  },

  /**
   * Get current user's role from localStorage
   * @returns {string|null} User role or null if not logged in
   */
  getUserRole: () => {
    return localStorage.getItem('user_role');
  },

  /**
   * Get access token from localStorage
   * @returns {string|null} Access token or null if not available
   */
  getAccessToken: () => {
    return localStorage.getItem('access_token');
  },

  /**
   * Check if user is authenticated
   * @returns {boolean} True if user has valid access token
   */
  isAuthenticated: () => {
    return !!localStorage.getItem('access_token');
  },
};

export default authService;
