# Dashboard Integration & Testing Guide

## 🎯 Purpose

This guide helps backend developers understand the exact API requirements for the Dashboard frontend and how to verify integration with the OFDS system.

---

## 📡 API Endpoints Required

### **1. Get All Batches** ✅
```
GET /api/v1/batches
Content-Type: application/json
Authorization: Bearer <token>

Response (200 OK):
[
  {
    "id": 1,
    "batch_name": "Q1-2026 Portfolio",
    "certificate_number": "CERT-Q1-001",
    "date_deployed": "2026-03-10",
    "total_capital": 600000.00,
    "status": "active",
    "investor_count": 12
  },
  ...
]

Error Cases:
- 401 Unauthorized → Token missing or expired
- 500 Server Error → Database connection issues
```

### **2. Create Batch (Manual)** ✅
```
POST /api/v1/batches
Content-Type: application/json
Authorization: Bearer <token>

Request:
{
  "batch_name": "Q2-2026 Expansion",
  "date_deployed": "2026-06-15"
}

Response (201 Created):
{
  "id": 4,
  "batch_name": "Q2-2026 Expansion",
  "certificate_number": "CERT-Q2-001",
  "date_deployed": "2026-06-15",
  "total_capital": 0.00,
  "status": "pending",
  "investor_count": 0,
  "message": "Batch created successfully"
}

Error Cases:
- 400 Bad Request → batch_name missing, invalid format
- 401 Unauthorized → Token invalid/expired
- 422 Unprocessable Entity → Validation error
- 500 Server Error → Database error
```

### **3. Upload Excel Batch** ✅
```
POST /api/v1/batches/upload-excel
Content-Type: multipart/form-data
Authorization: Bearer <token>

Request:
- file: [.xlsx file contents]

Response (201 Created):
{
  "id": 5,
  "batch_name": "Imported Batch Name",
  "certificate_number": "CERT-IMPORT-001",
  "date_deployed": "2026-06-20",
  "total_capital": 1500000.00,
  "status": "pending",
  "investor_count": 25,
  "imported_investments": 25,
  "message": "Batch uploaded successfully"
}

Error Cases:
- 400 Bad Request → File missing, wrong format
- 413 Payload Too Large → File > 10MB
- 415 Unsupported Media Type → Not .xlsx/.xls
- 422 Unprocessable Entity → Invalid Excel structure
- 500 Server Error → Processing error
```

### **4. Get Batch by ID** ✅
```
GET /api/v1/batches/{id}
Authorization: Bearer <token>

Response (200 OK):
{
  "id": 1,
  "batch_name": "Q1-2026 Portfolio",
  "certificate_number": "CERT-Q1-001",
  "date_deployed": "2026-03-10",
  "total_capital": 600000.00,
  "status": "active",
  "investor_count": 12,
  "created_at": "2026-01-15T10:30:00Z",
  "created_by": "admin@example.com"
}

Error Cases:
- 404 Not Found → Batch doesn't exist
- 401 Unauthorized → Token invalid
```

### **5. Get Batch Summary** ⏭️ (NOT YET IMPLEMENTED IN FRONTEND)
```
GET /api/v1/batches/{id}/summary
Authorization: Bearer <token>

Response (200 OK):
{
  "batch_id": 1,
  "total_capital": 600000.00,
  "number_of_investors": 12,
  "number_of_investments": 12,
  "total_performances": [
    {
      "metric": "return_percentage",
      "value": 12.5
    },
    {
      "metric": "total_profit",
      "value": 75000.00
    }
  ]
}
```

### **6. Get Funds in Batch** ⏭️ (NOT YET IMPLEMENTED IN FRONTEND)
```
GET /api/v1/batches/{id}/funds
Authorization: Bearer <token>

Response (200 OK):
[
  {
    "id": 1,
    "batch_id": 1,
    "fund_name": "Tech Fund 2026",
    "fund_type": "equity",
    "status": "active",
    "capital_deployed": 300000.00,
    "capital_returned": 50000.00
  },
  ...
]
```

### **7. Delete Batch** ⏭️ (NOT YET IMPLEMENTED IN FRONTEND)
```
DELETE /api/v1/batches/{id}
Authorization: Bearer <token>

Response (200 OK):
{
  "message": "Batch deleted successfully"
}

Error Cases:
- 404 Not Found → Batch doesn't exist
- 409 Conflict → Batch has active investments
```

---

## 🗂️ Excel Upload File Format

### **Expected Excel Structure**

The uploaded Excel file should contain:

**Sheet 1: Batch Info**
```
Column A | Column B
---------|----------
batch_name | Q2-2026 Expansion
date_deployed | 2026-06-15
fund_name | Tech Fund Q2
```

**Sheet 2: Investments**
```
investor_name | investor_email | investor_phone | internal_client_code | amount_deposited | date_deposited
David Rashid | david@example.com | +1234567890 | CLIENT-001 | 50000.00 | 2026-06-10
Jane Smith | jane@example.com | +0987654321 | CLIENT-002 | 75000.00 | 2026-06-11
```

