import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/ui/Toast';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AppShell from './components/layout/AppShell';

import { Component, lazy, Suspense } from 'react';
import { Spinner } from './components/ui/Loader';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage'));
const ResourceDetailsPage = lazy(() => import('./pages/ResourceDetailsPage'));
const OptimizationPage = lazy(() => import('./pages/OptimizationPage'));
const ImportPage = lazy(() => import('./pages/ImportPage'));
const CataloguePage = lazy(() => import('./pages/CataloguePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

class RouteBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div role="alert" className="p-6 text-center">
          <p>Unable to open this page. Check your connection and reload.</p>
          <button className="mt-3 text-[#56C7DF]" onClick={() => window.location.reload()}>Reload page</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
        <BrowserRouter>
          <RouteBoundary>
            <Suspense fallback={<Spinner label="Loading page..." />}>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route
                  element={
                    <ProtectedRoute>
                      <AppShell />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/resources" element={<ResourcesPage />} />
                  <Route path="/resources/:id" element={<ResourceDetailsPage />} />
                  <Route path="/optimization" element={<OptimizationPage />} />
                  <Route path="/import" element={<ImportPage />} />
                  <Route path="/catalogue" element={<CataloguePage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>

                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </RouteBoundary>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
    </ThemeProvider>
  );
}
