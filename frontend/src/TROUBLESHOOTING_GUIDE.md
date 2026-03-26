# Dashboard - Troubleshooting & Maintenance Guide

## 🚨 Common Issues & Solutions

### **Issue 1: Dashboard Shows Only Dummy Data**

#### **Symptoms:**
- Always see the same 3 sample batches
- Console shows: "Failed to load batches."
- No API calls in Network tab

#### **Causes:**
- Backend not running
- Wrong API URL configured
- CORS issues
- Authentication token expired

#### **Solutions:**

**Solution A: Check Backend is Running**
```bash
# In backend directory
python main.py

# Expected output:
# * Serving Flask app 'main'
# * Debug mode: off
# * Running on http://0.0.0.0:5000
```

**Solution B: Verify API URL**
Edit `src/services/batchService.js`:
```javascript
// Line 1-5
const API_BASE_URL = 'http://localhost:5000/api/v1';
// Should match your backend URL

// Check in browser console:
console.log('API_BASE_URL:', API_BASE_URL);
```

**Solution C: Check CORS Configuration**
Backend `main.py` should have:
```python
from flask_cors import CORS
CORS(app, resources={r"/api/*": {"origins": "http://localhost:3000"}})
```

**Solution D: Re-login**
```javascript
// localStorage might have expired token
// Clear and re-login:
localStorage.clear();
// Click Logout button
// Click Login link
// Enter credentials again
```

**Solution E: Network Tab Inspection**
1. Open browser DevTools (F12)
2. Go to Network tab
3. Refresh dashboard
4. Look for request to `/api/v1/batches`
5. Check response: Should be JSON array of batches
6. If 401: Token expired, re-login
7. If error: Check backend logs

---

### **Issue 2: Excel Upload Fails**

#### **Symptoms:**
- Upload button doesn't work
- Error message: "Please upload a valid Excel file"
- Or file uploads but API returns 422/500

#### **Solutions:**

**Problem A: Wrong File Type**
```javascript
// Supported formats
const validTypes = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel'
];
// Use .xlsx or .xls files only
```

**Fix:** Convert file to .xlsx format
```
- In Excel: File → Save As → Format: .xlsx
- Or use libreoffice to convert
```

**Problem B: File Too Large**
```javascript
// Maximum size: 10MB
const MAX_FILE_SIZE = 10 * 1024 * 1024; // bytes
```

**Fix:** Reduce file size
```
- Remove unnecessary sheets/data
- Use compression
- Split into multiple files
```

**Problem C: Invalid Excel Structure**
- Missing required columns
- Wrong data format
- Empty sheets

**Fix:** Check Excel structure
Required format:
```
Sheet 1 (Batch Info):
  - Column A: batch_name (text)
  - Column B: date_deployed (date YYYY-MM-DD)

Sheet 2 (Investments):
  - Column A: investor_name (text)
  - Column B: investor_email (email format)
  - Column C: investor_phone (phone format)
  - Column D: internal_client_code (uppercase/numbers/hyphens)
  - Column E: amount_deposited (number)
  - Column F: date_deposited (date YYYY-MM-DD)
```

**Problem D: Backend Not Accepting Upload**
Check backend logs:
```bash
# Terminal where backend runs
# Should show POST /api/v1/batches/upload-excel
# Check for error messages
```

**Fix:** Verify backend has upload handler
```python
# In backend/app/Batch/route.py or similar
@app.route('/api/v1/batches/upload-excel', methods=['POST'])
def upload_batch_excel():
    # Handle file upload
    file = request.files['file']
    # Process Excel...
```

**Problem E: CORS Error on File Upload**
- Error: "Cross-Origin Request Blocked"
- Check backend CORS config

**Fix:**
```python
# backend/main.py
CORS(app, 
     resources={r"/api/*": {
         "origins": "http://localhost:3000",
         "methods": ["GET", "POST", "PUT", "DELETE"],
         "allow_headers": ["Content-Type", "Authorization"]
     }})
```

---

### **Issue 3: Modal Won't Close After Batch Creation**

#### **Symptoms:**
- Click "Create Batch" button
- Success message appears
- Modal stays open
- Button shows loading spinner indefinitely

#### **Solutions:**

**Problem A: API Response Delayed**
- Backend is slow to respond
- Network is slow

**Fix:** Wait longer or increase timeout
```javascript
// In AddBatchModal.js
// Increase timeout from 5s to 10s
const response = await axiosInstance.post(
  '/batches',
  formData,
  { timeout: 10000 } // 10 seconds
);
```

**Problem B: API Response Malformed**
- Backend doesn't return expected JSON
- Response structure incorrect

