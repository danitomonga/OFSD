import React, { useEffect, useState } from 'react';
import { Modal, Form, Button, Spinner, Alert, Tabs, Tab } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import batchService from '../services/batchService';

/**
 * Add Batch Modal Component
 * Two-step wizard interface for:
 * Step 1: Manual batch creation
 * Step 2: Excel file upload for investors
 */

// Validation schema for manual entry
const manualBatchSchema = yup.object().shape({
  batch_name: yup
    .string()
    .required('Batch name is required')
    .min(3, 'Batch name must be at least 3 characters')
    .max(100, 'Batch name must not exceed 100 characters'),
  certificate_number: yup
    .string()
    .nullable()
    .optional()
    .max(100, 'Certificate number must not exceed 100 characters'),
  date_deployed: yup
    .string()
    .nullable()
    .optional()
    .matches(
      /^\d{4}-\d{2}-\d{2}$|^$/,
      'Please select a valid date in YYYY-MM-DD format'
    ),
});

const AddBatchModal = ({ show, handleClose, onBatchAdded }) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [newBatchId, setNewBatchId] = useState(null);
  const [step1Done, setStep1Done] = useState(false);
  const [createdBatchData, setCreatedBatchData] = useState(null);

  const [excelFile, setExcelFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  // Keep tabs + step state in sync
  const activeTabKey = currentStep === 2 ? 'upload' : 'manual';

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: yupResolver(manualBatchSchema),
    mode: 'onBlur',
  });

  // When modal opens fresh, always start at Step 1
  useEffect(() => {
    if (show) {
      setCurrentStep(1);
    }
  }, [show]);

  /**
   * Step 1: Handle manual batch creation
   */
  const onSubmitStep1 = async (data) => {
    setError('');
    setSuccessMessage('');
    setLoading(true);

    try {
      const batchData = {
        batch_name: data.batch_name,
        is_active: false, // New batches start as inactive
      };

      if (data.certificate_number && data.certificate_number.trim()) {
        batchData.certificate_number = data.certificate_number.trim();
      }

      if (data.date_deployed && data.date_deployed.trim()) {
        batchData.date_deployed = data.date_deployed.trim();
      }

      const result = await batchService.createBatch(batchData);

      if (result.success && result.status === 201) {
        setSuccessMessage('Batch created! Now upload investors.');
        const created = result.data?.data;
        setNewBatchId(created?.id ?? null);
        setCreatedBatchData(created ?? null);
        setStep1Done(true);
        setCurrentStep(2);

        // Auto-hide the success message after a few seconds
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setError(result.error || 'Failed to create batch.');
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
      console.error('Batch creation error:', err);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Step 2: Handle Excel file upload to the new batch
   */
  const handleExcelUpload = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!newBatchId) {
      setError('You must create a batch first (Step 1).');
      return;
    }

    if (!excelFile) {
      setError('Please select an Excel file to upload.');
      return;
    }

    // Validate file type
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv'
    ];
    if (!validTypes.includes(excelFile.type) && !excelFile.name.endsWith('.csv') && !excelFile.name.endsWith('.xlsx')) {
      setError('Please upload a valid Excel or CSV file.');
      setExcelFile(null);
      return;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (excelFile.size > maxSize) {
      setError('File size must not exceed 10MB.');
      setExcelFile(null);
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setUploadProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + Math.random() * 30;
        });
      }, 500);

      const result = await batchService.uploadInvestorsExcel(newBatchId, excelFile);

      clearInterval(progressInterval);
      setUploadProgress(100);

      if (result.success) {
        setSuccessMessage(
          result.data?.message ||
            'Excel file uploaded and investors added successfully!'
        );
        setExcelFile(null);

        // Refresh dashboard metrics immediately
        if (onBatchAdded) onBatchAdded(createdBatchData);

        // Close modal after short delay
        setTimeout(() => {
          handleModalClose();
        }, 2000);
      } else {
        setError(
          result.error || 'Failed to upload Excel file. Please try again.'
        );
        setUploadProgress(0);
      }
    } catch (err) {
      setError('An unexpected error occurred during file upload.');
      console.error('Excel upload error:', err);
      setUploadProgress(0);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Reset modal state when closing
   */
  const handleModalClose = () => {
    // If they close during Step 2 without uploading, still refresh so they see the empty batch
    if (newBatchId && currentStep === 2 && !successMessage && onBatchAdded) {
      onBatchAdded(createdBatchData);
    }

    setCurrentStep(1);
    setNewBatchId(null);
    setStep1Done(false);
    setCreatedBatchData(null);
    setExcelFile(null);
    setError('');
    setSuccessMessage('');
    setUploadProgress(0);
    reset();
    handleClose();
  };

  return (
    <Modal show={show} onHide={handleModalClose} size="lg" centered backdrop="static">
      <Modal.Header closeButton style={{ borderBottom: '2px solid #00005b' }}>
        <Modal.Title style={{ color: '#00005b', fontWeight: '700' }}>
          Add New Batch
        </Modal.Title>
      </Modal.Header>

      <Modal.Body style={{ padding: '2rem' }}>
        {/* Global Error/Success ALert */}
        {error && (
          <Alert variant="danger" onClose={() => setError('')} dismissible className="mb-3">
            {error}
          </Alert>
        )}
        {successMessage && (
          <Alert variant="success" className="mb-3">
            {successMessage}
          </Alert>
        )}

        <Tabs
          activeKey={activeTabKey}
          onSelect={(k) => {
            if (k === 'manual') setCurrentStep(1);
            if (k === 'upload' && step1Done) setCurrentStep(2);
          }}
          className="mb-4"
          justify
        >
          <Tab
            eventKey="manual"
            title={
              <span style={{ fontWeight: 700, color: '#00005b' }}>
                Manual Entry {step1Done ? <span style={{ color: '#28a745' }}>✓</span> : null}
              </span>
            }
          >
            <Form onSubmit={handleSubmit(onSubmitStep1)} noValidate>
              <Form.Group className="mb-3">
                <Form.Label style={{ color: '#00005b', fontWeight: '600' }}>
                  Batch Name <span style={{ color: '#dc3545' }}>*</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  placeholder="e.g. Q1-2026 Portfolio"
                  {...register('batch_name')}
                  isInvalid={!!errors.batch_name}
                  disabled={loading || step1Done}
                  style={{
                    borderRadius: '0.375rem',
                    padding: '0.75rem',
                    fontSize: '0.95rem',
                    borderColor: errors.batch_name ? '#dc3545' : '#ccc',
                  }}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.batch_name?.message}
                </Form.Control.Feedback>
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label style={{ color: '#00005b', fontWeight: '600' }}>
                  Certificate Number{' '}
                  <span style={{ color: '#999', fontSize: '0.85rem' }}>(Optional)</span>
                </Form.Label>
                <Form.Control
                  type="text"
                  placeholder="e.g. CERT-Q1-001"
                  {...register('certificate_number')}
                  isInvalid={!!errors.certificate_number}
                  disabled={loading || step1Done}
                  style={{
                    borderRadius: '0.375rem',
                    padding: '0.75rem',
                    fontSize: '0.95rem',
                    borderColor: errors.certificate_number ? '#dc3545' : '#ccc',
                  }}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.certificate_number?.message}
                </Form.Control.Feedback>
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Label style={{ color: '#00005b', fontWeight: '600' }}>
                  Date Deployed{' '}
                  <span style={{ color: '#999', fontSize: '0.85rem' }}>(Optional)</span>
                </Form.Label>
                <Form.Control
                  type="date"
                  {...register('date_deployed')}
                  isInvalid={!!errors.date_deployed}
                  disabled={loading || step1Done}
                  style={{
                    borderRadius: '0.375rem',
                    padding: '0.75rem',
                    fontSize: '0.95rem',
                    borderColor: errors.date_deployed ? '#dc3545' : '#ccc',
                  }}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.date_deployed?.message}
                </Form.Control.Feedback>
              </Form.Group>

              {!step1Done ? (
                <Button
                  variant="primary"
                  type="submit"
                  disabled={loading}
                  className="w-100 mt-2"
                  style={{
                    backgroundColor: '#00005b',
                    borderColor: '#00005b',
                    fontWeight: '600',
                    padding: '0.75rem',
                    borderRadius: '0.375rem',
                  }}
                >
                  {loading ? (
                    <>
                      <Spinner
                        as="span"
                        animation="border"
                        size="sm"
                        role="status"
                        aria-hidden="true"
                        className="me-2"
                      />{' '}
                      Creating...
                    </>
                  ) : (
                    'Create & Continue'
                  )}
                </Button>
              ) : (
                <Button
                  variant="outline-success"
                  className="w-100 mt-2"
                  onClick={() => setCurrentStep(2)}
                  style={{ padding: '0.75rem', fontWeight: '600' }}
                >
                  Continue to Upload
                </Button>
              )}
            </Form>
          </Tab>

          <Tab
            eventKey="upload"
            disabled={!step1Done}
            title={
              <span
                style={{
                  fontWeight: 700,
                  color: step1Done ? '#00005b' : '#999',
                }}
              >
                Upload Excel
              </span>
            }
          >
            <Form onSubmit={handleExcelUpload} noValidate>
              <Form.Group className="mb-3">
                <Form.Label style={{ color: '#00005b', fontWeight: '600' }}>
                  Select Excel or CSV File
                </Form.Label>
                <Form.Control
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setExcelFile(file);
                      setError('');
                    }
                  }}
                  disabled={loading || !step1Done}
                  style={{
                    borderRadius: '0.375rem',
                    padding: '0.75rem',
                    fontSize: '0.95rem',
                    border: '2px dashed #00005b',
                    backgroundColor: '#f8f9fa',
                  }}
                />
                <Form.Text muted style={{ fontSize: '0.85rem', marginTop: '0.5rem', display: 'block' }}>
                  Required columns: Client Name, Internal client code, Amount(usd), funds. Max size: 10MB.
                </Form.Text>
                {newBatchId ? (
                  <Form.Text style={{ display: 'block', marginTop: '0.25rem', color: '#666' }}>
                    Uploading into Batch ID: <strong>{newBatchId}</strong>
                  </Form.Text>
                ) : null}
              </Form.Group>

              {excelFile && (
                <div
                  style={{
                    padding: '1rem',
                    backgroundColor: '#e6e6f0',
                    borderRadius: '0.375rem',
                    marginBottom: '1rem',
                    border: '1px solid #00005b',
                  }}
                >
                  <p style={{ margin: '0.5rem 0', color: '#333', fontWeight: '600' }}>
                    Selected File:
                  </p>
                  <p style={{ margin: '0.25rem 0', color: '#666' }}>{excelFile.name}</p>
                  <p style={{ margin: '0.25rem 0', color: '#999', fontSize: '0.85rem' }}>
                    Size: {(excelFile.size / 1024).toFixed(2)} KB
                  </p>
                </div>
              )}

              {/* Upload Progress Bar */}
              {loading && uploadProgress > 0 && (
                <div className="mb-3">
                  <div
                    style={{
                      width: '100%',
                      height: '20px',
                      backgroundColor: '#e0e0e0',
                      borderRadius: '0.375rem',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${uploadProgress}%`,
                        height: '100%',
                        backgroundColor: '#00005b',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontWeight: '600',
                        fontSize: '0.75rem',
                        transition: 'width 0.3s ease',
                      }}
                    >
                      {Math.round(uploadProgress)}%
                    </div>
                  </div>
                </div>
              )}

              <Button
                variant="primary"
                type="submit"
                disabled={loading || !excelFile || !step1Done}
                className="w-100 mt-2"
                style={{
                  backgroundColor: '#28a745',
                  borderColor: '#28a745',
                  fontWeight: '600',
                  padding: '0.75rem',
                  borderRadius: '0.375rem',
                  opacity: !excelFile || !step1Done ? 0.6 : 1,
                }}
              >
                {loading ? (
                  <>
                    <Spinner
                      as="span"
                      animation="border"
                      size="sm"
                      role="status"
                      aria-hidden="true"
                      className="me-2"
                    />{' '}
                    Uploading & Processing...
                  </>
                ) : (
                  'Upload Investors'
                )}
              </Button>

              <div className="text-center mt-3">
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setCurrentStep(1)}
                  disabled={loading}
                  style={{ color: '#666' }}
                >
                  ← Back to Batch Details
                </Button>
              </div>
            </Form>
          </Tab>
        </Tabs>
      </Modal.Body>
    </Modal>
  );
};

export default AddBatchModal;
