import React from 'react';

const PasswordStrengthMeter = ({ password }) => {
  const calculateStrength = (password) => {
    if (!password) return { score: 0, label: '', color: '' };

    let score = 0;
    const checks = {
      length: password.length >= 8,
      lowercase: /[a-z]/.test(password),
      uppercase: /[A-Z]/.test(password),
      number: /\d/.test(password),
      special: /[@$!%*?&]/.test(password),
    };

    // Calculate score based on criteria
    Object.values(checks).forEach(check => {
      if (check) score++;
    });

    // Determine strength level
    if (score < 2) {
      return { score: 1, label: 'Weak', color: 'strength-weak' };
    } else if (score < 4) {
      return { score: 2, label: 'Fair', color: 'strength-fair' };
    } else if (score < 5) {
      return { score: 3, label: 'Good', color: 'strength-good' };
    } else {
      return { score: 4, label: 'Strong', color: 'strength-strong' };
    }
  };

  const strength = calculateStrength(password);

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm text-gray-600">Password strength:</span>
        <span className={`text-sm font-medium ${
          strength.score === 1 ? 'text-red-600' :
          strength.score === 2 ? 'text-yellow-600' :
          strength.score === 3 ? 'text-blue-600' :
          'text-green-600'
        }`}>
          {strength.label}
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div className={`password-strength-bar ${strength.color}`}></div>
      </div>
      <div className="mt-2 text-xs text-gray-500">
        <p>Password must contain:</p>
        <ul className="list-disc list-inside mt-1 space-y-1">
          <li className={password.length >= 8 ? 'text-green-600' : 'text-gray-500'}>
            At least 8 characters
          </li>
          <li className={/[A-Z]/.test(password) ? 'text-green-600' : 'text-gray-500'}>
            One uppercase letter
          </li>
          <li className={/[a-z]/.test(password) ? 'text-green-600' : 'text-gray-500'}>
            One lowercase letter
          </li>
          <li className={/\d/.test(password) ? 'text-green-600' : 'text-gray-500'}>
            One number
          </li>
          <li className={/[@$!%*?&]/.test(password) ? 'text-green-600' : 'text-gray-500'}>
            One special character (@$!%*?&)
          </li>
        </ul>
      </div>
    </div>
  );
};

export default PasswordStrengthMeter;