**Fix:** Check backend response format
```javascript
// Backend should return:
{
  "id": 3,
  "batch_name": "...",
  "certificate_number": "...",
  // ... all fields
}

// Not:
{ "success": true } // Missing required fields
```

**Problem C: Error Not Caught**
- Try-catch block might be missing
- Error silently fails

Check browser console:
1. Press F12
2. Go to Console tab
3. Look for red error messages
4. Read full stack trace

---

### **Issue 4: Authentication Token Expires During Upload**

#### **Symptoms:**
- Start file upload (takes 3+ seconds)
- Mid-upload: Error 401 Unauthorized
- Must re-login

#### **Solutions:**

**Solution A: Use Refresh Token**
Axios interceptor should auto-refresh:
```javascript
// src/services/authService.js
axiosInstance.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      // Attempt token refresh
      const refreshToken = localStorage.getItem('refresh_token');
      const newAccessToken = await refreshAccessToken(refreshToken);
      localStorage.setItem('access_token', newAccessToken);
      // Retry request with new token
    }
  }
);
```

**Solution B: Increase Token Expiration**
Backend should set longer timeout for long uploads:
```python
# backend/config.py
JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=1)  # Increase if needed
```

**Solution C: Optimize File Upload**
- Compress Excel file before upload
- Split large batches into smaller files
- Upload during off-peak hours

---

### **Issue 5: Table Not Updating After Batch Creation**

#### **Symptoms:**
- Create batch successfully
- Modal closes
- Table still shows old batches
- New batch doesn't appear
- Must refresh page manually

#### **Solutions:**

**Problem A: fetchBatches() Not Called**
Check Dashboard.js:
```javascript
const handleBatchAdded = () => {
  // THIS SHOULD BE HERE
  fetchBatches(); // Refresh table
  setShowModal(false);
};
```

**Problem B: API Response Doesn't Include New Batch**
- Backend creates batch but returns empty

**Fix:** Ensure backend returns batch in response
```python
# backend creates batch
batch = Batch(batch_name=data['batch_name'], ...)
db.session.add(batch)
db.session.commit()

# Return the created batch
return {
  "id": batch.id,
  "batch_name": batch.batch_name,
  # ... all fields
}, 201
```

**Problem C: State Not Updated**
Check if setBatches() is called:
```javascript
const fetchBatches = async () => {
  const data = await batchService.getAllBatches();
  setBatches(data); // THIS MUST BE HERE
};
```

---

### **Issue 6: Login Required After Refresh**

#### **Symptoms:**
- Logged in and viewing Dashboard
- Press F5 to refresh page
- Redirected to /login
- Must login again

#### **Solutions:**

**Problem A: localStorage Not Persisting Token**
Token should survive page refresh:
```javascript
// onSuccess login, store as:
localStorage.setItem('access_token', response.access_token);
localStorage.setItem('user_role', response.user_role);
```

**Problem B: ProtectedRoute Checks Wrong Thing**
```javascript
// ProtectedRoute.js should check:
const token = localStorage.getItem('access_token');
if (!token) {
  return <Navigate to="/login" />;
}
// NOT: if (!user)
```

**Problem C: Token Validation Fails**
Token might be invalid after refresh.

**Fix:** Check token structure:
```javascript
// In browser console:
console.log(localStorage.getItem('access_token'));
// Should output: eyJhbGciOiJIUzI1NiI...
// Not: null or undefined
```

---

### **Issue 7: Status Badges Wrong Color**

#### **Symptoms:**
- All status badges are same color
- Active batches show gray instead of green

#### **Solutions:**

**Problem A: getStatusVariant() Function Missing**
```javascript
// In Dashboard.js, should have:
const getStatusVariant = (status) => {
  switch (status) {
    case 'active':
      return 'success'; // Green
    case 'pending':
      return 'warning'; // Yellow
    case 'closed':
      return 'secondary'; // Gray
    default:
      return 'secondary';
  }
};
```

**Problem B: Status Value Wrong in API Response**
Backend might return different status names:
```javascript
// Expected from API:
status: "active" | "pending" | "closed"

// Not: status: "Active" or "ACTIVE"
```

**Fix:** Add status normalization:
```javascript
const normalizedStatus = batch.status.toLowerCase();
const variant = getStatusVariant(normalizedStatus);
```

---

### **Issue 8: Currency Not Formatting Correctly**

#### **Symptoms:**
- Shows: 600000 instead of $600,000.00
- Shows: 0.1 instead of $0.10

#### **Solutions:**

**Problem A: formatCurrency() Not Used**
```javascript
// In Dashboard.js should use:
<td>{formatCurrency(batch.total_capital)}</td>
// Not: <td>{batch.total_capital}</td>
```

