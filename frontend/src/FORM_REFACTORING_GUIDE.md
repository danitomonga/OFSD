# Form Refactoring Guide - Full Name Implementation

## 📋 Overview

All user-related forms have been refactored to use a single **"Full Name"** field instead of separate "First Name" and "Last Name" fields, matching your backend's data model.

---

## 🔄 Changes Made

### 1. **Registration Form (Register.js)**
✅ **Before:**
```javascript
{
  firstName: "John",
  lastName: "Doe",
  email: "john@example.com",
  password: "..."
}
```

✅ **After:**
```javascript
{
  name: "John Doe",
  email: "john@example.com",
  password: "..."
}
```

### 2. **Validation Schema**
Created centralized validation schemas in `utils/validationSchemas.js`:

**Full Name Validation Rules:**
- ✅ Required field
- ✅ Minimum 3 characters
- ✅ Maximum 100 characters
- ✅ Letters, spaces, hyphens, and apostrophes only
- ✅ **Must contain at least 2 words** (enforces first and last name)

**Usage in forms:**
```javascript
import { userRegistrationSchema } from '../utils/validationSchemas';

const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: yupResolver(userRegistrationSchema),
});
```

### 3. **Reusable Components**

#### **FullNameInput Component** (`components/FullNameInput.js`)
A reusable full name input field for consistent styling across forms.

**Usage:**
```javascript
<FullNameInput
  label="Full Name"
  placeholder="e.g. David Rashid Herbling"
  register={register}
  error={errors.name}
  disabled={loading}
  fieldName="name"  // Can be 'investor_name' for investment forms
  helpText="Please enter your full name (first and last name)"
/>
```

**Props:**
| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | string | "Full Name" | Input label text |
| `placeholder` | string | "e.g. David Rashid Herbling" | Placeholder text |
| `register` | function | - | react-hook-form register function |
| `error` | object | - | Error object from react-hook-form |
| `disabled` | boolean | false | Disabled state |
| `fieldName` | string | "name" | Field name for registration; "investor_name" for investments |
| `helpText` | string | "..." | Optional help text |

---

## 📦 Shared Validation Schemas

All validation schemas are now centralized in `utils/validationSchemas.js`:

### **Available Schemas**

1. **fullNameSchema** - Single name field validation
   - Used for User registration
   - Enforces two-word minimum

2. **investorNameSchema** - Same as fullNameSchema
   - Used for Investment forms
   - Field name: `investor_name`

3. **emailSchema** - Email validation
4. **passwordSchema** - Strong password validation
5. **confirmPasswordSchema** - Password confirmation
6. **phoneSchema** - Optional phone number validation
7. **amountSchema** - Dollar amount validation
8. **internalClientCodeSchema** - Investor code validation
9. **dateSchema** - Date field validation

### **Pre-built Form Schemas**

```javascript
import { userRegistrationSchema, investmentFormSchema } from '../utils/validationSchemas';

// For user registration
const userSchema = userRegistrationSchema;
// Includes: name, email, password, confirmPassword

// For investment forms
const investmentSchema = investmentFormSchema;
// Includes: investor_name, investor_email, investor_phone, 
//           internal_client_code, amount_deposited, date_deposited
```

---

## 🔧 Implementation Examples

### **Example 1: User Registration Form**
```javascript
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { userRegistrationSchema } from '../utils/validationSchemas';
import FullNameInput from '../components/FullNameInput';

function RegisterForm() {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(userRegistrationSchema),
  });

  const onSubmit = (data) => {
    // API call with:
    // { name: "John Doe", email: "...", password: "..." }
    console.log(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <FullNameInput register={register} error={errors.name} />
      {/* Other fields */}
    </form>
  );
}
```

### **Example 2: Investment Form (Future)**
```javascript
import { investmentFormSchema, investorNameSchema } from '../utils/validationSchemas';

function AddInvestmentForm() {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: yupResolver(investmentFormSchema),
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      {/* Use investorNameSchema for investor_name field */}
      <FullNameInput 
        label="Investor Name"
        fieldName="investor_name"
        register={register} 
        error={errors.investor_name} 
      />
      {/* Other investment fields */}
    </form>
  );
}
```

---

## 🔐 Backend Alignment