---

## 🧪 Testing Endpoints with Curl

### **1. Get All Batches**
```bash
curl -X GET http://localhost:5000/api/v1/batches \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json"
```

### **2. Create Batch**
```bash
curl -X POST http://localhost:5000/api/v1/batches \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "batch_name": "Q2-2026 Test",
    "date_deployed": "2026-06-15"
  }'
```

### **3. Upload Excel**
```bash
curl -X POST http://localhost:5000/api/v1/batches/upload-excel \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@batch_data.xlsx"
```

### **4. Get Batch by ID**
```bash
curl -X GET http://localhost:5000/api/v1/batches/1 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 🔍 Postman Collection

### **Environment Variables**
```json
{
  "base_url": "http://localhost:5000/api/v1",
  "token": "your_jwt_token_here",
  "batch_id": 1
}
```

### **Request Examples**

**GET All Batches**
```
GET {{base_url}}/batches
Headers:
  Authorization: Bearer {{token}}
```

**POST Create Batch**
```
POST {{base_url}}/batches
Headers:
  Authorization: Bearer {{token}}
Body (JSON):
{
  "batch_name": "Q2-2026 Portfolio",
  "date_deployed": "2026-06-10"
}
```

**POST Upload Excel**
```
POST {{base_url}}/batches/upload-excel
Headers:
  Authorization: Bearer {{token}}
Body (form-data):
  file: [select .xlsx file]
```

---

## ✅ Frontend Testing Checklist

### **Manual Batch Creation Test**

1. **Setup**
   - [ ] Backend running on http://localhost:5000
   - [ ] Frontend running on http://localhost:3000
   - [ ] User logged in

2. **UI Flow**
   - [ ] Click "Add New Batch" button
   - [ ] Modal appears with "Manual Entry" tab active
   - [ ] Form has fields: batch_name, date_deployed
   - [ ] Fields have validation messages below

3. **Create Batch**
   - [ ] Fill batch_name: "Test Batch Q2"
   - [ ] Fill date_deployed: "2026-06-15"
   - [ ] Click "Create Batch" button
   - [ ] Button shows spinner during submission
   - [ ] Request shown in browser Network tab:
     - POST /api/v1/batches
     - Authorization header present
     - Request body contains batch_name and date_deployed

4. **Success Response**
   - [ ] Modal shows success message
   - [ ] Modal closes after success
   - [ ] Table refreshes immediately
   - [ ] New batch appears at top of table
   - [ ] Batch shows certificate number
   - [ ] Batch status is "pending"

5. **Validation Error**
   - [ ] Try submitting empty form
   - [ ] Error messages appear below each field
   - [ ] Form does not submit
   - [ ] Click "Create Batch" disabled

### **Excel Upload Test**

1. **Setup**
   - [ ] Prepare test .xlsx file with batch data
   - [ ] File includes: batch_name, date_deployed, investments

2. **UI Flow**
   - [ ] Click "Add New Batch" button
   - [ ] Click "Upload Excel" tab
   - [ ] File input shows with placeholder
   - [ ] Browse button works

3. **File Selection**
   - [ ] Select valid .xlsx file
   - [ ] File name appears in input
   - [ ] "Upload Excel" button becomes active

4. **Upload Process**
   - [ ] Click "Upload Excel" button
   - [ ] Progress bar appears (0% → 90% → 100%)
   - [ ] Button shows spinner
   - [ ] Network tab shows:
     - POST /api/v1/batches/upload-excel
     - Content-Type: multipart/form-data
     - Authorization header present

5. **Success Response**
   - [ ] Progress bar reaches 100%
   - [ ] Success message displays
   - [ ] Modal closes
   - [ ] Table refreshes
   - [ ] New batch appears with imported data
   - [ ] Total Principal shows sum of investments
   - [ ] Investor Count matches file

6. **Error Cases**
   - [ ] Try uploading .txt file → Error message shown
   - [ ] Try uploading file > 10MB → Size error shown
   - [ ] Cancel upload → Progress stops, modal remains

### **Table Display Test**

1. **Initial Load**
   - [ ] Dashboard loads
   - [ ] Spinner shows "Loading batches..."
   - [ ] After API response: 3+ batches visible
   - [ ] Each row shows:
     - Certificate Number (e.g., CERT-Q1-001)
     - Batch Name
     - Date Deployed (formatted: "3/10/2026")
     - Total Principal (formatted: "$600,000.00")
     - Investors (badge with count)
     - Status (colored badge)
     - View button (eye icon)

2. **Formatting**
   - [ ] Dates are readable (MM/DD/YYYY)
   - [ ] Currency has $ sign and commas
   - [ ] Status color coding works:
     - Green badge → "active" status
     - Yellow badge → "pending" status
     - Gray badge → "closed" status

3. **Table Footer**
   - [ ] Shows "Total Batches: X"
   - [ ] Shows "Total Capital: $X,XXX,XXX.XX"
   - [ ] Export button present

### **Error Handling Test**

1. **API Not Available**
   - [ ] Stop backend
   - [ ] Refresh Dashboard
   - [ ] Error message appears
   - [ ] "Showing sample data" message visible
   - [ ] 3 dummy batches display as fallback

2. **Network Error**
   - [ ] Disconnect internet
   - [ ] Click "Add New Batch"
   - [ ] Try to create batch
   - [ ] Error message appears
   - [ ] Modal remains open for retry

3. **Token Expired**
   - [ ] Clear localStorage token manually
   - [ ] Try any action (create batch)
   - [ ] Auto-redirect to /login
   - [ ] Re-login required

---

## 📊 Expected Response Examples

### **Response: Get All Batches (Success)**
```json
[
  {
    "id": 1,
    "batch_name": "Q1-2026 Portfolio",
    "certificate_number": "CERT-Q1-001",
    "date_deployed": "2026-03-10",
    "total_capital": 600000.00,
    "status": "active",
    "investor_count": 12
  },
  {
    "id": 2,
    "batch_name": "Q2-2026 Expansion",
    "certificate_number": "CERT-Q2-001",
    "date_deployed": "2026-06-15",
    "total_capital": 450000.00,
    "status": "pending",
    "investor_count": 8
  }
]
```

### **Response: Create Batch (Success)**
```json
{
  "id": 3,
  "batch_name": "Q3-2026 Growth",
  "certificate_number": "CERT-Q3-001",
  "date_deployed": "2026-09-10",
  "total_capital": 0.00,
  "status": "pending",
  "investor_count": 0,
  "message": "Batch created successfully"
}
```

### **Response: Create Batch (Validation Error)**
```json
{
  "status": "error",
  "message": "Validation failed",
  "errors": {
    "batch_name": ["batch_name is required"],
    "date_deployed": ["date_deployed must be a valid date"]
  }
}
```

### **Response: Upload Excel (Success)**
```json
{
  "id": 4,
  "batch_name": "Imported Portfolio",
  "certificate_number": "CERT-IMP-001",
  "date_deployed": "2026-06-20",
  "total_capital": 1500000.00,
  "status": "pending",
  "investor_count": 25,
  "imported_investments": 25,
  "message": "Excel file uploaded and processed successfully"
}
```

---

## 🔐 Authentication Details

### **JWT Token Flow**
```
1. Frontend calls authService.login(email, password)
   ↓
