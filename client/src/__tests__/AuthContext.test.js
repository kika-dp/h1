import React from 'react';
import { render, screen, act, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import '@testing-library/jest-dom';

// Mock axios
jest.mock('axios', () => ({
  defaults: {
    baseURL: '',
    withCredentials: false,
  },
  interceptors: {
    request: {
      use: jest.fn(() => 1),
      eject: jest.fn(),
    },
    response: {
      use: jest.fn(() => 1),
      eject: jest.fn(),
    },
  },
  post: jest.fn(),
  get: jest.fn(),
}));

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  success: jest.fn(),
  error: jest.fn(),
}));

const TestComponent = () => {
  const auth = useAuth();
  return (
    <div>
      <div data-testid="loading">{auth.isLoading.toString()}</div>
      <div data-testid="authenticated">{auth.isAuthenticated.toString()}</div>
      <div data-testid="user">{auth.user ? auth.user.email : 'null'}</div>
      <button onClick={() => auth.login({ email: 'test@example.com', password: 'password' })}>
        Login
      </button>
      <button onClick={() => auth.logout()}>Logout</button>
      <button onClick={() => auth.register({ name: 'Test', email: 'test@example.com', password: 'Password123!' })}>
        Register
      </button>
    </div>
  );
};

const MockedAuthProvider = ({ children }) => (
  <BrowserRouter>
    <AuthProvider>
      {children}
    </AuthProvider>
  </BrowserRouter>
);

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test('provides initial auth state', () => {
    render(
      <MockedAuthProvider>
        <TestComponent />
      </MockedAuthProvider>
    );

    expect(screen.getByTestId('loading')).toHaveTextContent('true');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('user')).toHaveTextContent('null');
  });

  test('throws error when useAuth is used outside AuthProvider', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    
    expect(() => {
      render(<TestComponent />);
    }).toThrow('useAuth must be used within an AuthProvider');

    consoleSpy.mockRestore();
  });

  test('handles login success', async () => {
    const axios = require('axios');
    axios.post.mockResolvedValueOnce({
      data: {
        success: true,
        user: { id: 1, email: 'test@example.com', name: 'Test User' },
        accessToken: 'mock-access-token',
      },
    });

    render(
      <MockedAuthProvider>
        <TestComponent />
      </MockedAuthProvider>
    );

    const loginButton = screen.getByText('Login');
    
    await act(async () => {
      loginButton.click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
      expect(screen.getByTestId('user')).toHaveTextContent('test@example.com');
    });
  });

  test('handles login failure', async () => {
    const axios = require('axios');
    axios.post.mockRejectedValueOnce({
      response: {
        data: {
          success: false,
          message: 'Invalid credentials',
        },
      },
    });

    render(
      <MockedAuthProvider>
        <TestComponent />
      </MockedAuthProvider>
    );

    const loginButton = screen.getByText('Login');
    
    await act(async () => {
      loginButton.click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    });
  });

  test('handles registration success', async () => {
    const axios = require('axios');
    axios.post.mockResolvedValueOnce({
      data: {
        success: true,
        user: { id: 1, email: 'test@example.com', name: 'Test User' },
      },
    });

    render(
      <MockedAuthProvider>
        <TestComponent />
      </MockedAuthProvider>
    );

    const registerButton = screen.getByText('Register');
    
    await act(async () => {
      registerButton.click();
    });

    // Registration doesn't automatically authenticate
    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    });
  });

  test('handles logout', async () => {
    const axios = require('axios');
    
    // Mock successful login first
    axios.post.mockResolvedValueOnce({
      data: {
        success: true,
        user: { id: 1, email: 'test@example.com', name: 'Test User' },
        accessToken: 'mock-access-token',
      },
    });

    render(
      <MockedAuthProvider>
        <TestComponent />
      </MockedAuthProvider>
    );

    const loginButton = screen.getByText('Login');
    const logoutButton = screen.getByText('Logout');
    
    // Login first
    await act(async () => {
      loginButton.click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    });

    // Mock logout response
    axios.post.mockResolvedValueOnce({ data: { success: true } });

    // Then logout
    await act(async () => {
      logoutButton.click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
      expect(screen.getByTestId('user')).toHaveTextContent('null');
    });
  });

  test('restores session from localStorage', async () => {
    const axios = require('axios');
    
    // Mock stored user data
    const mockUser = { id: 1, email: 'test@example.com', name: 'Test User' };
    localStorage.setItem('user', JSON.stringify(mockUser));

    // Mock refresh token response
    axios.post.mockResolvedValueOnce({
      data: {
        success: true,
        user: mockUser,
        accessToken: 'new-access-token',
      },
    });

    render(
      <MockedAuthProvider>
        <TestComponent />
      </MockedAuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
      expect(screen.getByTestId('user')).toHaveTextContent('test@example.com');
    });
  });

  test('clears session when refresh token fails', async () => {
    const axios = require('axios');
    
    // Mock stored user data
    const mockUser = { id: 1, email: 'test@example.com', name: 'Test User' };
    localStorage.setItem('user', JSON.stringify(mockUser));

    // Mock failed refresh token response
    axios.post.mockRejectedValueOnce({
      response: {
        status: 401,
        data: { message: 'Refresh token expired' },
      },
    });

    render(
      <MockedAuthProvider>
        <TestComponent />
      </MockedAuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
      expect(localStorage.getItem('user')).toBeNull();
    });
  });
});