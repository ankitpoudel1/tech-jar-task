import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Login } from './Login';
import { Register } from './Register';

interface AuthWrapperProps {
  children: React.ReactNode;
}

export const AuthWrapper: React.FC<AuthWrapperProps> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const [showRegister, setShowRegister] = useState(false);
  const [hasAttemptedAuth, setHasAttemptedAuth] = useState(false);


  React.useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setHasAttemptedAuth(true);
    }
  }, [isLoading, isAuthenticated]);

  // Only show loading spinner on initial app load, not during login attempts
  if (isLoading && !hasAttemptedAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Show auth forms if not authenticated
  if (!isAuthenticated) {
    return showRegister ? (
      <Register onSwitchToLogin={() => setShowRegister(false)} />
    ) : (
      <Login onSwitchToRegister={() => setShowRegister(true)} />
    );
  }

  // Show main app if authenticated
  return <>{children}</>;
}; 