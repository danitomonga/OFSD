import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import './styles/globals.css';
import 'bootstrap/dist/css/bootstrap.min.css';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BatchDetails from './pages/BatchDetails';
import AdminPerformanceTrigger from './pages/AdminPerformanceTrigger';
import FundManager from './pages/FundManager';
import InvestorRegistry from './pages/InvestorRegistry';
import Reports from './pages/Reports';
import GlobalReports from './pages/GlobalReports';
import WithdrawalManager from './pages/WithdrawalManager';
import authService from './services/authService';

/**
 * Protected Route Component
 * Redirects to login if user is not authenticated
 */
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = authService.isAuthenticated();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

/**
 * Home Page Component
 * Landing page for unauthenticated users
 */
const HomePage = () => {
  return newFunction();

    function newFunction() {
      const isAuthenticated = authService.isAuthenticated();

      return (
        <div style={{ minHeight: '100vh', background: '#f5f7fa' }}>
          <nav
            style={{
              background: 'linear-gradient(135deg, #00005b 0%, #0a0a47 100%)',
              color: 'white',
              padding: '1rem',
              boxShadow: '0 4px 12px rgba(0, 0, 91, 0.2)',
            }}
          >
            <div
              style={{
                maxWidth: '1200px',
                margin: '0 auto',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>🏛️ OFDS</h1>
              <div style={{ display: 'flex', gap: '1rem' }}>
                {isAuthenticated ? (
                  <a href="/dashboard" style={{ color: 'white', textDecoration: 'none', fontWeight: '600' }}>
                    Dashboard
                  </a>
                ) : (
                  <>
                    <a href="/login" style={{ color: 'white', textDecoration: 'none', fontWeight: '600' }}>
                      Login
                    </a>
                    <a href="/register" style={{ color: 'white', textDecoration: 'none', fontWeight: '600' }}>
                      Register
                    </a>
                  </>
                )}
              </div>
            </div>
          </nav>

          <div
            style={{
              maxWidth: '1200px',
              margin: '0 auto',
              padding: '3rem 1rem',
              textAlign: 'center',
            }}
          >
            <h2 style={{ color: '#00005b', fontSize: '2rem', fontWeight: '700', marginBottom: '1rem' }}>
              Operations Fund Distribution System
            </h2>
            <p style={{ color: '#666', fontSize: '1.1rem', marginBottom: '2rem' }}>
              Manage and distribute funds efficiently across multiple batches and investors
            </p>
            {isAuthenticated ? (
              <a href="/dashboard" style={{ textDecoration: 'none' }}>
                <button
                  style={{
                    backgroundColor: '#00005b',
                    color: 'white',
                    border: 'none',
                    padding: '0.75rem 2rem',
                    fontSize: '1rem',
                    fontWeight: '600',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                  }}
                >
                  Go to Dashboard
                </button>
              </a>
            ) : (
              <>
                <a href="/login" style={{ textDecoration: 'none', marginRight: '1rem' }}>
                  <button
                    style={{
                      backgroundColor: '#00005b',
                      color: 'white',
                      border: 'none',
                      padding: '0.75rem 2rem',
                      fontSize: '1rem',
                      fontWeight: '600',
                      borderRadius: '0.375rem',
                      cursor: 'pointer',
                    }}
                  >
                    Sign In
                  </button>
                </a>
                <a href="/register" style={{ textDecoration: 'none' }}>
                  <button
                    style={{
                      backgroundColor: 'transparent',
                      color: '#00005b',
                      border: '2px solid #00005b',
                      padding: '0.75rem 2rem',
                      fontSize: '1rem',
                      fontWeight: '600',
                      borderRadius: '0.375rem',
                      cursor: 'pointer',
                    }}
                  >
                    Create Account
                  </button>
                </a>
              </>
            )}
          </div>
        </div>);
    }
};

function App() {
  return (
    <Router>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/batch/:batchId"
          element={
            <ProtectedRoute>
              <BatchDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/performance"
          element={
            <ProtectedRoute>
              <AdminPerformanceTrigger />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/funds"
          element={
            <ProtectedRoute>
              <FundManager />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/investors"
          element={
            <ProtectedRoute>
              <InvestorRegistry />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/distribution"
          element={
            <ProtectedRoute>
              <AdminPerformanceTrigger />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute>
              <Reports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/global-reports"
          element={
            <ProtectedRoute>
              <GlobalReports />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/withdrawals"
          element={
            <ProtectedRoute>
              <WithdrawalManager />
            </ProtectedRoute>
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
