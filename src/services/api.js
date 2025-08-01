import axios from 'axios';

// API base URL - will be injected by Amplify build process
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Data Status API - now using /redshift endpoint
export const fetchDataStatus = async () => {
  try {
    const response = await api.get('/redshift');
    return response.data;
  } catch (error) {
    // For development, return mock data if API is not available
    if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
      console.warn('API not available, using mock data');
      return getMockDataStatus();
    }
    throw error;
  }
};

// Configuration API
export const fetchConfig = async () => {
  try {
    const response = await api.get('/config');
    return response.data;
  } catch (error) {
    // For development, return mock config if API is not available
    if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
      console.warn('API not available, using mock config');
      return getMockConfig();
    }
    throw error;
  }
};

export const saveConfig = async (configData) => {
  try {
    const response = await api.post('/config', configData);
    return response.data;
  } catch (error) {
    // For development, simulate success if API is not available
    if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
      console.warn('API not available, simulating save success');
      return { success: true };
    }
    throw error;
  }
};

// Data History API
export const fetchDataHistory = async (sourceId) => {
  try {
    const response = await api.get(`/data-history?source=${sourceId}`);
    return response.data;
  } catch (error) {
    if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
      console.warn('API not available, using mock history');
      return getMockDataHistory(sourceId);
    }
    throw error;
  }
};

// Mock data for development
const getMockDataStatus = () => [
  {
    id: 1,
    tableName: 'acquisition.arjay_sales',
    displayName: 'Arjay',
    status: 'stale',
    lastLoaded: '2024-01-15T10:00:00Z',
    slaCutoff: '2024-01-14T12:00:00Z',
    notes: 'Data pipeline issue',
    trendPercentage: 65
  },
  {
    id: 2,
    tableName: 'acquisition.ops_data',
    displayName: 'OPS',
    status: 'fresh',
    lastLoaded: '2024-01-16T08:00:00Z',
    slaCutoff: '2024-01-16T10:00:00Z',
    notes: 'N/A',
    trendPercentage: 95
  },
  {
    id: 3,
    tableName: 'acquisition.pax_orders',
    displayName: 'PAX',
    status: 'fresh',
    lastLoaded: '2024-01-16T08:00:00Z',
    slaCutoff: '2024-01-16T09:00:00Z',
    notes: 'N/A',
    trendPercentage: 90
  },
  {
    id: 4,
    tableName: 'acquisition.ampac_inventory',
    displayName: 'AMPAC',
    status: 'stale',
    lastLoaded: '2024-01-15T17:00:00Z',
    slaCutoff: '2024-01-15T18:00:00Z',
    notes: 'Delayed upstream dependency',
    trendPercentage: 45
  },
  {
    id: 5,
    tableName: 'acquisition.vivabox_sales',
    displayName: 'Vivabox',
    status: 'fresh',
    lastLoaded: '2024-01-16T11:00:00Z',
    slaCutoff: '2024-01-16T12:00:00Z',
    notes: 'N/A',
    trendPercentage: 88
  },
  {
    id: 6,
    tableName: 'acquisition.veritiv_core',
    displayName: 'Veritiv',
    status: 'unknown',
    lastLoaded: '2024-01-15T13:00:00Z',
    slaCutoff: '2024-01-15T14:00:00Z',
    notes: 'Data quality checks failed',
    trendPercentage: 0
  }
];

const getMockConfig = () => [
  {
    id: 1,
    tableName: 'acquisition.arjay_sales',
    displayName: 'Arjay',
    slaThreshold: 24, // hours
    trackingEnabled: true
  },
  {
    id: 2,
    tableName: 'acquisition.ops_data',
    displayName: 'OPS',
    slaThreshold: 2, // hours
    trackingEnabled: true
  },
  {
    id: 3,
    tableName: 'acquisition.pax_orders',
    displayName: 'PAX',
    slaThreshold: 1, // hours
    trackingEnabled: true
  },
  {
    id: 4,
    tableName: 'acquisition.ampac_inventory',
    displayName: 'AMPAC',
    slaThreshold: 1, // hours
    trackingEnabled: true
  },
  {
    id: 5,
    tableName: 'acquisition.vivabox_sales',
    displayName: 'Vivabox',
    slaThreshold: 1, // hours
    trackingEnabled: true
  },
  {
    id: 6,
    tableName: 'acquisition.veritiv_core',
    displayName: 'Veritiv',
    slaThreshold: 1, // hours
    trackingEnabled: false
  }
];

const getMockDataHistory = (sourceId) => {
  const now = new Date();
  const history = [];
  
  for (let i = 30; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    history.push({
      date: date.toISOString().split('T')[0],
      status: Math.random() > 0.2 ? 'fresh' : 'stale',
      loadTime: date.toISOString(),
      recordsProcessed: Math.floor(Math.random() * 10000) + 1000
    });
  }
  
  return history;
};

export default api; 