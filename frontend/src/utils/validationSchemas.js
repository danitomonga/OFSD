import * as yup from 'yup';

/**
 * Shared Validation Schemas
 * Used across forms for consistent validation rules
 */

/**
 * Full Name Schema
 * - Single field combining first and last name
 * - Requires at least two words
 * - Matches backend 'name' field
 */
export const fullNameSchema = yup.string()
  .required('Full name is required')
  .min(3, 'Full name must be at least 3 characters')
  .max(100, 'Full name must not exceed 100 characters')
  .matches(
    /^[a-zA-Z\s'-]+$/,
    'Full name can only contain letters, spaces, hyphens, and apostrophes'
  )
  .test(
    'has-two-words',
    'Full name must contain at least two words (first and last name)',
    (value) => {
      if (!value) return false;
      const words = value.trim().split(/\s+/);
      return words.length >= 2;
    }
  );

/**
 * Investor Name Schema
 * - Same validation as fullNameSchema
 * - Used for Investment forms (investor_name field)
 */
export const investorNameSchema = fullNameSchema;

/**
 * Email Schema
 * - Standard email validation
 */
export const emailSchema = yup.string()
  .email('Invalid email address')
  .required('Email is required')
  .matches(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    'Please enter a valid email address'
  );

/**
 * Password Schema
 * - Minimum 8 characters
 * - Uppercase, lowercase, number, special character
 */
export const passwordSchema = yup.string()
  .required('Password is required')
  .min(8, 'Password must be at least 8 characters')
  .matches(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
    'Password must contain uppercase, lowercase, number, and special character'
  );

/**
 * Confirm Password Schema
 * - Must match password field
 */
export const confirmPasswordSchema = (passwordFieldName = 'password') =>
  yup.string()
    .required('Please confirm your password')
    .oneOf([yup.ref(passwordFieldName)], 'Passwords must match');

/**
 * Phone Number Schema (optional, for future use)
 * - Optional field
 * - Standard phone format
 */
export const phoneSchema = yup.string()
  .optional()
  .matches(
    /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/,
    'Please enter a valid phone number'
  );

/**
 * Amount Schema (for investments)
 * - Positive numbers
 * - Up to 2 decimal places
 */
export const amountSchema = yup.number()
  .required('Amount is required')
  .typeError('Amount must be a number')
  .positive('Amount must be greater than 0')
  .test('decimals', 'Amount can have up to 2 decimal places', (value) => {
    if (value === null || value === undefined) return false;
    const decimalPlaces = (value.toString().split('.')[1] || '').length;
    return decimalPlaces <= 2;
  });

/**
 * Internal Client Code Schema
 * - For mapping investors
 */
export const internalClientCodeSchema = yup.string()
  .required('Internal client code is required')
  .min(3, 'Code must be at least 3 characters')
  .max(50, 'Code must not exceed 50 characters')
  .matches(
    /^[A-Z0-9-]+$/,
    'Code can only contain uppercase letters, numbers, and hyphens'
  );

/**
 * Date Schema
 * - For date fields
 */
export const dateSchema = yup.date()
  .required('Date is required')
  .typeError('Please enter a valid date');

/**
 * Pre-built schema for User Registration
 */
export const userRegistrationSchema = yup.object().shape({
  name: fullNameSchema,
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: confirmPasswordSchema('password'),
});

/**
 * Pre-built schema for Investment Form
 */
export const investmentFormSchema = yup.object().shape({
  investor_name: investorNameSchema,
  investor_email: emailSchema,
  investor_phone: phoneSchema,
  internal_client_code: internalClientCodeSchema,
  amount_deposited: amountSchema,
  date_deposited: dateSchema,
});

export default {
  fullNameSchema,
  investorNameSchema,
  emailSchema,
  passwordSchema,
  confirmPasswordSchema,
  phoneSchema,
  amountSchema,
  internalClientCodeSchema,
  dateSchema,
  userRegistrationSchema,
  investmentFormSchema,
};
