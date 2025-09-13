import React, { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authAPI } from '../services/api';

interface AuthUser {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  role: 'USER' | 'ADMIN' | 'PREMIUM';
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  register: (email: string, username: string, password: string, firstName?: string, lastName?: string) => Promise<{ message: string; email: string }>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  updateProfile: (data: { firstName?: string; lastName?: string; username?: string }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACCESS_TOKEN_KEY = 'crypto_dashboard_access_token';
const REFRESH_TOKEN_KEY = 'crypto_dashboard_refresh_token';

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user;


  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (token) {
      authAPI.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    }


    const responseInterceptor = authAPI.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;
        

        const isAuthEndpoint = originalRequest.url?.includes('/auth/login') || 
                               originalRequest.url?.includes('/auth/register');
        
        if (error.response?.status === 401 && 
            !originalRequest._retry && 
            !isAuthEndpoint && 
            localStorage.getItem(REFRESH_TOKEN_KEY)) {
          originalRequest._retry = true;
          
          try {
            await refreshToken();
            const newToken = localStorage.getItem(ACCESS_TOKEN_KEY);
            if (newToken) {
              originalRequest.headers['Authorization'] = `Bearer ${newToken}`;
              return authAPI(originalRequest);
            }
          } catch (refreshError) {
            logout();
            return Promise.reject(refreshError);
          }
        }
        
        return Promise.reject(error);
      }
    );

    return () => {
      authAPI.interceptors.response.eject(responseInterceptor);
    };
  }, []);

  // Check if user is logged in on app start
  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem(ACCESS_TOKEN_KEY);
      const refreshTokenValue = localStorage.getItem(REFRESH_TOKEN_KEY);
      
      if (token && refreshTokenValue) {
        try {
          authAPI.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          const response = await authAPI.get('/auth/profile');
          setUser(response.data.data.user);
        } catch (error) {
          console.error('Failed to get user profile:', error);
          // Try to refresh token
          try {
            await refreshToken();
          } catch (refreshError) {
            console.error('Failed to refresh token:', refreshError);
            logout();
          }
        }
      }
      
      setIsLoading(false);
    };

    initializeAuth();
  }, []);

  const login = async (identifier: string, password: string): Promise<void> => {
    try {
      setIsLoading(true);
      const response = await authAPI.post('/auth/login', { identifier, password });
      
      const { user: userData, accessToken, refreshToken: refreshTokenValue } = response.data.data;
      
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshTokenValue);
      authAPI.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
      
      setUser(userData);
    } catch (error: any) {
      // Handle different types of errors
      if (error.code === 'ECONNABORTED') {
        throw new Error('Request timeout. Please check your connection and try again.');
      }
      
      if (error.code === 'ERR_NETWORK' || !navigator.onLine) {
        throw new Error('Network error. Please check your internet connection.');
      }
      
      if (error.response) {
        // Server responded with error status
        const status = error.response.status;
        const errorMessage = error.response.data?.error || 'An error occurred';
        
        switch (status) {
          case 400:
            throw new Error(errorMessage || 'Invalid request. Please check your input.');
          case 401:
            throw new Error(errorMessage || 'Invalid credentials');
          case 403:
            throw new Error('Account access denied. Please contact support.');
          case 404:
            throw new Error('Service not found. Please try again later.');
          case 429:
            throw new Error(errorMessage || 'Too many login attempts. Please wait before trying again.');
          case 500:
          case 502:
          case 503:
          case 504:
            throw new Error('Server error. Please try again in a few moments.');
          default:
            throw new Error(errorMessage || 'Login failed. Please try again.');
        }
      } else if (error.request) {
        // Request was made but no response received
        throw new Error('No response from server. Please check your connection.');
      } else {
        // Something else happened
        throw new Error(error.message || 'Login failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    email: string, 
    username: string, 
    password: string, 
    firstName?: string, 
    lastName?: string
  ): Promise<{ message: string; email: string }> => {
    try {
      setIsLoading(true);
      await authAPI.post('/auth/register', {
        email,
        username,
        password,
        firstName,
        lastName
      });
      
      // Don't auto-login after registration - return success info instead
      return {
        message: 'Account created successfully! Please sign in with your credentials.',
        email: email
      };
    } catch (error: any) {
      console.error('Registration error details:', error);
      
      // Handle different types of errors
      if (error.code === 'ECONNABORTED') {
        throw new Error('Request timeout. Please check your connection and try again.');
      }
      
      if (error.code === 'ERR_NETWORK' || !navigator.onLine) {
        throw new Error('Network error. Please check your internet connection.');
      }
      
      if (error.response) {
        const status = error.response.status;
        const errorMessage = error.response.data?.error || 'An error occurred';
        
        switch (status) {
          case 400:
            throw new Error(errorMessage || 'Invalid registration data. Please check your input.');
          case 409:
            throw new Error(errorMessage || 'User with this email or username already exists');
          case 429:
            throw new Error(errorMessage || 'Too many registration attempts. Please wait before trying again.');
          case 500:
          case 502:
          case 503:
          case 504:
            throw new Error('Server error. Please try again in a few moments.');
          default:
            throw new Error(errorMessage || 'Registration failed. Please try again.');
        }
      } else if (error.request) {
        throw new Error('No response from server. Please check your connection.');
      } else {
        throw new Error(error.message || 'Registration failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      const refreshTokenValue = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (refreshTokenValue) {
        await authAPI.post('/auth/logout', { refreshToken: refreshTokenValue });
      }
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    delete authAPI.defaults.headers.common['Authorization'];
    setUser(null);
  };

  const refreshToken = async (): Promise<void> => {
    const refreshTokenValue = localStorage.getItem(REFRESH_TOKEN_KEY);
    if (!refreshTokenValue) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await authAPI.post('/auth/refresh', { 
        refreshToken: refreshTokenValue 
      });
      
      const { accessToken, refreshToken: newRefreshToken } = response.data.data;
      
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(REFRESH_TOKEN_KEY, newRefreshToken);
      authAPI.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
    } catch (error) {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      delete authAPI.defaults.headers.common['Authorization'];
      setUser(null);
      throw error;
    }
  };

  const updateProfile = async (data: { 
    firstName?: string; 
    lastName?: string; 
    username?: string; 
  }): Promise<void> => {
    try {
      setIsLoading(true);
      const response = await authAPI.patch('/users/profile', data);
      setUser(response.data.data.user);
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Profile update failed');
    } finally {
      setIsLoading(false);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
    try {
      setIsLoading(true);
      await authAPI.patch('/users/change-password', { currentPassword, newPassword });
      // After password change, user needs to login again
      await logout();
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Password change failed');
    } finally {
      setIsLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    register,
    logout,
    refreshToken,
    updateProfile,
    changePassword
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 