**Problem B: formatCurrency() Function Wrong**
```javascript
// Should be:
const formatCurrency = (value) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
};
```

**Problem C: Backend Returns String Instead of Number**
```javascript
// Check raw API response:
// Should be: "total_capital": 600000.00 (number)
// Not: "total_capital": "600000.00" (string with manual formatting)
```

---

### **Issue 9: Dates Showing Wrong Format**

#### **Symptoms:**
- Shows: 2026-03-10 instead of 3/10/2026
- Shows: Invalid Date
- Shows: 1970-01-01

#### **Solutions:**

**Problem A: formatDate() Not Used**
```javascript
// Should be:
<td>{formatDate(batch.date_deployed)}</td>
// Not: <td>{batch.date_deployed}</td>
```

**Problem B: formatDate() Wrong**
```javascript
// Should be:
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US');
  // Returns: 3/10/2026
};
```

**Problem C: Backend Returns Wrong Date Format**
```javascript
// Expected: ISO 8601 format
"date_deployed": "2026-03-10"
// Or: "2026-03-10T00:00:00Z"

// Not: "10/03/2026" or "03-10-2026"
```

---

### **Issue 10: Modal Form Validation Not Working**

#### **Symptoms:**
- Submit empty form, no error messages
- Invalid dates are accepted
- Submit button doesn't disable

#### **Solutions:**

**Problem A: Yup Schema Not Imported**
```javascript
// Check if batchSchema exists:
const batchSchema = yup.object().shape({
  batch_name: yup.string().required('Batch name required').min(3),
  date_deployed: yup.date().required('Date required')
});
```

**Problem B: react-hook-form Not Connected**
```javascript
// Should have:
const { register, handleSubmit, formState: { errors } } = 
  useForm({
    resolver: yupResolver(batchSchema)
  });
```

**Problem C: Error Messages Not Displayed**
```javascript
// Should show:
{errors.batch_name && <p>{errors.batch_name.message}</p>}
{errors.date_deployed && <p>{errors.date_deployed.message}</p>}
```

---

## 🔧 Performance Optimization

### **Slow Dashboard Load**

**Problem:** Table takes > 3 seconds to load

**Solutions:**

1. **Backend Optimization**
```python
# Add database indexes
db.Index('idx_batch_status', Batch.status)
db.Index('idx_batch_created_at', Batch.created_at)

# Limit initial query
batches = Batch.query.limit(100).all()
```

2. **Frontend Optimization**
```javascript
// Implement pagination
const BATCHES_PER_PAGE = 50;
const [page, setPage] = useState(1);
const start = (page - 1) * BATCHES_PER_PAGE;
const end = start + BATCHES_PER_PAGE;
const paginatedBatches = batches.slice(start, end);
```

3. **Cache Results**
```javascript
// In batchService.js
let cachedBatches = null;
let cacheTime = null;

export const getAllBatches = async (useCache = true) => {
  const now = Date.now();
  if (useCache && cachedBatches && (now - cacheTime) < 60000) {
    return cachedBatches; // Use cache if < 1 min old
  }
  
  const response = await axiosInstance.get('/batches');
  cachedBatches = response.data;
  cacheTime = now;
  return response.data;
};
```

---

## 📋 Maintenance Tasks

### **Weekly**
- [ ] Check error logs in browser console
- [ ] Test file upload with sample Excel
- [ ] Verify pagination works if > 50 batches
- [ ] Check response times in Network tab

### **Monthly**
- [ ] Update dependencies:
  ```bash
  npm outdated
  npm update
  ```
- [ ] Review error rates in backend logs
- [ ] Test with real data, not dummy data

### **Quarterly**
- [ ] Clean up unused code
- [ ] Refactor components if too large
- [ ] Update documentation
- [ ] Security audit of API calls

---

## 📞 Support Checklist

When debugging issues, collect this information:

- [ ] Browser name and version
- [ ] Backend URL and status
- [ ] What action triggered the issue
- [ ] Error message from console (F12)
- [ ] Network tab response (F12 → Network)
- [ ] localStorage contents:
  ```javascript
  console.log(localStorage);
  ```
- [ ] Recent backend logs
- [ ] Test Excel file if upload issue
- [ ] Exact steps to reproduce

---

## 🚀 Optimization Checklist

- [ ] Implement batch pagination
- [ ] Add search/filter to table
- [ ] Cache batch list in frontend
- [ ] Lazy load batch details
- [ ] Compress Excel files before upload
- [ ] Implement retry logic for failed uploads
- [ ] Add progress percentage to progress bar (not just 0-100)
- [ ] Debounce search input
- [ ] Virtualize table rows if > 1000 batches

---

**Version:** 1.0
**Status:** Active ✅
**Last Updated:** March 16, 2026
