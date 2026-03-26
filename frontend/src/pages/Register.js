import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import AuthLayout from '../components/AuthLayout';
import FullNameInput from '../components/FullNameInput';
import authService from '../services/authService';
import { userRegistrationSchema } from '../utils/validationSchemas';
import '../styles/globals.css';

/**
 * Registration Page Component
 * Features:
 * - Single Full Name field (matches backend 'name' field)
 * - Email, Password validation using yup and react-hook-form
 * - Real API integration with error handling
 * - Password confirmation validation
 * - Automatic login after successful registration
 */

const Register = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm({
    resolver: yupResolver(userRegistrationSchema),
    mode: 'onBlur',
  });

  const password = watch('password');

  /**
   * Handle form submission
   * Calls registration API and logs in user automatically
   */
  const onSubmit = async (data) => {
    if (!agreedToTerms) {
      setServerError('You must agree to the Terms and Conditions to continue.');
      return;
    }

    setServerError('');
    setLoading(true);

    try {
      // Prepare registration data matching backend User model
      // Backend expects 'name' field (single field for full name)
      const registrationData = {
        name: data.name,
        email: data.email,
        password: data.password,
        user_role: 'user', // Default role for new registrations
      };

      const result = await authService.register(registrationData);

      if (result.success) {
        // Auto-login the user after successful registration
        const loginResult = await authService.login({
          email: data.email,
          password: data.password,
        });

        if (loginResult.success) {
          navigate('/dashboard');
        } else {
          // Registration successful, but login failed - redirect to login page
          navigate('/login', {
            state: {
              message: 'Registration successful! Please log in with your credentials.',
              email: data.email,
            },
          });
        }
      } else {
        // Check for specific error messages from backend
        if (result.status === 409) {
          setServerError('This email is already registered. Please use a different email.');
        } else if (result.status === 400) {
          setServerError('Invalid input. Please check your information and try again.');
        } else {
          setServerError(
            result.error || 'Registration failed. Please try again.'
          );
        }
      }
    } catch (error) {
      setServerError('An unexpected error occurred. Please try again.');
      console.error('Registration error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Password strength indicator
  const getPasswordStrength = () => {
    if (!password) return null;
    const strength =
      (password.length >= 8 ? 1 : 0) +
      (/[A-Z]/.test(password) ? 1 : 0) +
      (/[0-9]/.test(password) ? 1 : 0) +
      (/[@$!%*?&]/.test(password) ? 1 : 0);
    
    if (strength < 2) return { text: 'Weak', color: '#dc3545' };
    if (strength < 3) return { text: 'Fair', color: '#ffc107' };
    if (strength < 4) return { text: 'Good', color: '#17a2b8' };
    return { text: 'Strong', color: '#28a745' };
  };

  const strengthIndicator = getPasswordStrength();

  return (
    <AuthLayout
      title="Create Account"
      subtitle="Join OFDS to manage your funds efficiently"
      showLogo={true}
    >
      {/* Server-side Error Alert */}
      {serverError && (
        <Alert variant="danger" onClose={() => setServerError('')} dismissible>
          <Alert.Heading>Registration Error</Alert.Heading>
          <p>{serverError}</p>
        </Alert>
      )}

      {/* Registration Form */}
      <Form onSubmit={handleSubmit(onSubmit)} noValidate>
        {/* Full Name Field - Using reusable component */}
        <FullNameInput
          label="Full Name"
          placeholder="e.g. David Rashid Herbling"
          register={register}
          error={errors.name}
          disabled={loading}
          fieldName="name"
          helpText="Please enter your full name (first and last name)"
        />

        {/* Email Field */}
        <Form.Group className="mb-3">
          <Form.Label style={{ color: '#00005b', fontWeight: '600' }}>
            Email Address
          </Form.Label>
          <Form.Control
            type="email"
            placeholder="Enter your email"
            {...register('email')}
            isInvalid={!!errors.email}
            disabled={loading}
            autoComplete="email"
            style={{
              borderRadius: '0.375rem',
              padding: '0.75rem',
              fontSize: '0.95rem',
            }}
          />
          <Form.Control.Feedback type="invalid">
            {errors.email?.message}
          </Form.Control.Feedback>
        </Form.Group>

        {/* Password Field */}
        <Form.Group className="mb-2">
          <Form.Label style={{ color: '#00005b', fontWeight: '600' }}>
            Password
          </Form.Label>
          <Form.Control
            type="password"
            placeholder="Create a strong password"
            {...register('password')}
            isInvalid={!!errors.password}
            disabled={loading}
            autoComplete="new-password"
            style={{
              borderRadius: '0.375rem',
              padding: '0.75rem',
              fontSize: '0.95rem',
            }}
          />
          <Form.Control.Feedback type="invalid">
            {errors.password?.message}
          </Form.Control.Feedback>

          {/* Password Strength Indicator */}
          {password && (
            <div
              style={{
                marginTop: '0.5rem',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <span>Password strength: </span>
              <span
                style={{
                  color: strengthIndicator?.color,
                  fontWeight: '600',
                }}
              >
                {strengthIndicator?.text}
              </span>
            </div>
          )}

          {/* Password Requirements */}
          <div
            style={{
              marginTop: '0.75rem',
              fontSize: '0.8rem',
              color: '#666',
            }}
          >
            <p style={{ margin: '0.25rem 0' }}>
              <strong>Password requirements:</strong>
            </p>
            <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>
              <li>Minimum 8 characters</li>
              <li>At least one uppercase letter (A-Z)</li>
              <li>At least one lowercase letter (a-z)</li>
              <li>At least one number (0-9)</li>
              <li>At least one special character (@, $, !, %, *, ?, &)</li>
            </ul>
          </div>
        </Form.Group>

        {/* Confirm Password Field */}
        <Form.Group className="mb-3">
          <Form.Label style={{ color: '#00005b', fontWeight: '600' }}>
            Confirm Password
          </Form.Label>
          <Form.Control
            type="password"
            placeholder="Confirm your password"
            {...register('confirmPassword')}
            isInvalid={!!errors.confirmPassword}
            disabled={loading}
            autoComplete="new-password"
            style={{
              borderRadius: '0.375rem',
              padding: '0.75rem',
              fontSize: '0.95rem',
            }}
          />
          <Form.Control.Feedback type="invalid">
            {errors.confirmPassword?.message}
          </Form.Control.Feedback>
        </Form.Group>

        {/* Terms and Conditions */}
        <Form.Group className="mb-3">
          <Form.Check
            type="checkbox"
            label={
              <>
                I agree to the{' '}
                <Link
                  to="/terms"
                  style={{ color: '#00005b', textDecoration: 'none' }}
                >
                  Terms and Conditions
                </Link>{' '}
                and{' '}
                <Link
                  to="/privacy"
                  style={{ color: '#00005b', textDecoration: 'none' }}
                >
                  Privacy Policy
                </Link>
              </>
            }
            checked={agreedToTerms}
            onChange={(e) => setAgreedToTerms(e.target.checked)}
            disabled={loading}
            style={{ fontSize: '0.9rem' }}
            required
          />
        </Form.Group>

        {/* Submit Button */}
        <Button
          variant="primary"
          type="submit"
          className="w-100"
          disabled={loading || !agreedToTerms}
          style={{
            backgroundColor: '#00005b',
            borderColor: '#00005b',
            color: 'white',
            fontWeight: '600',
            padding: '0.875rem',
            fontSize: '1rem',
            borderRadius: '0.375rem',
            transition: 'all 0.3s ease',
            opacity: !agreedToTerms ? 0.7 : 1,
            cursor: !agreedToTerms ? 'not-allowed' : 'pointer',
          }}
          onMouseEnter={(e) => {
            if (!loading && agreedToTerms) {
              e.target.style.backgroundColor = '#0a0a47';
              e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 91, 0.3)';
              e.target.style.transform = 'translateY(-2px)';
            }
          }}
          onMouseLeave={(e) => {
            e.target.style.backgroundColor = '#00005b';
            e.target.style.boxShadow = 'none';
            e.target.style.transform = 'translateY(0)';
          }}
        >
          {loading ? (
            <>
              <Spinner
                as="span"
                animation="border"
                size="sm"
                role="status"
                aria-hidden="true"
                className="me-2"
              />
              Creating Account...
            </>
          ) : (
            'Create Account'
          )}
        </Button>
      </Form>

      {/* Divider */}
      <div
        style={{
          height: '1px',
          backgroundColor: '#e0e0e0',
          margin: '1.5rem 0',
        }}
      />

      {/* Login Link */}
      <div
        style={{
          textAlign: 'center',
          fontSize: '0.95rem',
          color: '#666',
        }}
      >
        Already have an account?{' '}
        <Link
          to="/login"
          style={{
            color: '#00005b',
            fontWeight: '700',
            textDecoration: 'none',
          }}
        >
          Sign in here
        </Link>
      </div>
    </AuthLayout>
  );
};

export default Register;
