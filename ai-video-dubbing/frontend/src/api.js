import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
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

// Auth APIs
export const authAPI = {
  register: async (username, email, password) => {
    const response = await api.post('/auth/register', { username, email, password });
    return response.data;
  },
  
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
  
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  }
};

// Video APIs
export const videoAPI = {
  upload: async (formData, sourceLanguage, targetLanguage) => {
    const response = await api.post('/video/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      params: { sourceLanguage, targetLanguage }
    });
    return response.data;
  },
  
  getById: async (id) => {
    const response = await api.get(`/video/${id}`);
    return response.data;
  },
  
  getList: async () => {
    const response = await api.get('/video/list');
    return response.data;
  },
  
  delete: async (id) => {
    const response = await api.delete(`/video/${id}`);
    return response.data;
  }
};

export default api;
