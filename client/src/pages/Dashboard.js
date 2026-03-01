import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { User, Mail, Calendar, Shield, LogOut } from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-primary-100">
      {/* Header */}
      <header className="glass-effect border-b border-white/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="h-10 w-10 bg-gradient-to-r from-primary-600 to-primary-700 rounded-full flex items-center justify-center">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <h1 className="ml-3 text-2xl font-bold text-gray-900">Dashboard</h1>
            </div>
            <button
              onClick={handleLogout}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg text-white bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-200"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="glass-effect rounded-2xl shadow-xl p-8 mb-8">
          <div className="text-center">
            <div className="mx-auto h-20 w-20 bg-gradient-to-r from-primary-600 to-primary-700 rounded-full flex items-center justify-center mb-4">
              <User className="h-10 w-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              Welcome back, {user?.name}!
            </h2>
            <p className="text-gray-600">
              You have successfully logged into your account. This is a protected page that requires authentication.
            </p>
          </div>
        </div>

        {/* User Information Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* Profile Card */}
          <div className="glass-effect rounded-xl shadow-lg p-6">
            <div className="flex items-center mb-4">
              <div className="h-12 w-12 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                <User className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Profile</h3>
                <p className="text-gray-600">Your account information</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Name:</span> {user?.name}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">ID:</span> {user?.id}
              </p>
            </div>
          </div>

          {/* Email Card */}
          <div className="glass-effect rounded-xl shadow-lg p-6">
            <div className="flex items-center mb-4">
              <div className="h-12 w-12 bg-gradient-to-r from-green-500 to-green-600 rounded-lg flex items-center justify-center">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Email</h3>
                <p className="text-gray-600">Contact information</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Address:</span> {user?.email}
              </p>
              <div className="flex items-center">
                <span className="text-sm font-medium text-gray-600 mr-2">Status:</span>
                {user?.isVerified ? (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    <Shield className="h-3 w-3 mr-1" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    Pending
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Account Card */}
          <div className="glass-effect rounded-xl shadow-lg p-6">
            <div className="flex items-center mb-4">
              <div className="h-12 w-12 bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Calendar className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <h3 className="text-lg font-semibold text-gray-900">Account</h3>
                <p className="text-gray-600">Membership details</p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-gray-600">
                <span className="font-medium">Created:</span>{' '}
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
              </p>
              <p className="text-sm text-gray-600">
                <span className="font-medium">Type:</span> Standard User
              </p>
            </div>
          </div>
        </div>

        {/* Features Section */}
        <div className="glass-effect rounded-2xl shadow-xl p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">
            Authentication Features Demonstrated
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900">✅ Completed Features:</h4>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-green-500 mr-2" />
                  User Registration with Email Verification
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-green-500 mr-2" />
                  Secure Login with JWT Tokens
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-green-500 mr-2" />
                  Password Strength Validation
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-green-500 mr-2" />
                  Forgot Password Flow
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-green-500 mr-2" />
                  Protected Routes
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-green-500 mr-2" />
                  Auto Token Refresh
                </li>
              </ul>
            </div>
            <div className="space-y-4">
              <h4 className="text-lg font-semibold text-gray-900">🔒 Security Features:</h4>
              <ul className="space-y-2 text-gray-600">
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-blue-500 mr-2" />
                  Rate Limiting on Login Attempts
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-blue-500 mr-2" />
                  Password Hashing with bcrypt
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-blue-500 mr-2" />
                  HttpOnly Cookies for Refresh Tokens
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-blue-500 mr-2" />
                  Input Validation & Sanitization
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-blue-500 mr-2" />
                  CORS Protection
                </li>
                <li className="flex items-center">
                  <Shield className="h-4 w-4 text-blue-500 mr-2" />
                  Comprehensive Error Handling
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;