### **User Model**
```python
class User(Base, db.Model):
    name = Column(String(100), nullable=False)  # Single field
    email = Column(String(100), unique=True)
    password = Column(String(1000))
    user_role = Column(String, default='user')
```

**API Request:**
```json
{
  "name": "David Rashid Herbling",
  "email": "david@example.com",
  "password": "SecurePass123!",
  "user_role": "user"
}
```

### **Investment Model**
```python
class Investment(Base, db.Model):
    investor_name = Column(String(100), nullable=False)  # Single field
    investor_email = Column(String(100))
    amount_deposited = Column(Numeric(20, 2))
```

**API Request:**
```json
{
  "investor_name": "David Rashid Herbling",
  "investor_email": "david@example.com",
  "amount_deposited": 50000.00
}
```

---

## ✅ Validation Examples

### **Valid Names**
✅ John Smith
✅ David Rashid Herbling
✅ Mary-Jane Watson
✅ Jean O'Reilly
✅ Dr. Anna Smith
✅ Maria Rodriguez García

### **Invalid Names**
❌ John (only one word)
❌ John123 (contains numbers)
❌ John@Smith (contains special characters)
❌ Jo (too short, less than 3 characters)

---

## 🚀 Migration Checklist

When implementing investment forms or other components that need name fields:

- [ ] Import validation schema:
  ```javascript
  import { investorNameSchema, investmentFormSchema } from '../utils/validationSchemas';
  ```

- [ ] Use FullNameInput component:
  ```javascript
  <FullNameInput 
    fieldName="investor_name"
    register={register} 
    error={errors.investor_name}
  />
  ```

- [ ] Ensure API payload uses correct field name:
  ```javascript
  // For User registration
  { name: "Full Name", ... }
  
  // For Investment forms
  { investor_name: "Full Name", ... }
  ```

- [ ] Test validation:
  - Single word names should fail
  - Names with special characters should fail
  - Valid full names should pass

---

## 🐛 Troubleshooting

### **Issue: Validation fails with "must contain at least two words"**
**Solution:** Ensure the input contains at least two words separated by spaces.
- ❌ "John" → Add last name: "John Doe" ✅

### **Issue: Special characters not accepted**
**Solution:** Only letters, spaces, hyphens, and apostrophes are allowed.
- ❌ "John-Mary@Smith" → Use: "John-Mary Smith" ✅

### **Issue: Form doesn't validate**
**Solution:** Check that your field name matches the schema:
- Registration: field name must be `name`
- Investment: field name must be `investor_name`

---

## 📝 API Payload Reference

### **Registration API (POST /users)**
```bash
curl -X POST http://localhost:5000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "David Rashid Herbling",
    "email": "david@ofds.com",
    "password": "SecurePass123!",
    "user_role": "user"
  }'
```

### **Investment API (Future)**
```bash
curl -X POST http://localhost:5000/api/v1/batches/1/investments \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{
    "investor_name": "David Rashid Herbling",
    "investor_email": "david@example.com",
    "investor_phone": "555-123-4567",
    "internal_client_code": "AXIOM-001",
    "amount_deposited": 50000.00,
    "date_deposited": "2026-03-10T00:00:00"
  }'
```

---

## 📚 File Structure

```
frontend/src/
├── components/
│   ├── FullNameInput.js          ← Reusable name input
│   └── AuthLayout.js
├── pages/
│   ├── Register.js               ← Updated with single name field
│   └── Login.js
├── services/
│   └── authService.js
├── utils/
│   └── validationSchemas.js      ← Centralized validation schemas
└── styles/
    └── globals.css
```

---

## 🔗 Related Files Modified

1. **src/pages/Register.js** - Uses `userRegistrationSchema` and `FullNameInput`
2. **src/components/FullNameInput.js** - Reusable component
3. **src/utils/validationSchemas.js** - Centralized schemas
4. **src/services/authService.js** - Documentation updated

---

## 🎯 Next Steps

1. **Investment Form** - Create investment form using `investmentFormSchema` and `FullNameInput` with `fieldName="investor_name"`
2. **Batch Upload** - Update any bulk upload features to use `investor_name`
3. **Profile Editor** - Update user profile editor to use single `name` field
4. **Data Display** - Update any components displaying user/investor names

---

**Last Updated:** March 16, 2026
