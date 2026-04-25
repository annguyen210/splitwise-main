import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  getCurrentUser: () => api.get('/auth/me'),
  updateProfile: (userData) => api.put('/auth/profile', userData),
  setGuardian: (guardianData) => api.put('/auth/guardian', guardianData),
  completeOnboarding: () => api.put('/auth/onboarding/complete'),
};

// Measurements API
export const measurementsAPI = {
  create: (measurementData) => api.post('/measurements', measurementData),
  getAll: (params) => api.get('/measurements', { params }),
  getById: (id) => api.get(`/measurements/${id}`),
  getStats: (params) => api.get('/measurements/stats/overview', { params }),
};

// SOS API
export const sosAPI = {
  trigger: (alertData) => api.post('/sos/trigger', alertData),
  getAll: (params) => api.get('/sos', { params }),
  acknowledge: (id) => api.put(`/sos/${id}/acknowledge`),
  resolve: (id, notes) => api.put(`/sos/${id}/resolve`, { notes }),
  cancelFalseAlarm: (id) => api.put(`/sos/${id}/cancel`),
};

// Symptoms API
export const symptomsAPI = {
  create: (symptomData) => api.post('/symptoms', symptomData),
  getAll: (params) => api.get('/symptoms', { params }),
  getById: (id) => api.get(`/symptoms/${id}`),
  update: (id, data) => api.put(`/symptoms/${id}`, data),
  delete: (id) => api.delete(`/symptoms/${id}`),
  getStats: (params) => api.get('/symptoms/stats/overview', { params }),
};

// Medications API
export const medicationsAPI = {
  create: (medicationData) => api.post('/medications', medicationData),
  getAll: (params) => api.get('/medications', { params }),
  getById: (id) => api.get(`/medications/${id}`),
  update: (id, data) => api.put(`/medications/${id}`, data),
  delete: (id) => api.delete(`/medications/${id}`),
  markTaken: (id) => api.post(`/medications/${id}/taken`),
  markMissed: (id) => api.post(`/medications/${id}/missed`),
};

// Weather API
export const weatherAPI = {
  getCurrent: () => api.get('/weather/current'),
  getForecast: (params) => api.get('/weather/forecast', { params }),
  updateLocation: (locationData) => api.put('/weather/location', locationData),
  checkAlert: (params) => api.get('/weather/check-alert', { params }),
};

// Reports API
export const reportsAPI = {
  getWeekly: (params) => api.get('/reports/weekly', { params, responseType: 'blob' }),
  getCustom: (params) => api.get('/reports/custom', { params, responseType: 'blob' }),
};

// Push Notifications API
export const pushAPI = {
  getVapidPublicKey: () => api.get('/push/vapid-public-key'),
  subscribe: (subscriptionData) => api.post('/push/subscribe', subscriptionData),
  unsubscribe: (endpoint) => api.post('/push/unsubscribe', { endpoint }),
  getSubscriptions: () => api.get('/push/subscriptions'),
  sendTest: () => api.post('/push/test'),
};

export default api;
