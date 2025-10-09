import React, { Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { ThemeProvider } from './components/ui/theme-toggle';
import { ToastProvider } from './components/ui/toast';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { setupDatabaseInitializer } from './utils/initializeFirestore';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from './components/ui/tooltip';
import { Toaster } from './components/ui/toast';
import { Sonner } from './components/ui/sonner';
import HoverReceiver from "@/visual-edits/VisualEditsMessenger";

// Lazy load components for better performance
const PremiumLoginForm = React.lazy(() => import('./components/auth/PremiumLoginForm').then(module => ({ default: module.PremiumLoginForm })));
const RegisterForm = React.lazy(() => import('./components/auth/RegisterForm'));
const PremiumEmployeeDashboard = React.lazy(() => import('./components/dashboard/PremiumEmployeeDashboard').then(module => ({ default: module.PremiumEmployeeDashboard })));
const PremiumAdminDashboard = React.lazy(() => import('./components/dashboard/PremiumAdminDashboard').then(module => ({ default: module.PremiumAdminDashboard })));

// Loading component
const LoadingSpinner = () => (
  <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
    <div className="flex items-center space-x-4">
      <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-gray-600 dark:text-gray-400 font-medium">Loading...</p>
    </div>
  </div>
);

function App() {
  // Set up database utilities on app load
  useEffect(() => {
    setupDatabaseInitializer();
    
    // Note: Database status checking now requires authentication
    // Users can manually run window.checkDatabase() after logging in
    console.log('🔧 Database utilities loaded!');
    console.log('   To check database status: window.checkDatabase()');
    console.log('   To initialize database: window.initializeDatabase()');
    console.log('   Note: You must be logged in to use these utilities');
  }, []);

  return (
    <ThemeProvider defaultTheme="system">
      <ToastProvider>
        <AuthProvider>
          <DataProvider>
            <Router>
          <Suspense fallback={<LoadingSpinner />}>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<PremiumLoginForm />} />
              <Route path="/register" element={<RegisterForm />} />
              
              {/* Protected Routes */}
              <Route path="/dashboard" element={
                <ProtectedRoute>
                  <PremiumEmployeeDashboard />
                </ProtectedRoute>
              } />
              
              <Route path="/admin/*" element={
                <ProtectedRoute requireAdmin>
                  <PremiumAdminDashboard />
                </ProtectedRoute>
              } />
              
              {/* Default Redirect */}
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
            </Router>
          </DataProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;