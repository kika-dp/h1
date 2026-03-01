import React from 'react';
import { render, screen } from '@testing-library/react';
import PasswordStrengthMeter from '../components/PasswordStrengthMeter';
import '@testing-library/jest-dom';

describe('PasswordStrengthMeter Component', () => {
  test('renders nothing when password is empty', () => {
    const { container } = render(<PasswordStrengthMeter password="" />);
    expect(container.firstChild).toBeNull();
  });

  test('shows weak strength for short password', () => {
    render(<PasswordStrengthMeter password="weak" />);
    
    expect(screen.getByText('Password strength:')).toBeInTheDocument();
    expect(screen.getByText('Weak')).toBeInTheDocument();
    expect(screen.getByText('Password must contain:')).toBeInTheDocument();
  });

  test('shows fair strength for medium password', () => {
    render(<PasswordStrengthMeter password="Password1" />);
    
    expect(screen.getByText('Fair')).toBeInTheDocument();
  });

  test('shows good strength for strong password without special char', () => {
    render(<PasswordStrengthMeter password="Password123" />);
    
    expect(screen.getByText('Good')).toBeInTheDocument();
  });

  test('shows strong strength for complete password', () => {
    render(<PasswordStrengthMeter password="Password123!" />);
    
    expect(screen.getByText('Strong')).toBeInTheDocument();
  });

  test('displays all password requirements', () => {
    render(<PasswordStrengthMeter password="test" />);
    
    expect(screen.getByText('At least 8 characters')).toBeInTheDocument();
    expect(screen.getByText('One uppercase letter')).toBeInTheDocument();
    expect(screen.getByText('One lowercase letter')).toBeInTheDocument();
    expect(screen.getByText('One number')).toBeInTheDocument();
    expect(screen.getByText('One special character (@$!%*?&)')).toBeInTheDocument();
  });

  test('highlights met requirements in green', () => {
    render(<PasswordStrengthMeter password="Password123!" />);
    
    const requirements = screen.getAllByText(/One|At least/);
    requirements.forEach(requirement => {
      expect(requirement).toHaveClass('text-green-600');
    });
  });

  test('shows unmet requirements in gray', () => {
    render(<PasswordStrengthMeter password="weak" />);
    
    const lengthReq = screen.getByText('At least 8 characters');
    const uppercaseReq = screen.getByText('One uppercase letter');
    const numberReq = screen.getByText('One number');
    const specialReq = screen.getByText('One special character (@$!%*?&)');
    
    expect(lengthReq).toHaveClass('text-gray-500');
    expect(uppercaseReq).toHaveClass('text-gray-500');
    expect(numberReq).toHaveClass('text-gray-500');
    expect(specialReq).toHaveClass('text-gray-500');
  });

  test('applies correct CSS classes for strength levels', () => {
    const { rerender } = render(<PasswordStrengthMeter password="weak" />);
    expect(document.querySelector('.strength-weak')).toBeInTheDocument();

    rerender(<PasswordStrengthMeter password="Password1" />);
    expect(document.querySelector('.strength-fair')).toBeInTheDocument();

    rerender(<PasswordStrengthMeter password="Password123" />);
    expect(document.querySelector('.strength-good')).toBeInTheDocument();

    rerender(<PasswordStrengthMeter password="Password123!" />);
    expect(document.querySelector('.strength-strong')).toBeInTheDocument();
  });
});