2. Backend responds with: {access_token, refresh_token, user_role}
   ↓
3. Frontend stores in localStorage: access_token, refresh_token, user_role
   ↓
4. Frontend includes in all requests: Authorization: Bearer {access_token}
   ↓
5. Backend validates token in request middleware
   ↓
6. If 401 response: Frontend logs out and redirects to /login
```

### **Token Structure (Example)**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIi...
```

---

## 📈 Performance Expectations

| Operation | Expected Time | UI State |
|-----------|---------------|----------|
| Load batches | < 1s | Spinner → Table |
| Create batch | < 2s | Button spinner → Success message |
| Excel upload | 2-5s | Progress bar → Success message |
| API error | Immediate | Error alert with fallback data |

---

## 🔗 Frontend Code Reference

### **Where API Calls Are Made**

**`src/services/batchService.js`**
```javascript
export const getAllBatches = async () => {
  const response = await axiosInstance.get('/batches');
  return response.data;
};

export const uploadExcelBatch = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await axiosInstance.post(
    '/batches/upload-excel',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data;
};
```

**`src/pages/Dashboard.js`**
```javascript
useEffect(() => {
  fetchBatches();
}, []);

const fetchBatches = async () => {
  try {
    const data = await batchService.getAllBatches();
    setBatches(data);
  } catch (err) {
    console.error('Error:', err);
    setDummyBatches(); // Fallback
  }
};
```

---

## ✨ Integration Checklist

- [ ] All 7 API endpoints implemented in backend
- [ ] GET /api/v1/batches returns correct structure
- [ ] POST /api/v1/batches creates batch correctly
- [ ] POST /api/v1/batches/upload-excel processes Excel files
- [ ] All endpoints check Authorization header
- [ ] All endpoints return proper error responses
- [ ] Token validation middleware in place
- [ ] 401 responses trigger frontend logout
- [ ] CORS enabled for http://localhost:3000
- [ ] File upload endpoint accepts multipart/form-data
- [ ] Database constraints enforced (unique certificate numbers)
- [ ] Error messages are user-friendly
- [ ] API responses include all required fields
- [ ] Timestamps in ISO 8601 format
- [ ] Tests pass in Postman

---

**Version:** 1.0
**Status:** Complete ✅
**Framework:** Flask (Backend) + React (Frontend)
**Last Updated:** March 16, 2026
