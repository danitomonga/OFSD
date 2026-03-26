# OFDS Authentication System Documentation

## 📋 Overview

A complete authentication system for the OFDS (Operations Fund Distribution System) built with React, React-Bootstrap, React-Hook-Form, and Yup validation.

### Features
- ✅ Enterprise-grade UI with #00005b theme color
- ✅ Login & Registration pages with real API integration
- ✅ Client-side validation using react-hook-form & yup
- ✅ JWT token-based authentication
- ✅ Secure token storage in localStorage
- ✅ Password strength indicator
- ✅ Protected routes
- ✅ Responsive design (mobile-first)
- ✅ Axios interceptors for automatic token injection
- ✅ Automatic logout on token expiration

---

## 📁 Project Structure

```
frontend/src/
├── styles/
│   └── globals.css           # Theme colors and global styles (#00005b)
├── components/
│   └── AuthLayout.js         # Reusable auth form container
├── services/
│   └── authService.js        # API calls & token management
├── pages/
│   ├── Login.js              # Login form page
│   └── Register.js           # Registration form page
├── App.js                    # Main app with routing
└── index.js
```

---

## 🎨 Theme & Styling

### Color Palette
```javascript
--primary-color: #00005b        // Dark Blue - Main theme
--primary-dark: #0a0a47         // Darker shade for hover
--primary-light: #1a1a7a        // Lighter shade
--primary-lighter: #e6e6f0      // Very light for backgrounds
```

### Included Styles
- Button styles with hover animations
- Form validation states
- Alert messages
- Navbar branding
- Cards and shadows
- Responsive typography

---

## 🔐 API Integration

### Base URL
```
http://localhost:5000/api/v1
```

### Endpoints Used

#### 1. **Registration** (POST `/users`)
```bash
POST /users
Content-Type: application/json

{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "user_role": "user"
}
```

**Response (201 Created):**
```json
{
  "status": 201,
  "message": "User created successfully",
  "data": {
    "id": 1,
    "first_name": "John",
    "last_name": "Doe",
    "email": "john@example.com",
    "user_role": "user",
    "active": true,
    "date_created": "2026-03-16T10:00:00"
  }
}
```

#### 2. **Login** (POST `/login`)
```bash
POST /login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

**Response (200 OK):**
```json
{
  "status": 200,
  "message": "Login successful",
  "value": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user_role": "user"
  }
}
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn
- Backend running on `http://localhost:5000`

### Installation

1. **Install dependencies (already done):**
```bash
cd frontend
npm install
```

2. **Start development server:**
```bash
npm start
```

The app will open at `http://localhost:3000`

### Environment Setup

Make sure your backend is running:
```bash
cd backend
python main.py
```

Backend should be accessible at `http://localhost:5000/api/v1`

---

## 📄 Component Documentation

### 1. **AuthLayout.js**
Reusable centered layout for authentication pages.

```javascript
<AuthLayout
  title="Welcome Back"
  subtitle="Sign in to your OFDS account"
  showLogo={true}
>
  {/* Form content here */}
</AuthLayout>
```

**Props:**
- `title` (string): Page title
- `subtitle` (string): Small descriptive text
- `showLogo` (boolean): Show OFDS logo and branding

### 2. **Login.js**
Login page with email/password validation.

**Features:**
- Email validation (RFC 5322)
- Password validation (min 6 characters)
- "Remember me" checkbox
- "Forgot Password" link
- Link to registration page
- Server error handling
- Loading state with spinner

**Validation Rules:**
- Email: Required, valid email format
- Password: Required, minimum 6 characters

### 3. **Register.js**
Registration page with full form validation.

**Features:**
- First & Last name validation
- Email validation with duplicate checking
- Strong password validation
- Password confirmation matching
- Password strength indicator
- Terms & Conditions acceptance
- Auto-login after registration
- Comprehensive error messages

**Validation Rules:**
- First Name: Required, 2-50 chars, letters/spaces/hyphens/apostrophes only
- Last Name: Required, 2-50 chars, letters/spaces/hyphens/apostrophes only
- Email: Required, valid format
- Password: Required, 8+ chars, uppercase, lowercase, number, special char
- Confirm Password: Must match password

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one number (0-9)
- At least one special character (@, $, !, %, *, ?, &)

### 4. **authService.js**
Centralized API service for authentication.

```javascript
import authService from './services/authService';

// Register
const result = await authService.register({
  first_name: 'John',
  last_name: 'Doe',
  email: 'john@example.com',
  password: 'SecurePass123!',
  user_role: 'user'
});

// Login
const result = await authService.login({
  email: 'john@example.com',
  password: 'SecurePass123!'
});

// Logout
authService.logout();

// Check authentication
if (authService.isAuthenticated()) {
  // User is logged in
}

// Get stored data
const token = authService.getAccessToken();
const role = authService.getUserRole();
```

