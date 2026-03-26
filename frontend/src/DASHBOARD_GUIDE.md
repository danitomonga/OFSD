# OFDS Main Dashboard - Implementation Guide

## 📋 Overview

A professional batch management dashboard built with React and React-Bootstrap, featuring real-time batch listing, creation, and Excel file upload capabilities.

---

## 🎯 Features

### ✨ **Primary Features**
- ✅ **Batch Management** - Create, view, and manage fund batches
- ✅ **Excel Upload** - Import batches and investor data from Excel files
- ✅ **Real-time Dashboard** - View all batches with status and capital information
- ✅ **Two-Step Batch Creation** - Manual entry or Excel upload
- ✅ **Progress Tracking** - File upload progress bar
- ✅ **Professional UI** - Theme color #00005b with React-Bootstrap
- ✅ **Responsive Design** - Works on mobile, tablet, and desktop
- ✅ **Error Handling** - User-friendly error messages
- ✅ **Dummy Data** - Falls back to sample data if API unavailable

---

## 📁 Files Created

### **1. src/services/batchService.js**
Centralized API service for batch operations.

**Methods:**
- `getAllBatches()` - Fetch all batches
- `createBatch(batchData)` - Create new batch manually
- `uploadExcelBatch(file)` - Upload Excel file
- `getBatchById(batchId)` - Get specific batch details
- `getBatchSummary(batchId)` - Get batch summary
- `getFundsInBatch(batchId)` - Get funds in batch
- `deleteBatch(batchId)` - Delete a batch

**Features:**
- Automatic JWT token injection via Axios interceptor
- Error handling and response normalization
- Auto-logout on 401 (token expired)

### **2. src/components/AddBatchModal.js**
Two-tab modal for batch creation.

**Features:**
- **Manual Entry Tab:**
  - Batch Name field (3-100 chars)
  - Date Deployed date picker
  - Form validation with error messages

- **Excel Upload Tab:**
  - File input with .xlsx/.xls validation
  - File size validation (max 10MB)
  - Upload progress bar
  - File information display
  - Success/error alerts

**Props:**
```javascript
{
  show: boolean,          // Modal visibility
  handleClose: function,  // Close callback
  onBatchAdded: function  // Batch added callback
}
```

### **3. src/pages/Dashboard.js**
Main dashboard page component.

**Features:**
- Professional navbar with OFDS branding
- "Add New Batch" button (top right)
- Batch table with:
  - Certificate Number
  - Batch Name
  - Date Deployed
  - Total Principal (formatted currency)
  - Number of Investors
  - Status badge (Active/Pending/Closed)
  - Action buttons (View details)
- Table footer with summary stats
- Loading states with spinner
- Error handling with fallback to dummy data
- Responsive container layout

---

## 🔄 Data Flow

### **Batch Creation Flow (Manual)**
```
User clicks "Add New Batch"
  → Modal opens (Manual Entry tab)
  → User fills form (batch_name, date_deployed)
  → User clicks "Create Batch"
  → Validates form (yup schema)
  → POST /api/v1/batches
  → Success: Show message, refresh list
  → Error: Display error alert
```

### **Batch Creation Flow (Excel)**
```
User clicks "Add New Batch"
  → Modal opens (Excel Upload tab)
  → User selects .xlsx file
  → System validates file (type, size)
  → User clicks "Upload Excel"
  → Show progress bar (0-100%)
  → POST /api/v1/batches/upload-excel (FormData)
  → Success: Show message, refresh list
  → Error: Display error alert
```

### **Initial Load**
```
Dashboard mounts
  → fetchBatches() called
  → GET /api/v1/batches
  → Populate table with response
  → On error: Use dummy data
```

---

## 🎨 UI Components Used

### **React-Bootstrap Components**
- `Container` - Responsive container layout
- `Row` & `Col` - Grid layout
- `Table` - Batch listing table
- `Button` - Primary actions
- `Badge` - Status indicators
- `Spinner` - Loading state
- `Alert` - Error/success messages
- `Modal` - Add batch dialog
- `Form` - Input fields
- `Nav` - Tab navigation
- `Navbar` - Header navigation
- `NavItem` - Navigation items

### **Lucide Icons**
- `Plus` - Add batch button
- `Eye` - View details button
- `Download` - Export button

---

## 📊 Data Structure

### **Batch Model**
```javascript
{
  id: number,                    // Batch ID
  batch_name: string,            // "Q1-2026 Portfolio"
  certificate_number: string,    // "CERT-Q1-001"
  date_deployed: string,         // "2026-03-10"
  total_capital: number,         // 600000.00
  status: string,                // "active"|"pending"|"closed"
  investor_count: number         // Count of investors
}
```

### **API Request/Response**

**Create Batch (Manual):**
```bash
POST /api/v1/batches
Content-Type: application/json

{
  "batch_name": "Q1-2026 Portfolio",
  "date_deployed": "2026-03-10"
}
```

**Upload Excel:**
```bash
POST /api/v1/batches/upload-excel
Content-Type: multipart/form-data

[file] - Excel file (.xlsx)
```

---

## 🛣️ Routes

| Route | Component | Protected | Purpose |
|-------|-----------|-----------|---------|
| `/dashboard` | Dashboard | Yes | Main batch management |
| `/` | HomePage | No | Landing page |
| `/login` | Login | No | User login |
| `/register` | Register | No | User registration |

---

