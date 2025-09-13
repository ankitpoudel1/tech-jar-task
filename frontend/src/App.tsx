
import { AuthProvider } from './context/AuthContext';
import { AuthWrapper } from './components/AuthWrapper';
import { Dashboard } from './components/Dashboard';
import { ErrorBoundary } from './components/ErrorBoundary';

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AuthWrapper>
          <Dashboard />
        </AuthWrapper>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
