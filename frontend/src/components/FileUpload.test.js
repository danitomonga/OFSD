/**
 * File Upload Component Tests
 * ===========================
 * Tests for Excel file upload validation and upload button state management.
 * Verifies that upload button is disabled when required columns are missing.
 * 
 * Run with: npm test FileUpload.test.js
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import FileUpload from '../components/FileUpload';

describe('FileUpload Component', () => {
  
  // ==================== COLUMN VALIDATION ====================
  
  test('disables upload button when required columns are missing', async () => {
    const user = userEvent.setup();
    const onUpload = jest.fn();
    
    render(<FileUpload batchId={1} onUpload={onUpload} />);
    
    // Try to upload file with missing columns
    const file = new File(
      ['Investor Name,Amount\nJohn,50000'],
      'invalid.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    // Upload button should be disabled
    const uploadBtn = screen.getByRole('button', { name: /upload/i });
    expect(uploadBtn).toBeDisabled();
  });
  
  test('enables upload button when all required columns are present', async () => {
    const user = userEvent.setup();
    const onUpload = jest.fn();
    
    render(<FileUpload batchId={1} onUpload={onUpload} />);
    
    // Required columns: Investor Name, Email, Amount, etc.
    const file = new File(
      [
        'Investor Name,Email,Amount,Wealth Manager,IFA\n' +
        'John Doe,john@example.com,50000,Manager1,IFA1\n' +
        'Jane Smith,jane@example.com,75000,Manager2,IFA2'
      ],
      'valid.xlsx',
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    // Upload button should be enabled
    const uploadBtn = screen.getByRole('button', { name: /upload/i });
    expect(uploadBtn).not.toBeDisabled();
  });
  
  test('validates required columns: Investor Name, Email, Amount', async () => {
    const user = userEvent.setup();
    const onUpload = jest.fn();
    
    render(<FileUpload batchId={1} onUpload={onUpload} />);
    
    // Missing Email column
    const file = new File(
      ['Investor Name,Amount\nJohn Doe,50000'],
      'incomplete.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    // Should show error for missing Email
    expect(screen.getByText(/missing required column: email/i)).toBeInTheDocument();
    
    const uploadBtn = screen.getByRole('button', { name: /upload/i });
    expect(uploadBtn).toBeDisabled();
  });
  
  test('shows which specific columns are missing', async () => {
    const user = userEvent.setup();
    
    render(<FileUpload batchId={1} onUpload={jest.fn()} />);
    
    const file = new File(
      ['Name\nJohn'],  // Only one column
      'minimal.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    // Should list all missing columns
    expect(screen.getByText(/missing columns:/i)).toBeInTheDocument();
    expect(screen.getByText(/email/i)).toBeInTheDocument();
    expect(screen.getByText(/amount/i)).toBeInTheDocument();
  });
  
  // ==================== FILE TYPE VALIDATION ====================
  
  test('only accepts Excel or CSV files', async () => {
    const user = userEvent.setup();
    
    render(<FileUpload batchId={1} onUpload={jest.fn()} />);
    
    const input = screen.getByLabelText(/upload file/i);
    
    // Try to upload image file
    const invalidFile = new File(['image data'], 'image.jpg', { type: 'image/jpeg' });
    await user.upload(input, invalidFile);
    
    expect(screen.getByText(/only excel or csv files are allowed/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /upload/i })).toBeDisabled();
  });
  
  test('accepts .xlsx files', async () => {
    const user = userEvent.setup();
    
    render(<FileUpload batchId={1} onUpload={jest.fn()} />);
    
    const file = new File(
      ['Investor Name,Email,Amount\nJohn,john@example.com,50000'],
      'valid.xlsx',
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    expect(screen.queryByText(/only excel or csv files/i)).not.toBeInTheDocument();
  });
  
  test('accepts .csv files', async () => {
    const user = userEvent.setup();
    
    render(<FileUpload batchId={1} onUpload={jest.fn()} />);
    
    const file = new File(
      ['Investor Name,Email,Amount\nJohn,john@example.com,50000'],
      'valid.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    expect(screen.queryByText(/only excel or csv files/i)).not.toBeInTheDocument();
  });
  
  // ==================== PREVIEW ====================
  
  test('displays preview of file contents', async () => {
    const user = userEvent.setup();
    
    render(<FileUpload batchId={1} onUpload={jest.fn()} />);
    
    const file = new File(
      [
        'Investor Name,Email,Amount\n' +
        'John Doe,john@example.com,50000\n' +
        'Jane Smith,jane@example.com,75000'
      ],
      'preview.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    // Should show preview
    expect(screen.getByText(/preview:/i)).toBeInTheDocument();
    expect(screen.getByText(/John Doe/)).toBeInTheDocument();
    expect(screen.getByText(/Jane Smith/)).toBeInTheDocument();
  });
  
  test('shows row count in preview', async () => {
    const user = userEvent.setup();
    
    render(<FileUpload batchId={1} onUpload={jest.fn()} />);
    
    const file = new File(
      [
        'Investor Name,Email,Amount\n' +
        'Row1,row1@example.com,50000\n' +
        'Row2,row2@example.com,60000\n' +
        'Row3,row3@example.com,70000'
      ],
      'count.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    expect(screen.getByText(/3 rows?/i)).toBeInTheDocument();
  });
  
  // ==================== UPLOAD FUNCTIONALITY ====================
  
  test('calls onUpload with file data when upload button clicked', async () => {
    const user = userEvent.setup();
    const onUpload = jest.fn();
    
    render(<FileUpload batchId={1} onUpload={onUpload} />);
    
    const file = new File(
      ['Investor Name,Email,Amount\nJohn,john@example.com,50000'],
      'valid.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    const uploadBtn = screen.getByRole('button', { name: /upload/i });
    expect(uploadBtn).not.toBeDisabled();
    
    await user.click(uploadBtn);
    
    expect(onUpload).toHaveBeenCalled();
  });
  
  test('shows loading state while uploading', async () => {
    const user = userEvent.setup();
    const onUpload = jest.fn(
      () => new Promise(resolve => setTimeout(resolve, 1000))
    );
    
    render(<FileUpload batchId={1} onUpload={onUpload} />);
    
    const file = new File(
      ['Investor Name,Email,Amount\nJohn,john@example.com,50000'],
      'valid.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    const uploadBtn = screen.getByRole('button', { name: /upload/i });
    await user.click(uploadBtn);
    
    // Should show loading indicator
    expect(screen.getByText(/uploading/i)).toBeInTheDocument();
  });
  
  test('shows success message after upload', async () => {
    const user = userEvent.setup();
    const onUpload = jest.fn().mockResolvedValue({ success: true });
    
    render(<FileUpload batchId={1} onUpload={onUpload} />);
    
    const file = new File(
      ['Investor Name,Email,Amount\nJohn,john@example.com,50000'],
      'valid.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    const uploadBtn = screen.getByRole('button', { name: /upload/i });
    await user.click(uploadBtn);
    
    await waitFor(() => {
      expect(screen.getByText(/upload successful/i)).toBeInTheDocument();
    });
  });
  
  test('shows error message if upload fails', async () => {
    const user = userEvent.setup();
    const errorMsg = 'Server error processing file';
    const onUpload = jest.fn().mockRejectedValue(new Error(errorMsg));
    
    render(<FileUpload batchId={1} onUpload={onUpload} />);
    
    const file = new File(
      ['Investor Name,Email,Amount\nJohn,john@example.com,50000'],
      'valid.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    const uploadBtn = screen.getByRole('button', { name: /upload/i });
    await user.click(uploadBtn);
    
    await waitFor(() => {
      expect(screen.getByText(new RegExp(errorMsg, 'i'))).toBeInTheDocument();
    });
  });
  
  // ==================== OPTIONAL COLUMNS ====================
  
  test('handles optional columns gracefully', async () => {
    const user = userEvent.setup();
    const onUpload = jest.fn();
    
    render(<FileUpload batchId={1} onUpload={onUpload} />);
    
    // File without optional Wealth Manager and IFA columns
    const file = new File(
      ['Investor Name,Email,Amount\nJohn,john@example.com,50000'],
      'minimal.csv',
      { type: 'text/csv' }
    );
    
    const input = screen.getByLabelText(/upload file/i);
    await user.upload(input, file);
    
    const uploadBtn = screen.getByRole('button', { name: /upload/i });
    expect(uploadBtn).not.toBeDisabled();
    
    expect(screen.getByText(/optional columns not found: wealth manager, ifa/i)).toBeInTheDocument();
  });
});


/**
 * ==================== FILE UPLOAD COMPONENT SOURCE ====================
 * 
 * Sample implementation of FileUpload component:
 * 
 * import React, { useState } from 'react';
 * import './FileUpload.css';
 * 
 * const REQUIRED_COLUMNS = ['Investor Name', 'Email', 'Amount'];
 * const OPTIONAL_COLUMNS = ['Wealth Manager', 'IFA', 'Contract Note'];
 * 
 * const FileUpload = ({ batchId, onUpload }) => {
 *   const [file, setFile] = useState(null);
 *   const [preview, setPreview] = useState(null);
 *   const [errors, setErrors] = useState([]);
 *   const [loading, setLoading] = useState(false);
 *   const [success, setSuccess] = useState(false);
 * 
 *   const validateColumns = async (file) => {
 *     const reader = new FileReader();
 *     reader.onload = (e) => {
 *       const lines = e.target.result.split('\n');
 *       const headers = lines[0].split(',').map(h => h.trim());
 *       
 *       const missing = REQUIRED_COLUMNS.filter(col => !headers.includes(col));
 *       if (missing.length > 0) {
 *         setErrors([`Missing required columns: ${missing.join(', ')}`]);
 *         return false;
 *       }
 *       
 *       const missingOptional = OPTIONAL_COLUMNS.filter(col => !headers.includes(col));
 *       if (missingOptional.length > 0) {
 *         setErrors(prev => [...prev, `Optional columns not found: ${missingOptional.join(', ')}`]);
 *       }
 *       
 *       return true;
 *     };
 *     reader.readAsText(file);
 *   };
 * 
 *   const handleFileChange = (e) => {
 *     const selectedFile = e.target.files[0];
 *     if (!selectedFile) return;
 *     
 *     // Validate file type
 *     const validTypes = ['text/csv', 
 *       'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
 *       'application/vnd.ms-excel'];
 *     
 *     if (!validTypes.includes(selectedFile.type)) {
 *       setErrors(['Only Excel or CSV files are allowed']);
 *       return;
 *     }
 *     
 *     setFile(selectedFile);
 *     validateColumns(selectedFile);
 *   };
 * 
 *   const handleUpload = async () => {
 *     setLoading(true);
 *     try {
 *       await onUpload(file);
 *       setSuccess(true);
 *     } catch (error) {
 *       setErrors([error.message]);
 *     } finally {
 *       setLoading(false);
 *     }
 *   };
 * 
 *   return (
 *     <div className="file-upload">
 *       <input
 *         type="file"
 *         onChange={handleFileChange}
 *         aria-label="Upload file"
 *         accept=".csv,.xlsx,.xls"
 *       />
 *       {errors.length > 0 && (
 *         <div className="error-messages">
 *           {errors.map((err, i) => <p key={i}>{err}</p>)}
 *         </div>
 *       )}
 *       {file && <p>Preview: {file.name}</p>}
 *       <button
 *         onClick={handleUpload}
 *         disabled={!file || errors.length > 0 || loading}
 *       >
 *         {loading ? 'Uploading...' : 'Upload'}
 *       </button>
 *       {success && <p className="success">Upload successful!</p>}
 *     </div>
 *   );
 * };
 * 
 * export default FileUpload;
 */
