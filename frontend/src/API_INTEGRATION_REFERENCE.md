# API Integration Reference - After Refactoring

## 📡 Registration API Endpoint

### **Endpoint**
```
POST http://localhost:5000/api/v1/users
```

### **Authentication**
❌ **Not Required** - Public endpoint

### **Content-Type**
```
application/json
```

---

## 📤 Request Payload Format

### **NEW (After Refactoring)**
```json
{
  "name": "David Rashid Herbling",
  "email": "david@ofds.com",
  "password": "SecurePass123!",
  "user_role": "user"
}
```

### **OLD (Before Refactoring - NO LONGER USED)**
```json
{
  "first_name": "David",
  "last_name": "Rashid Herbling",
  "email": "david@ofds.com",
  "password": "SecurePass123!",
  "user_role": "user"
}
```

❌ **Note:** Old format will cause validation errors. Always use the new format.

---

## ✅ Success Response

### **Status:** 201 Created

```json
{
  "status": 201,
  "message": "User created successfully",
  "data": {
    "id": 1,
    "name": "David Rashid Herbling",
    "email": "david@ofds.com",
    "user_role": "user",
    "active": true,
    "date_created": "2026-03-16T10:00:00"
  }
}
```

---

## ❌ Error Response Examples

### **Error 1: Missing Required Field**
```json
{
  "status": 400,
  "message": "Validation error",
  "errors": {
    "name": "Full name is required"
  }
}
```

### **Error 2: Invalid Name Format**
```json
{
  "status": 400,
  "message": "Validation error",
  "errors": {
    "name": "Full name must contain at least two words"
  }
}
```

### **Error 3: Email Already Registered**
```json
{
  "status": 409,
  "message": "Email already exists"
}
```

### **Error 4: Invalid Password**
```json
{
  "status": 400,
  "message": "Validation error",
  "errors": {
    "password": "Password must contain uppercase, lowercase, number, and special character"
  }
}
```

---

## 📝 cURL Examples

### **Test Registration with cURL**

```bash
# Replace values with your test data
curl -X POST http://localhost:5000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "David Rashid Herbling",
    "email": "david.herbling@ofds.com",
    "password": "SecurePass123!",
    "user_role": "user"
  }'
```

### **Test with Different Names**

```bash
# Valid: First and Last Name
curl -X POST http://localhost:5000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{"name": "John Smith", "email": "john@ofds.com", "password": "SecurePass123!", "user_role": "user"}'

# Valid: First, Middle, and Last Name
curl -X POST http://localhost:5000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{"name": "Mary Ann Johnson", "email": "mary@ofds.com", "password": "SecurePass123!", "user_role": "user"}'

# Invalid: Only first name (will fail validation)
curl -X POST http://localhost:5000/api/v1/users \
  -H "Content-Type: application/json" \
  -d '{"name": "John", "email": "john@ofds.com", "password": "SecurePass123!", "user_role": "user"}'
```

---

## 🔄 Login Endpoint (No Changes)

### **Endpoint**
```
POST http://localhost:5000/api/v1/login
```

### **Request Payload**
```json
{
  "email": "david@ofds.com",
  "password": "SecurePass123!"
}
```

### **Success Response**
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

## 🔐 Protected Endpoints (Using JWT Token)

For all endpoints other than `/users` (POST) and `/login`:

### **Headers Required**
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

### **Example: Get Fund Data**
```bash
TOKEN="your_access_token_here"

curl -X GET http://localhost:5000/api/v1/batches/1/funds \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json"
```

---

## 🧩 Frontend Integration

### **How the Frontend Uses This**

1. **Registration Form (Register.js)**
   - User enters: "David Rashid Herbling"
   - Form validates: Has 2+ words ✅
   - Sends to API: `{"name": "David Rashid Herbling", ...}`

2. **API Service (authService.js)**
   - `authService.register(userData)` sends POST to `/users`
   - Handles response and stores tokens
   - Auto-redirects to dashboard on success

3. **Token Management**
   - `access_token` stored in localStorage
   - Axios interceptor automatically adds it to all requests
   - Token auto-cleared on 401 response

---

## ✨ Key Takeaways

| Aspect | Details |
|--------|---------|
| **Change** | Single `name` field instead of `first_name` + `last_name` |
| **Field Validation** | Requires 2+ words, 3-100 chars, letters/spaces/hyphens/apostrophes only |
| **Valid Examples** | "John Smith", "David Rashid Herbling", "Mary-Jane Watson" |
| **Invalid Examples** | "John" (1 word), "John123" (numbers), "John@Smith" (special chars) |
| **API Endpoint** | POST /users |
| **Status Code** | 201 Created (success), 400/409 (errors) |
| **Frontend Component** | FullNameInput (reusable) |
| **Validation Schema** | userRegistrationSchema from validationSchemas.js |

---

## 🧪 Testing Checklist

- [ ] Test valid full name: "David Rashid Herbling"
- [ ] Test single word rejection: "John" 
- [ ] Test special character rejection: "John@Smith"
- [ ] Test email validation
- [ ] Test password requirements
- [ ] Test auto-login after registration
- [ ] Verify token stored in localStorage
- [ ] Test protected routes require authentication

---

## 🐛 Debugging

### **Check Registration Data Sent**
```javascript
// In browser console, open Network tab
// Go to Registration form, submit
// Check the POST request to /api/v1/users
// Payload should show: {"name": "...", "email": "...", ...}
```

### **Verify Token Storage**
```javascript
// In browser console:
localStorage.getItem('access_token')  // Should return token string
localStorage.getItem('user_role')     // Should return 'user'
```

### **Test API Manually**
```bash
# Use Postman or VS Code REST Client
# Create new POST request
# URL: http://localhost:5000/api/v1/users
# Body (raw JSON):
{
  "name": "Test Name",
  "email": "test@example.com",
  "password": "TestPass123!",
  "user_role": "user"
}
```

---

## 📚 Related Documentation

- **FORM_REFACTORING_GUIDE.md** - Detailed implementation guide
- **AUTH_SETUP.md** - Complete authentication system docs
- **REFACTORING_SUMMARY.md** - Quick summary of changes
- **Backend API_REFERENCE.md** - Full API documentation

---

**Version:** 1.0
**Last Updated:** March 16, 2026
**Status:** ✅ Production Ready