## 🔐 Authentication

- JWT token from localStorage automatically injected
- Token format: `Authorization: Bearer <token>`
- Auto-logout on 401 response (token expired)
- Protected route redirects to login if not authenticated

---

## 📝 Validation

### **Manual Batch Creation**
```javascript
batch_name: 
  - Required
  - Min 3 characters
  - Max 100 characters

date_deployed:
  - Required
  - Valid date format
```

### **Excel Upload**
```javascript
file:
  - Required
  - Type: .xlsx or .xls
  - Max size: 10MB
  - Validated before upload
```

---

## 🎯 Status Badges

| Status | Variant | Color | Meaning |
|--------|---------|-------|---------|
| active | success | Green | Batch is currently active |
| pending | warning | Yellow | Batch is pending |
| closed | secondary | Gray | Batch is closed |

---

## 📊 Dummy Data (Fallback)

Used when API is unavailable:
```javascript
[
  {
    id: 1,
    batch_name: 'Q1-2026 Portfolio',
    certificate_number: 'CERT-Q1-001',
    date_deployed: '2026-03-10',
    total_capital: 600000.0,
    status: 'active',
    investor_count: 12,
  },
  // ... more batches
]
```

---

## 🎪 Error Handling

### **Scenarios Handled**
1. **API Unavailable** - Displays error, uses dummy data
2. **File Too Large** - Shows error message
3. **Invalid File Type** - Shows error message
4. **Network Error** - Shows generic error, retry option
5. **Validation Error** - Field-level error messages
6. **Token Expired** - Auto-logout and redirect to login

---

## 🚀 Usage

### **Starting the App**
```bash
cd frontend
npm start
```

### **Accessing Dashboard**
1. Navigate to http://localhost:3000
2. Login with credentials
3. Auto-redirected to /dashboard
4. See batch table and "Add New Batch" button

### **Creating Batch (Manual)**
1. Click "Add New Batch" → Modal opens
2. Stay on "Manual Entry" tab
3. Fill in batch name (e.g., "Q2-2026 Expansion")
4. Select deployment date
5. Click "Create Batch"
6. Success message shows
7. Table refreshes with new batch

### **Creating Batch (Excel)**
1. Click "Add New Batch" → Modal opens
2. Click "Upload Excel" tab
3. Select .xlsx file with batch/investor data
4. Click "Upload Excel"
5. Progress bar shows upload progress
6. Success message displays
7. Table refreshes with new data

---

## 🧪 Testing

### **Test Scenarios**

**1. Manual Batch Creation**
```
✓ Fill form with valid data
✓ Click Create Batch
✓ Verify success message
✓ Verify batch appears in table
```

**2. Excel Upload**
```
✓ Select valid .xlsx file
✓ Upload should complete
✓ Progress bar should show 0-100%
✓ New batch should appear in table
```

**3. Error Handling**
```
✓ Try uploading .txt file → Error message
✓ Try uploading file > 10MB → Error message
✓ Submit empty form → Validation errors
```

**4. Responsive Design**
```
✓ View on mobile → Buttons should collapse
✓ View on tablet → Should be readable
✓ View on desktop → Full layout
```

---

## 🔧 Configuration

### **Change API Base URL**
Edit `src/services/batchService.js`:
```javascript
const API_BASE_URL = 'http://your-api-url/api/v1';
```

### **Change Theme Color**
Edit `src/styles/globals.css`:
```css
--primary-color: #your_color;
```

### **Customize Dummy Data**
Edit `Dashboard.js` → `setDummyBatches()` function

---

## 📋 Checklist for Future Enhancements

- [ ] **Batch Details Page** - View full batch information
- [ ] **Edit Batch** - Modify batch details
- [ ] **Delete Batch** - Remove batches with confirmation
- [ ] **Batch Search/Filter** - Filter by status, date, capital
- [ ] **Sorting** - Sort by any column
- [ ] **Pagination** - Handle large batch lists
- [ ] **Export to PDF** - Generate batch report
- [ ] **Bulk Operations** - Select multiple batches
- [ ] **Real-time Updates** - WebSocket for live data
- [ ] **Batch Templates** - Save and reuse batch configs

---

## 🐛 Troubleshooting

### **Issue: Table shows dummy data**
**Solution:** Check if backend is running on http://localhost:5000
```bash
cd backend
python main.py
```

### **Issue: Excel upload fails**
**Solution:** 
- Verify file is .xlsx format
- Check file size < 10MB
- Ensure backend endpoint is accessible
- Check network tab for error details

### **Issue: Modal doesn't close after creation**
**Solution:** 
- Server may be slowly responding
- Check browser console for errors
- Verify API is working with Postman/curl

### **Issue: Table not updated after batch creation**
**Solution:**
- Manual refresh the page
- Check browser console for fetch errors
- Verify API response includes batch data

---

## 📖 Related Files

- [API_INTEGRATION_REFERENCE.md](./API_INTEGRATION_REFERENCE.md) - API endpoint details
- [AUTH_SETUP.md](./AUTH_SETUP.md) - Authentication system
- [FORM_REFACTORING_GUIDE.md](./FORM_REFACTORING_GUIDE.md) - Form implementation guide

---

**Status:** ✅ Complete and Production Ready
**Last Updated:** March 16, 2026
**Framework:** React 19.2.4, React-Bootstrap 2.10.10
**Theme Color:** #00005b (Dark Blue)
