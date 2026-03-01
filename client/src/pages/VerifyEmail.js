import React, { useEffect, useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { CheckCircle, XCircle, Mail } from 'lucide-react';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const [verificationStatus, setVerificationStatus] = useState('loading');
  const { verifyEmail } = useAuth();
  const navigate = useNavigate();

  const token = searchParams.get('token');

  useEffect(() => {
    const handleVerification = async () => {
      if (!token) {
        setVerificationStatus('error');
        return;
      }

      try {
        const result = await verifyEmail(token);
        if (result.success) {
          setVerificationStatus('success');
          setTimeout(() => {
            navigate('/login', { replace: true });
          }, 3000);
        } else {
          setVerificationStatus('error');
        }
      } catch (error) {
        setVerificationStatus('error');
      }
    };

    handleVerification();
  }, [token, verifyEmail, navigate]);

  const renderContent = () => {
    switch (verificationStatus) {
      case 'loading':
        return (
          <div className="text-center">
            <div className="mx-auto h-16 w-16 bg-gradient-to-r from-primary-600 to-primary-700 rounded-full flex items-center justify-center mb-4">
              <Mail className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Verifying your email</h2>
            <p className="text-gray-600 mb-6">Please wait while we verify your email address...</p>
            <LoadingSpinner size="lg" className="mx-auto" />
          </div>
        );

      case 'success':
        return (
          <div className="text-center">
            <div className="mx-auto h-16 w-16 bg-gradient-to-r from-green-600 to-green-700 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Email verified successfully!</h2>
            <p className="text-gray-600 mb-6">
              Your email address has been verified. You can now login to your account.
            </p>
            <div className="glass-effect rounded-2xl shadow-xl p-6">
              <p className="text-gray-600 mb-4">
                Redirecting you to the login page in a few seconds...
              </p>
              <LoadingSpinner size="md" className="mx-auto" />
            </div>
          </div>
        );

      case 'error':
        return (
          <div className="text-center">
            <div className="mx-auto h-16 w-16 bg-gradient-to-r from-red-600 to-red-700 rounded-full flex items-center justify-center mb-4">
              <XCircle className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Verification failed</h2>
            <p className="text-gray-600 mb-6">
              The verification link is invalid or has expired. Please try registering again or contact support.
            </p>
            <div className="glass-effect rounded-2xl shadow-xl p-6">
              <div className="space-y-4">
                <p className="text-gray-600">
                  Verification links expire after 24 hours for security reasons.
                </p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link
                    to="/register"
                    className="btn-primary"
                  >
                    Register Again
                  </Link>
                  <Link
                    to="/login"
                    className="btn-secondary"
                  >
                    Back to Login
                  </Link>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 via-white to-primary-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {renderContent()}
      </div>
    </div>
  );
};

export default VerifyEmail;