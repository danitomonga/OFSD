import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import { Form, Button, Alert, Spinner } from 'react-bootstrap';
import AuthLayout from '../components/AuthLayout';
import authService from '../services/authService';
import '../styles/globals.css';

/**
 * Login Page Component
 * Features:
 * - Email & Password validation using yup and react-hook-form
 * - Real API integration with error handling
 * - Secure token storage
 * - Navigation to registration and forgot password pages
 */

// Validation Schema
const loginSchema = yup.object().shape({
  email: yup
    .string()
    .email('Invalid email address')
    .required('Email is required')
    .matches(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      'Please enter a valid email address'
    ),
  password: yup
    .string()
    .required('Password is required')
    .min(6, 'Password must be at least 6 characters'),
});

const Login = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(loginSchema),
    mode: 'onBlur',
  });

  /**
   * Handle form submission
   * Calls login API and navigates on success
   */
  const onSubmit = async (data) => {
    setServerError('');
    setLoading(true);

    try {
      const result = await authService.login(data);

      if (result.success) {
        // Optional: Remember email if checkbox is selected
        if (rememberMe) {
          localStorage.setItem('rememberedEmail', data.email);
        } else {
          localStorage.removeItem('rememberedEmail');
        }

        // Navigate to dashboard or home page
        navigate('/dashboard');
      } else {
        setServerError(
          result.error || 'Login failed. Please check your credentials.'
        );
      }
    } catch (error) {
      setServerError('An unexpected error occurred. Please try again.');
      console.error('Login error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      subtitle="Sign in to your OFDS account"
      showLogo={true}
    >
      {/* Server-side Error Alert */}
      {serverError && (
        <Alert variant="danger" onClose={() => setServerError('')} dismissible>
          <Alert.Heading>Login Failed</Alert.Heading>
          <p>{serverError}</p>
        </Alert>
      )}

      {/* Login Form */}
      <Form onSubmit={handleSubmit(onSubmit)} noValidate>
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
            placeholder="Enter your password"
            {...register('password')}
            isInvalid={!!errors.password}
            disabled={loading}
            autoComplete="current-password"
            style={{
              borderRadius: '0.375rem',
              padding: '0.75rem',
              fontSize: '0.95rem',
            }}
          />
          <Form.Control.Feedback type="invalid">
            {errors.password?.message}
          </Form.Control.Feedback>
        </Form.Group>

        {/* Remember Me & Forgot Password */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1.5rem',
            marginTop: '0.75rem',
          }}
        >
          <Form.Check
            type="checkbox"
            label="Remember me"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            disabled={loading}
            style={{ margin: 0 }}
          />
          <Link
            to="/forgot-password"
            style={{
              color: '#00005b',
              fontSize: '0.9rem',
              fontWeight: '500',
              textDecoration: 'none',
            }}
          >
            Forgot Password?
          </Link>
        </div>

        {/* Submit Button */}
        <Button
          variant="primary"
          type="submit"
          className="w-100"
          disabled={loading}
          style={{
            backgroundColor: '#00005b',
            borderColor: '#00005b',
            color: 'white',
            fontWeight: '600',
            padding: '0.875rem',
            fontSize: '1rem',
            borderRadius: '0.375rem',
            transition: 'all 0.3s ease',
          }}
          onMouseEnter={(e) => {
            e.target.style.backgroundColor = '#0a0a47';
            e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 91, 0.3)';
            e.target.style.transform = 'translateY(-2px)';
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
              Signing in...
            </>
          ) : (
            'Sign In'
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

      {/* Registration Link */}
      <div
        style={{
          textAlign: 'center',
          fontSize: '0.95rem',
          color: '#666',
        }}
      >
        Don't have an account?{' '}
        <Link
          to="/register"
          style={{
            color: '#00005b',
            fontWeight: '700',
            textDecoration: 'none',
          }}
        >
          Create one now
        </Link>
      </div>

      {/* Support Help Text */}
      <div
        style={{
          marginTop: '1.5rem',
          paddingTop: '1.5rem',
          borderTop: '1px solid #e0e0e0',
          textAlign: 'center',
          fontSize: '0.875rem',
          color: '#999',
        }}
      >
        Having trouble signing in?
        <br />
        <Link
          to="/support"
          style={{
            color: '#00005b',
            fontWeight: '500',
            textDecoration: 'none',
          }}
        >
          Contact Support
        </Link>
      </div>
    </AuthLayout>
  );
};

export default Login;
