# Dashboard Quick Reference

## 🚀 Quick Start

### **5-Minute Setup**

1. **Start Backend**
```bash
cd backend
python main.py
# Runs on http://localhost:5000
```

2. **Start Frontend**
```bash
cd frontend
npm start
# Opens http://localhost:3000
```

3. **Login**
- Email: test@example.com
- Password: Password123!@

4. **Access Dashboard**
- Auto-redirected to /dashboard
- See batch table
- Click "Add New Batch" to create

---

## 📊 Main Components

### **1. Dashboard Page** (`src/pages/Dashboard.js`)
- Main UI with navbar and batch table
- Displays 3 dummy batches on load
- State: loading, error, batches
- Methods: 
  - `fetchBatches()` - Load batches from API
  - `handleAddBatchClick()` - Open modal
  - `handleBatchAdded()` - Refresh table after creation

### **2. Add Batch Modal** (`src/components/AddBatchModal.js`)
- Two tabs: Manual Entry & Excel Upload
- Form validation with Yup
- File upload with progress tracking
- State: activeTab, formError, uploadProgress

### **3. Batch Service** (`src/services/batchService.js`)
- API methods: getAllBatches, createBatch, uploadExcelBatch
- Axios interceptor for JWT
- Error handling and response normalization

---

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| GET | `/api/v1/batches` | Get all batches |
| POST | `/api/v1/batches` | Create new batch |
| POST | `/api/v1/batches/upload-excel` | Upload Excel file |
| GET | `/api/v1/batches/{id}` | Get batch by ID |
| GET | `/api/v1/batches/{id}/summary` | Get batch summary |
| GET | `/api/v1/batches/{id}/funds` | Get funds in batch |
| DELETE | `/api/v1/batches/{id}` | Delete batch |

---

## 📝 Form Data Formats

### **Manual Batch Creation**
```javascript
{
  batch_name: "Q1-2026 Portfolio",      // String, 3-100 chars
  date_deployed: "2026-03-10"           // Date string YYYY-MM-DD
}
```

### **Excel Upload**
```
File Format: .xlsx or .xls
File Size: Max 10MB
Content: Batch + Investment data
```

---

## 🎨 Styling Constants

```javascript
// Theme Colors
--primary-color: #00005b          // Dark Blue
--primary-dark: #0a0a47           // Darker Blue
--primary-light: #e6e6f0          // Light grey-blue

// Button Styles
.btn-primary           // #00005b background
.btn-primary:hover     // darker with transform effect
.btn-outline-primary   // outlined button

// Status Badges
success (green)   → Active batches
warning (yellow)  → Pending batches
secondary (gray)  → Closed batches
```

---

## 🔐 Authentication

**Token Management:**
- Stored in localStorage as `access_token`
- Auto-injected in all API requests
- Auto-logout on 401 response

**Headers Used:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

---

## ⚙️ State Management

### **Dashboard Component**
```javascript
const [batches, setBatches] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);
const [showModal, setShowModal] = useState(false);
```

### **Add Batch Modal**
```javascript
const [activeTab, setActiveTab] = useState('manual');
const [excelFile, setExcelFile] = useState(null);
const [uploadProgress, setUploadProgress] = useState(0);
const [formError, setFormError] = useState('');
```

---

## 🎯 Key Functions

### **Dashboard**

**`fetchBatches()`**
- Calls batchService.getAllBatches()
- Sets loading state
- Updates batches state
- Falls back to dummy data on error

**`handleAddBatchClick()`**
- Sets showModal = true
- Modal component appears
- User fills form

**`handleBatchAdded()`**
- Called after successful batch creation
- Refreshes table with updated data
- Closes modal
- Shows success message

### **Add Batch Modal**

**`handleSubmitManual()`**
- Validates form with Yup
- Calls batchService.createBatch()
- Shows loading spinner
- Displays success/error alert
- Calls parent's onBatchAdded callback

**`handleExcelUpload()`**
- Validates file type and size
- Creates FormData object
- Calls batchService.uploadExcelBatch()
- Updates progress state (0-90% simulated)
- Displays success/error alert

---

## 📋 Validation Rules

### **Batch Name**
- ✓ Required
- ✓ 3-100 characters
- ✓ No special validation beyond length

### **Date Deployed**
- ✓ Required
- ✓ Valid date format
- ✓ Should be valid JavaScript Date

### **Excel File**
- ✓ Type: .xlsx or .xls
- ✓ Size: ≤ 10MB
- ✓ MIME: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet

---

## 🚨 Error Messages

| Scenario | Message |
|----------|---------|
| API Error | "Failed to load batches." |
| Invalid File Type | "Please upload a valid Excel file (.xlsx or .xls)" |
| File Too Large | "File size must be less than 10MB" |
| Form Validation | Field-specific error shown below input |
| Network Error | "Connection error. Please try again." |

---

## 📱 Responsive Breakpoints

```css
Desktop (>992px)   → Full layout with all columns
Tablet (768-992px) → Some columns hidden, compact layout
Mobile (<768px)    → Scrollable table, stacked buttons
```

---

## 🧪 Manual Testing Checklist

### **Happy Path**
- [ ] Login to app
- [ ] See Dashboard page
- [ ] Table shows 3 dummy batches
- [ ] Click "Add New Batch" button
- [ ] Fill batch name and date
- [ ] Click "Create Batch"
- [ ] Success message appears
- [ ] New batch appears in table

### **Excel Upload Path**
- [ ] Click "Add New Batch"
- [ ] Click "Upload Excel" tab
- [ ] Select valid .xlsx file
- [ ] Progress bar appears
- [ ] Upload completes
- [ ] Success message shows
- [ ] New batch in table

### **Error Cases**
- [ ] Submit empty form → Shows validation errors
- [ ] Upload .txt file → Shows error message
- [ ] Upload file > 10MB → Shows error message
- [ ] Network offline → Shows error, uses dummy data

---

## 🐛 Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| Dummy data always shows | API not responding | Ensure backend on :5000 |
| Modal won't close | Callback not fired | Check console for errors |
| File upload fails | Wrong file type | Use .xlsx format |
| No batches visible | Empty database | Create batch or use dummy |
| Token expired | Session old | Login again |

---

## 📦 Dependencies

```json
{
  "react": "^19.2.4",
  "react-bootstrap": "^2.10.10",
  "axios": "^1.13.6",
  "react-hook-form": "^7.71.2",
  "yup": "^1.7.1",
  "react-router-dom": "^7.13.1",
  "lucide-react": "^0.577.0"
}
```

---

## 🔗 File Locations

```
frontend/
   src/
   ├── pages/
   │   └── Dashboard.js         ← Main dashboard page
   ├── components/
   │   └── AddBatchModal.js     ← Create batch modal
   ├── services/
   │   └── batchService.js      ← API service
   ├── styles/
   │   └── globals.css          ← #00005b theme
   ├── utils/
   │   └── validationSchemas.js ← Yup schemas
   └── App.js                   ← Routes
```

---

## 🎬 Next Steps

1. **✅ Phase 1:** Authentication (Login/Register)
2. **✅ Phase 2:** Form Refactoring (single "name" field)
3. **✅ Phase 3:** Dashboard & Batch Management (CURRENT)
4. **⏭️ Phase 4:** Batch Details Page (view full batch info)
5. **⏭️ Phase 5:** Fund Management (add/edit funds in batch)
6. **⏭️ Phase 6:** Distribution Calculations
7. **⏭️ Phase 7:** PDF Report Generation

---

**Version:** 1.0
**Status:** Production Ready ✅
**Last Updated:** March 16, 2026
