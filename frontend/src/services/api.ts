import axios from 'axios';
import type { ApiResponse, CryptoCurrency, Analytics, Watchlist, Alert, PaginationInfo } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000, // 10 seconds timeout
  headers: {
    'Content-Type': 'application/json',
  },
});


export const authAPI = axios.create({
  baseURL: BASE_URL,
  timeout: 15000, // 15 seconds timeout for auth operations (slightly longer)
  headers: {
    'Content-Type': 'application/json',
  },
});


authAPI.interceptors.request.use(
  (config) => {
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);


authAPI.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {

    if (error.code === 'ECONNABORTED') {
      error.message = 'Request timeout. Please check your connection and try again.';
    } else if (error.code === 'ERR_NETWORK') {
      error.message = 'Network error. Please check your internet connection.';
    }
    
    return Promise.reject(error);
  }
);

export const cryptoAPI = {
  getLatest: async (page = 1, limit = 200): Promise<ApiResponse<{ cryptos: CryptoCurrency[]; pagination: PaginationInfo; message?: string }>> => {
    const response = await api.get(`/crypto/latest?page=${page}&limit=${limit}`);
    return response.data;
  },

  getHistory: async (cryptoId: string, startDate?: string, endDate?: string, page = 1, limit = 200) => {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
    });
    
    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    
    const response = await api.get(`/crypto/history/${cryptoId}?${params}`);
    return response.data;
  },

  search: async (symbol: string): Promise<ApiResponse<CryptoCurrency[]>> => {
    const response = await api.get(`/crypto/search/${symbol}`);
    return response.data;
  },
};

export const analyticsAPI = {
  getAnalytics: async (): Promise<ApiResponse<Analytics>> => {
    const response = await api.get('/analytics');
    return response.data;
  },
};

export const watchlistAPI = {
  getWatchlist: async (): Promise<ApiResponse<Watchlist[]>> => {
    const response = await authAPI.get('/watchlist');
    return response.data;
  },

  getWatchlistByUserId: async (userId: string): Promise<ApiResponse<Watchlist[]>> => {
    const response = await api.get(`/watchlist/${userId}`);
    return response.data;
  },

  addToWatchlist: async (cryptoId: string): Promise<ApiResponse<Watchlist>> => {
    const response = await authAPI.post('/watchlist', {
      crypto_id: cryptoId,
    });
    return response.data;
  },

  removeFromWatchlist: async (cryptoId: string): Promise<ApiResponse<any>> => {
    const response = await authAPI.delete(`/watchlist/${cryptoId}`);
    return response.data;
  },
};

export const alertsAPI = {
  getAlerts: async (): Promise<ApiResponse<Alert[]>> => {
    const response = await authAPI.get('/alerts');
    return response.data;
  },

  getUserAlerts: async (_userId: string): Promise<ApiResponse<{ alerts: Alert[] }>> => {
    const response = await authAPI.get('/alerts');
    return { ...response.data, alerts: response.data.data };
  },

  getAlertsByUserId: async (userId: string): Promise<ApiResponse<Alert[]>> => {
    const response = await api.get(`/alerts/${userId}`);
    return response.data;
  },

  createAlert: async (alert: { user_id?: string; crypto_id: string; condition_type: string; threshold_value: number }): Promise<ApiResponse<Alert>> => {
    const { user_id, ...alertData } = alert;
    const response = await authAPI.post('/alerts', alertData);
    return response.data;
  },

  toggleAlert: async (alertId: string): Promise<ApiResponse<Alert>> => {
    const response = await authAPI.patch(`/alerts/${alertId}/toggle`);
    return response.data;
  },

  deleteAlert: async (alertId: string): Promise<ApiResponse<any>> => {
    const response = await authAPI.delete(`/alerts/${alertId}`);
    return response.data;
  },
};

export const usersAPI = {
  getDefaultUser: async (): Promise<ApiResponse<{ user_id: string }>> => {
    const response = await api.get('/users/default');
    return response.data;
  },
}; 