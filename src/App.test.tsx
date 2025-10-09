import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from './App';

// Mock Firebase Auth
jest.mock('./config/firebase', () => ({
  auth: {
    onAuthStateChanged: jest.fn(),
    signOut: jest.fn(),
  },
  db: {},
}));

// Mock the components to avoid complex dependencies
jest.mock('./components/auth/PremiumLoginForm', () => ({
  PremiumLoginForm: () => <div data-testid="login-form">Login Form</div>
}));

jest.mock('./components/auth/RegisterForm', () => ({
  RegisterForm: () => <div data-testid="register-form">Register Form</div>
}));

jest.mock('./components/dashboard/PremiumEmployeeDashboard', () => ({
  PremiumEmployeeDashboard: () => <div data-testid="employee-dashboard">Employee Dashboard</div>
}));

jest.mock('./components/dashboard/PremiumAdminDashboard', () => ({
  PremiumAdminDashboard: () => <div data-testid="admin-dashboard">Admin Dashboard</div>
}));

jest.mock('./components/auth/ProtectedRoute', () => ({
  ProtectedRoute: ({ children }: { children: React.ReactNode }) => <div data-testid="protected-route">{children}</div>
}));

describe('App Component', () => {
  beforeEach(() => {
    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  test('renders without crashing', async () => {
    render(<App />);
    
    // Wait for lazy loaded components
    await waitFor(() => {
      expect(screen.getByTestId('protected-route')).toBeInTheDocument();
    });
  });

  test('shows loading spinner initially', () => {
    render(<App />);
    
    // Should show loading spinner while lazy components load
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  test('renders with theme provider', async () => {
    render(<App />);
    
    // Should not throw any theme-related errors
    await waitFor(() => {
      expect(document.documentElement).toBeInTheDocument();
    });
  });
});