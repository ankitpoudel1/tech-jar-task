import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff, UserPlus, AlertCircle, X } from 'lucide-react';

interface RegisterProps {
  onSwitchToLogin: () => void;
}

interface ErrorInfo {
  message: string;
  type: 'error' | 'warning' | 'info';
}

export const Register: React.FC<RegisterProps> = ({ onSwitchToLogin }) => {
  const { register, isLoading } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    firstName: '',
    lastName: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<ErrorInfo | null>(null);
  const [success, setSuccess] = useState<{ message: string; email: string } | null>(null);

  const validatePassword = (password: string): string[] => {
    const errors: string[] = [];
    if (password.length < 8) errors.push('At least 8 characters');
    if (!/[a-z]/.test(password)) errors.push('One lowercase letter');
    if (!/[A-Z]/.test(password)) errors.push('One uppercase letter');
    if (!/\d/.test(password)) errors.push('One number');
    if (!/[@$!%*?&]/.test(password)) errors.push('One special character');
    return errors;
  };

  const getErrorInfo = (errorMessage: string): ErrorInfo => {
    const message = errorMessage.toLowerCase();
    
    if (message.includes('too many') && message.includes('attempt')) {
      return {
        message: 'Too many registration attempts. Please wait 1 hour before trying again.',
        type: 'warning'
      };
    }
    
    if (message.includes('already exists') || message.includes('duplicate')) {
      return {
        message: 'An account with this email or username already exists. Please try different credentials.',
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
    
    if (message.includes('required') || message.includes('invalid format') || message.includes('validation')) {
      return {
        message: errorMessage,
        type: 'error'
      };
    }
    
    return {
      message: errorMessage || 'Registration failed. Please try again.',
      type: 'error'
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);


    if (!formData.email || !formData.username || !formData.password || !formData.confirmPassword) {
      setError({
        message: 'Please fill in all required fields',
        type: 'error'
      });
      return;
    }


    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError({
        message: 'Please enter a valid email address',
        type: 'error'
      });
      return;
    }


    if (formData.username.length < 3) {
      setError({
        message: 'Username must be at least 3 characters long',
        type: 'error'
      });
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      setError({
        message: 'Username can only contain letters, numbers, and underscores',
        type: 'error'
      });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError({
        message: 'Passwords do not match',
        type: 'error'
      });
      return;
    }

    const passwordErrors = validatePassword(formData.password);
    if (passwordErrors.length > 0) {
      setError({
        message: `Password must have: ${passwordErrors.join(', ')}`,
        type: 'error'
      });
      return;
    }

    try {
      const result = await register(
        formData.email,
        formData.username,
        formData.password,
        formData.firstName || undefined,
        formData.lastName || undefined
      );
      

      setSuccess(result);
      setError(null);
      

      setTimeout(() => {
        onSwitchToLogin();
      }, 3000);
      
    } catch (err: any) {
      console.error('Registration error:', err);
      

      let errorMessage = 'Registration failed. Please try again.';
      
      if (err.message) {
        errorMessage = err.message;
      } else if (err.response?.data?.error) {
        errorMessage = err.response.data.error;
      } else if (err.code === 'NETWORK_ERROR' || !navigator.onLine) {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else if (err.code === 'TIMEOUT_ERROR') {
        errorMessage = 'Request timeout. Please try again.';
      }
      
      setError(getErrorInfo(errorMessage));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    

    if (error) {
      setError(null);
    }
  };

  const dismissError = () => {
    setError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !isLoading) {
      e.preventDefault();
      handleSubmit(e as any);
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

  const passwordErrors = formData.password ? validatePassword(formData.password) : [];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-blue-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="flex justify-center">
            <div className="p-3 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full shadow-lg">
              <UserPlus className="h-12 w-12 text-white" />
            </div>
          </div>
          <h2 className="mt-6 text-3xl font-bold text-gray-900">
            Join Crypto Dashboard
          </h2>
          <p className="mt-2 text-gray-600">
            Create your account to start tracking cryptocurrencies
          </p>
          <p className="mt-4 text-sm text-gray-500">
            Already have an account?{' '}
            <button
              onClick={onSwitchToLogin}
              className="font-medium text-blue-600 hover:text-blue-500 transition-colors"
            >
              Sign in here
            </button>
          </p>
        </div>
        
        <div className="bg-white py-8 px-6 shadow-soft rounded-2xl border border-gray-100">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {success && (
              <div className="border border-green-200 bg-green-50 text-green-800 px-4 py-3 rounded-lg">
                <div className="flex items-start">
                  <div className="flex items-center">
                    <svg className="w-5 h-5 mr-2 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="font-medium">{success.message}</div>
                    <div className="text-sm mt-1 text-green-700">
                      Redirecting to login in 3 seconds...
                    </div>
                    <button
                      type="button"
                      onClick={onSwitchToLogin}
                      className="mt-2 text-sm font-medium text-green-700 hover:text-green-800 underline"
                    >
                      Go to Login Now
                    </button>
                  </div>
                </div>
              </div>
            )}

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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="firstName" className="block text-sm font-semibold text-gray-700 mb-2">
                  First Name
                </label>
                <input
                  id="firstName"
                  name="firstName"
                  type="text"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all h-11 text-base"
                  placeholder="First name"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  onKeyDown={handleKeyDown}
                />
              </div>
              
              <div>
                <label htmlFor="lastName" className="block text-sm font-semibold text-gray-700 mb-2">
                  Last Name
                </label>
                <input
                  id="lastName"
                  name="lastName"
                  type="text"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all h-11 text-base"
                  placeholder="Last name"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  onKeyDown={handleKeyDown}
                />
              </div>
            </div>
            
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email Address *
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleInputChange}
                disabled={isLoading}
                onKeyDown={handleKeyDown}
              />
            </div>
            
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700">
                Username *
              </label>
              <input
                id="username"
                name="username"
                type="text"
                required
                className="mt-1 appearance-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                placeholder="Choose a username"
                value={formData.username}
                onChange={handleInputChange}
                disabled={isLoading}
                onKeyDown={handleKeyDown}
              />
            </div>
            
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password *
              </label>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  className="appearance-none relative block w-full px-3 py-2 pr-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                  placeholder="Create a password"
                  value={formData.password}
                  onChange={handleInputChange}
                  disabled={isLoading}
                  onKeyDown={handleKeyDown}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center disabled:opacity-50"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              </div>
              
              {formData.password && (
                <div className="mt-2 text-xs space-y-1">
                  {passwordErrors.map((error, index) => (
                    <div key={index} className="flex items-center text-red-600">
                      <span className="mr-1">✗</span>
                      {error}
                    </div>
                  ))}
                  {passwordErrors.length === 0 && (
                    <div className="flex items-center text-green-600">
                      <span className="mr-1">✓</span>
                      Password meets all requirements
                    </div>
                  )}
                </div>
              )}
            </div>
            
            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                Confirm Password *
              </label>
              <div className="mt-1 relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  className="appearance-none relative block w-full px-3 py-2 pr-10 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                  placeholder="Confirm your password"
                                      value={formData.confirmPassword}
                    onChange={handleInputChange}
                    disabled={isLoading}
                    onKeyDown={handleKeyDown}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center disabled:opacity-50"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  disabled={isLoading}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              </div>
              
              {formData.confirmPassword && (
                <div className="mt-2 text-xs">
                  {formData.password === formData.confirmPassword ? (
                    <div className="flex items-center text-green-600">
                      <span className="mr-1">✓</span>
                      Passwords match
                    </div>
                  ) : (
                    <div className="flex items-center text-red-600">
                      <span className="mr-1">✗</span>
                      Passwords do not match
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading || passwordErrors.length > 0}
              className="w-full flex justify-center items-center h-12 px-6 border border-transparent text-base font-semibold rounded-xl text-white bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {isLoading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
                  Creating account...
                </div>
              ) : (
                <>
                  <UserPlus className="w-5 h-5 mr-2" />
                  Create account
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