import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './context/ToastContext';
import { MainLayout } from './layouts/MainLayout';

import { HomePage } from './pages/HomePage';
import { AboutPage } from './pages/AboutPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { FindWorkersPage } from './pages/FindWorkersPage';
import { WorkerPublicProfilePage } from './pages/WorkerPublicProfilePage';
import { BrowseJobsPage } from './pages/BrowseJobsPage';
import { FairPriceEstimatorPage } from './pages/FairPriceEstimatorPage';
import { WorkerRegisterPage } from './pages/WorkerRegisterPage';
import { CustomerRegisterPage } from './pages/CustomerRegisterPage';
import { LoginPage } from './pages/LoginPage';
import { ContactPage } from './pages/ContactPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { NotFoundPage } from './pages/NotFoundPage';

const WorkerDashboardPage = lazy(() =>
  import('./pages/WorkerDashboardPage').then((m) => ({ default: m.WorkerDashboardPage }))
);
const CustomerDashboardPage = lazy(() =>
  import('./pages/CustomerDashboardPage').then((m) => ({ default: m.CustomerDashboardPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);

const PageLoader = () => (
  <div className="mx-auto max-w-7xl px-4 py-16">
    <div className="h-44 animate-pulse rounded-2xl bg-slate-200" />
  </div>
);

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route element={<MainLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/how-it-works" element={<HowItWorksPage />} />
                    <Route path="/workers" element={<FindWorkersPage />} />
                    <Route path="/workers/:id" element={<WorkerPublicProfilePage />} />
                    <Route path="/jobs" element={<BrowseJobsPage />} />
                    <Route path="/fair-price" element={<FairPriceEstimatorPage />} />
                    <Route path="/register/worker" element={<WorkerRegisterPage />} />
                    <Route path="/register/customer" element={<CustomerRegisterPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/privacy" element={<PrivacyPolicyPage />} />
                    <Route path="/terms" element={<TermsPage />} />

                    <Route
                      path="/dashboard/worker"
                      element={
                        <ProtectedRoute allowedRoles={['worker']}>
                          <WorkerDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dashboard/customer"
                      element={
                        <ProtectedRoute allowedRoles={['customer']}>
                          <CustomerDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dashboard/admin"
                      element={
                        <ProtectedRoute allowedRoles={['admin']}>
                          <AdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />

                    <Route path="*" element={<NotFoundPage />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </LanguageProvider>
    </ErrorBoundary>
  );
};

export default App;
