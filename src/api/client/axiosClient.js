import axios from 'axios';
import { apiConfig } from '../../config/apiConfig';
import { handleApiError } from './errorHandler';

// Initialize axios instance safely without throwing at frontend import time
const axiosClient = axios.create();

// Validate and apply configuration at the exact moment an API call is made
axiosClient.interceptors.request.use(
  (config) => {
    // Front API calls set their own base URL, because they go through this site's server
    if (config.baseURL === undefined) config.baseURL = apiConfig.baseUrl;
    config.timeout ||= apiConfig.timeout;

    // A signed-in visitor's own access token. This site's credentials are never sent from the browser.
    const isTokenEndpoint = config.url?.includes('/v1/oauth/token');
    if (!isTokenEndpoint && config.baseURL && typeof window !== 'undefined') {
      const token = localStorage.getItem('token') || localStorage.getItem('access_token');
      if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`;
    }

    config.headers['X-Request-Timestamp'] = new Date().toISOString();
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

axiosClient.interceptors.response.use(
  (response) => {
    return response.data;
  },
  (error) => {
    const formattedError = handleApiError(error);
    return Promise.reject(formattedError);
  }
);

export default axiosClient;
