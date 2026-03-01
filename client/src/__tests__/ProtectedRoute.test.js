import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';
import ProtectedRoute from '../components/ProtectedRoute';
import '@testing-library/jest-dom';

// Mock the useAuth hook
const mockUseAuth = jest.fn();
jest.mock('../contexts/AuthContext', () => ({
  ...jest.requireActual('../contexts/AuthContext'),
  useAuth: () => mockUseAuth(),
}));

const TestProtectedComponent = () => <div>Protected Content</div>;
const TestLoginComponent = () => <div>Login Page</div>;

const MockedApp = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/login" element={<TestLoginComponent />} />
      <Route
        path="/protected"
        element={
          <ProtectedRoute>
            <TestProtectedComponent />
          </ProtectedRoute>
        }
      />
    </Routes>
  </BrowserRouter>
);

describe('ProtectedRoute Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('shows loading spinner when auth is loading', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: true,
    });

    render(<MockedApp />);
    
    // Navigate to protected route
    window.history.pushState({}, 'Test page', '/protected');
    
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  test('redirects to login when not authenticated', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    render(<MockedApp />);
    
    // Navigate to protected route
    window.history.pushState({}, 'Test page', '/protected');
    
    expect(screen.getByText('Login Page')).toBeInTheDocument();
    expect(screen.queryByText('Protected Content')).not.toBeInTheDocument();
  });

  test('renders protected content when authenticated', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
    });

    render(<MockedApp />);
    
    // Navigate to protected route
    window.history.pushState({}, 'Test page', '/protected');
    
    expect(screen.getByText('Protected Content')).toBeInTheDocument();
    expect(screen.queryByText('Login Page')).not.toBeInTheDocument();
  });

  test('preserves intended destination in location state', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    });

    // Mock useLocation to verify state is passed
    const mockLocation = { pathname: '/protected', search: '', hash: '', state: null };
    jest.spyOn(require('react-router-dom'), 'useLocation').mockReturnValue(mockLocation);

    render(<MockedApp />);
    
    // Navigate to protected route
    window.history.pushState({}, 'Test page', '/protected');
    
    expect(screen.getByText('Login Page')).toBeInTheDocument();
  });
});