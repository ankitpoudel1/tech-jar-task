import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, LogIn, AlertCircle, X } from 'lucide-react';

interface LoginProps {
  onSwitchToRegister: () => void;
}

interface ErrorInfo {
  message: string;
  type: 'error' | 'warning' | 'info';
}

export const Login: React.FC<LoginProps> = ({ onSwitchToRegister }) => {
  const { login, isLoading } = useAuth();
  const [formData, setFormData] = useState({
    identifier: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<ErrorInfo | null>(null);

  const getErrorInfo = (errorMessage: string): ErrorInfo => {
    const message = errorMessage.toLowerCase();
    
    if (message.includes('too many') && message.includes('attempt')) {
      return {
        message: 'Too many login attempts. Please wait 15 minutes before trying again.',
        type: 'warning'
      };
    }
    
    if (message.includes('invalid credentials') || message.includes('invalid') || message.includes('unauthorized')) {
      return {
        message: 'Invalid email/username or password. Please check your credentials and try again.',
        type: 'error'
      };
    }
    
    if (message.includes('network') || message.includes('fetch') || message.includes('timeout')) {
      return {
        message: 'Network error. Please check your connection and try again.',
        type: 'error'
      };
    }
    
    if (message.includes('server') || message.includes('internal')) {
      return {
        message: 'Server error. Please try again in a few moments.',
        type: 'error'
      };
    }
    
    if (message.includes('inactive') || message.includes('disabled') || message.includes('banned')) {
      return {
        message: 'Your account is inactive. Please contact support for assistance.',
        type: 'warning'
      };
    }
    
    if (message.includes('required') || message.includes('invalid format') || message.includes('validation')) {
      return {
        message: errorMessage,
        type: 'error'
      };
    }
    
    return {
      message: errorMessage || 'Login failed. Please try again.',
      type: 'error'
    };
  };



  const performLogin = async () => {
    setError(null);


    if (!formData.identifier || !formData.password) {
      const errorInfo = {
        message: 'Please fill in all fields',
        type: 'error' as const
      };
      setError(errorInfo);
      return;
    }

    try {
      await login(formData.identifier, formData.password);
    } catch (err: any) {
  
      let errorMessage = 'Login failed. Please try again.';
      
      if (err.message) {
        errorMessage = err.message;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.code === 'NETWORK_ERROR' || !navigator.onLine) {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else if (err.code === 'TIMEOUT_ERROR') {
        errorMessage = 'Request timeout. Please try again.';
      }
      
      const errorInfo = getErrorInfo(errorMessage);
      setError(errorInfo);
      
  
      setFormData(prev => ({
        ...prev,
        password: ''
      }));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    

    if (error && value.length > 2) {
      setError(null);
    }
  };

  const dismissError = () => {
    setError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading) {
      e.preventDefault();
      performLogin();
    }
  };

  const getErrorStyles = (type: string) => {
    switch (type) {
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'info':
        return 'bg-blue-50 border-blue-200 text-blue-800';
      default:
        return 'bg-red-50 border-red-200 text-red-800';
    }
  };

  const getErrorIcon = () => {
    return <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0 mt-0.5" />;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex justify-center">
            <div className="p-3 bg-blue-600 rounded-full shadow-lg">
              <LogIn className="h-12 w-12 text-white" />
            </div>
          </div>
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            Welcome Back
          </h2>
          <p className="mt-2 text-gray-600">
            Sign in to your crypto dashboard
          </p>
          <p className="mt-4 text-sm text-gray-500">
            Don't have an account?{' '}
            <button
              onClick={onSwitchToRegister}
              className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
            >
              Create one here
            </button>
          </p>
        </div>
        
        <div className="bg-white py-8 px-6 shadow-lg rounded-2xl border border-gray-100">
          <form className="space-y-6" noValidate>
            {error && (
              <div className={`border px-4 py-3 rounded-lg ${getErrorStyles(error.type)}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-start">
                    {getErrorIcon()}
                    <div className="text-sm leading-relaxed">
                      {error.message}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={dismissError}
                    className="ml-2 flex-shrink-0 text-current opacity-70 hover:opacity-100 transition-opacity"
                    aria-label="Dismiss error"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
            
            <div className="space-y-5">
              <div>
                <label htmlFor="identifier" className="block text-sm font-semibold text-gray-700 mb-2">
                  Email or Username
                </label>
                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all h-12 text-base"
                  placeholder="Enter your email or username"
                  value={formData.identifier}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  onKeyDown={handleKeyDown}
                />
              </div>
              
              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all h-12 text-base"
                    placeholder="Enter your password"
                    value={formData.password}
                    onChange={handleInputChange}
                    disabled={isLoading}
                    onKeyDown={handleKeyDown}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={performLogin}
                disabled={isLoading}
                className="w-full flex justify-center items-center h-12 px-6 border border-transparent text-base font-semibold rounded-xl text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                    Signing in...
                  </div>
                ) : (
                  <>
                    <LogIn className="w-5 h-5 mr-2" />
                    Sign in
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}; 