import React from 'react';
import { Form } from 'react-bootstrap';

/**
 * FullNameInput Component
 * Reusable full name input field with validation feedback
 * 
 * Props:
 * - label: (string) Form label text
 * - placeholder: (string) Input placeholder
 * - register: (function) react-hook-form register function
 * - error: (object) Error object from react-hook-form
 * - disabled: (boolean) Disabled state
 * - helpText: (string) Optional help text below input
 * - fieldName: (string) The field name to register (default: 'name')
 * 
 * Usage:
 * <FullNameInput
 *   label="Full Name"
 *   placeholder="e.g. David Rashid Herbling"
 *   register={register}
 *   error={errors.name}
 *   disabled={loading}
 *   helpText="Please enter your full name (first and last name)"
 * />
 * 
 * For Investment forms, use fieldName="investor_name"
 */
const FullNameInput = ({
  label = 'Full Name',
  placeholder = 'e.g. David Rashid Herbling',
  register,
  error,
  disabled = false,
  helpText = 'Please enter your full name (first and last name)',
  fieldName = 'name',
}) => {
  return (
    <Form.Group className="mb-3">
      <Form.Label style={{ color: '#00005b', fontWeight: '600' }}>
        {label}
      </Form.Label>
      <Form.Control
        type="text"
        placeholder={placeholder}
        {...register(fieldName)}
        isInvalid={!!error}
        disabled={disabled}
        style={{
          borderRadius: '0.375rem',
          padding: '0.75rem',
          fontSize: '0.95rem',
        }}
      />
      <Form.Control.Feedback type="invalid">
        {error?.message}
      </Form.Control.Feedback>
      {helpText && (
        <Form.Text muted style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
          {helpText}
        </Form.Text>
      )}
    </Form.Group>
  );
};

export default FullNameInput;