**Features:**
- Axios instance with interceptors
- Automatic token injection in headers
- Response error handling
- Token expiration handling
- localStorage management

---

## 🔒 Token Management

### Storage
Tokens are stored in `localStorage`:
- `access_token`: JWT token for API requests
- `refresh_token`: Token for refreshing access token
- `user_role`: User's role (admin, user, etc.)

### Token Injection
Axios interceptor automatically adds token to all requests:
```
Authorization: Bearer <access_token>
```

### Token Expiration
When token expires (401 response):
1. Token is cleared from localStorage
2. User is redirected to login page
3. Manual login required

---

## 🛣️ Routing

### Routes Configured

| Route | Component | Protected | Purpose |
|-------|-----------|-----------|---------|
| `/` | HomePage | No | Landing page |
| `/login` | Login | No | User login |
| `/register` | Register | No | User registration |
| `/dashboard` | Dashboard | Yes | Protected dashboard |

### ProtectedRoute Component
```javascript
<Route
  path="/dashboard"
  element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  }
/>
```

---

## 📦 Dependencies

```json
{
  "react": "^19.2.4",
  "react-bootstrap": "^2.10.10",
  "react-hook-form": "^7.71.2",
  "yup": "^1.7.1",
  "@hookform/resolvers": "^5.2.2",
  "axios": "^1.13.6",
  "react-router-dom": "^6.x.x",
  "bootstrap": "^5.3.8"
}
```

---

## 🧪 Testing

### Test Login
```bash
Email: admin@ofds.com
Password: AdminPassword123!
```

### Test Registration
Create a new account using the registration form:
1. Fill in all required fields
2. Ensure password meets requirements
3. Accept terms & conditions
4. Click "Create Account"
5. User will be automatically logged in

### Manual API Testing
```bash
# Register
curl -X POST http://localhost:5000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "Jane",
    "last_name": "Smith",
    "email": "jane@example.com",
    "password": "SecurePass123!",
    "user_role": "user"
  }'

# Login
curl -X POST http://localhost:5000/api/v1/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "jane@example.com",
    "password": "SecurePass123!"
  }'
```

---

## 🎯 Next Steps

1. **Implement Password Reset:**
   - Create `/forgot-password` page
   - Add password reset endpoint integration

2. **Add Email Verification:**
   - Send verification email on registration
   - Update user status after verification

3. **Implement Refresh Token:**
   - Add token refresh logic
   - Extend session automatically

4. **Add OAuth Integration:**
   - Google Sign-In
   - Microsoft Sign-In
   - GitHub Sign-In

5. **Enhance Dashboard:**
   - Add user profile management
   - Build fund management interfaces
   - Add batch upload features

6. **Security Improvements:**
   - Add CSRF protection
   - Implement rate limiting
   - Add 2FA support

---

## ⚙️ Configuration

### Change API Base URL
Edit `src/services/authService.js`:
```javascript
const API_BASE_URL = 'http://your-api-url/api/v1';
```

### Customize Theme Color
Edit `src/styles/globals.css`:
```css
:root {
  --primary-color: #YOUR_HEX_CODE;
  // Other colors...
}
```

### Add New Routes
Edit `src/App.js`:
```javascript
<Route path="/new-page" element={<NewPage />} />
```

---

## 🐛 Troubleshooting

### Issue: Login fails with 401
**Solution:** Verify backend is running and `/login` endpoint works:
```bash
curl -X POST http://localhost:5000/api/v1/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@ofds.com", "password": "AdminPassword123!"}'
```

### Issue: Token not stored
**Solution:** Check browser console for errors and verify localStorage is enabled.

### Issue: Forms don't validate
**Solution:** Ensure `react-hook-form` and `yup` packages are installed and imported correctly.

### Issue: Styles not applying
**Solution:** Verify `globals.css` is imported in `App.js` and Bootstrap CSS is loaded:
```javascript
import './styles/globals.css';
import 'bootstrap/dist/css/bootstrap.min.css';
```

---

## 📞 Support

For issues or questions:
1. Check the API_REFERENCE.md in the backend folder
2. Review ENDPOINT_TEST_GUIDE.md for API endpoint details
3. Check browser DevTools Console for error messages
4. Verify backend is running and accessible

---

## 📝 Version Info
- React: 19.2.4
- React-Bootstrap: 2.10.10
- React-Router-DOM: 6.x
- Theme Color: #00005b (Dark Blue)
- Last Updated: March 16, 2026
