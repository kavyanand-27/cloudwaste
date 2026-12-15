import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { ErrorState } from '../ui/States';
import { Spinner } from '../ui/Loader';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading, restoreError, retrySession } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B111C] flex items-center justify-center">
        <Spinner label="Restoring session..." />
      </div>
    );
  }

  if (restoreError) return <ErrorState title="Session verification unavailable" message={restoreError} onRetry={retrySession} />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
