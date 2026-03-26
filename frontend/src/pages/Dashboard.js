import React, { useState, useEffect } from 'react';
import {
  Container,
  Row,
  Col,
  Button,
  Table,
  Spinner,
  Alert,
  Badge,
  Nav,
  Toast,
  ToastContainer,
} from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Eye, Edit2, Upload } from 'lucide-react';
import AddBatchModal from '../components/AddBatchModal';
import EditBatchModal from '../components/EditBatchModal';
import batchService from '../services/batchService';
import authService from '../services/authService';
import Topbar from '../components/Topbar';
import '../styles/globals.css';

/**
 * Main Dashboard Component
 * Features:
 * - Batch management and overview
 * - Add new batch (manual or Excel)
 * - Batch listing table
 * - Navigation and user profile
 */

const Dashboard = () => {
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState(null);
  const [user, setUser] = useState(null);
  const [uploadingBatchId, setUploadingBatchId] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [toasts, setToasts] = useState([]);
  const navigate = useNavigate();

  /**
   * Fetch all batches on component mount
   */
  useEffect(() => {
    fetchBatches();
    // Get user info from localStorage
    const userRole = authService.getUserRole();
    setUser({ role: userRole });
  }, []);

  /**
   * Fetch batches from API
   */
  const fetchBatches = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await batchService.getAllBatches();

      if (result.success) {
        // Handle nested data structure from API
        const batchData = result.data?.data || result.data || [];
        setBatches(Array.isArray(batchData) ? batchData : []);
      } else {
        setError(result.error || 'Failed to load batches.');
        setBatches([]);
      }
    } catch (err) {
      console.error('Fetch batches error:', err);
      setError('An error occurred while loading batches.');
      setBatches([]);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Handle batch added callback
   */
  const handleBatchAdded = (newBatch) => {
    fetchBatches();
  };

  /**
   * Format date string
   */
  const formatDate = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  /**
   * Format currency
   */
  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  };

  /**
   * Get status badge variant
   * Status is "Active" (green) ONLY if:
   * 1. date_deployed is NOT null AND
   * 2. is_active is true
   * Otherwise, show "Deactivated" (red)
   */
  const getStatusVariant = (batch) => {
    // Green "Active" only if date_deployed exists AND is_active is true
    const isFullyActive = batch.date_deployed !== null && batch.date_deployed !== undefined && batch.is_active === true;
    
    return isFullyActive ? 'success' : 'danger';
  };

  /**
   * Get status badge text
   */
  const getStatusText = (batch) => {
    const isFullyActive = batch.date_deployed !== null && batch.date_deployed !== undefined && batch.is_active === true;
    return isFullyActive ? 'Active' : 'Deactivated';
  };

  /**
   * Handle edit batch click
   */
  const handleEditClick = (batch) => {
    setEditingBatch(batch);
    setShowEditModal(true);
  };

  /**
   * Handle batch updated callback
   */
  const handleBatchUpdated = (updatedBatch) => {
    fetchBatches();
    setShowEditModal(false);
  };

  /**
   * Show toast notification
   */
  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  /**
   * Handle Excel file upload for batch
   */
  const handleUploadExcel = async (batchId) => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.xlsx,.xls,.csv';
    
    fileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      // Validate file type
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv',
      ];

      if (!validTypes.includes(file.type)) {
        showToast('Please upload a valid Excel or CSV file (.xlsx, .xls, .csv)', 'danger');
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        showToast('File size must be less than 10MB', 'danger');
        return;
      }

      setUploadingBatchId(batchId);
      setUploadProgress(0);

      try {
        // Simulate progress updates
        const progressInterval = setInterval(() => {
          setUploadProgress((prev) => Math.min(prev + Math.random() * 30, 90));
        }, 500);

        const result = await batchService.uploadExcelByBatchId(batchId, file);

        clearInterval(progressInterval);
        setUploadProgress(100);

        if (result.success) {
          const investorCount = result.data?.imported_investments || result.data?.investor_count || 0;
          showToast(`Successfully added ${investorCount} investors to Batch ${batchId}`, 'success');
          fetchBatches(); // Refresh batch data
        } else {
          showToast(result.error || 'Upload failed', 'danger');
        }
      } catch (err) {
        showToast('Upload error: ' + err.message, 'danger');
        console.error('Upload error:', err);
      } finally {
        setUploadingBatchId(null);
        setUploadProgress(0);
      }
    };

    fileInput.click();
  };

  /**
   * Handle logout
   */
  const handleLogout = () => {
    authService.logout();
    window.location.href = '/login';
  };

  /**
   * Handle view batch details
   */
  const handleViewBatch = (batchId) => {
    navigate(`/batch/${batchId}`);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      <Topbar subtitle="Dashboard" />

      {/* Main Dashboard */}
      <Container fluid style={{ padding: '2rem 1rem', maxWidth: '1400px' }}>
        {/* Header Section */}
        <Row className="mb-4" style={{ alignItems: 'center' }}>
          <Col xs={12} md={8}>
            <h1
              style={{
                color: '#00005b',
                fontSize: '2rem',
                fontWeight: '700',
                marginBottom: '0.5rem',
              }}
            >
              Dashboard
            </h1>
            <p style={{ color: '#666', fontSize: '0.95rem', margin: 0 }}>
              Manage and monitor all your fund batches
            </p>
          </Col>
          <Col xs={12} md={4} style={{ textAlign: 'right', marginTop: '1rem' }}>
            <Button
              onClick={() => setShowModal(true)}
              style={{
                backgroundColor: '#00005b',
                borderColor: '#00005b',
                color: 'white',
                fontWeight: '600',
                padding: '0.75rem 1.5rem',
                borderRadius: '0.375rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'all 0.3s ease',
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#0a0a47';
                e.target.style.boxShadow = '0 4px 12px rgba(0, 0, 91, 0.3)';
                e.target.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = '#00005b';
                e.target.style.boxShadow = 'none';
                e.target.style.transform = 'translateY(0)';
              }}
            >
              <Plus size={20} />
              Add New Batch
            </Button>
          </Col>
        </Row>

        {/* Error Alert */}
        {error && (
          <Alert variant="danger" onClose={() => setError('')} dismissible className="mb-4">
            <Alert.Heading>Error Loading Batches</Alert.Heading>
            <p>{error}</p>
          </Alert>
        )}

        {/* Loading State */}
        {loading ? (
          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: '400px',
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <Spinner
                animation="border"
                role="status"
                style={{ color: '#00005b', width: '3rem', height: '3rem' }}
              >
                <span className="visually-hidden">Loading batches...</span>
              </Spinner>
              <p style={{ marginTop: '1rem', color: '#666', fontSize: '0.95rem' }}>
                Loading batches...
              </p>
            </div>
          </div>
        ) : (
          /* Batches Table */
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '0.5rem',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
              overflow: 'hidden',
            }}
          >
            {batches.length === 0 ? (
              <div
                style={{
                  padding: '3rem',
                  textAlign: 'center',
                  color: '#999',
                }}
              >
                <p style={{ fontSize: '1rem', marginBottom: '1rem' }}>
                  No batches found. Start by creating a new batch.
                </p>
                <Button
                  onClick={() => setShowModal(true)}
                  style={{
                    backgroundColor: '#00005b',
                    borderColor: '#00005b',
                    color: 'white',
                  }}
                >
                  <Plus size={18} className="me-2" />
                  Create First Batch
                </Button>
              </div>
            ) : (
              <Table hover responsive style={{ margin: 0 }}>
                <thead style={{ backgroundColor: '#e6e6f0' }}>
                  <tr>
                    <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                      Certificate No
                    </th>
                    <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                      Batch Name
                    </th>
                    <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                      Date Deployed
                    </th>
                    <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                      Total Principal
                    </th>
                    <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                      Investors
                    </th>
                    <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                      Status
                    </th>
                    <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {batches.map((batch) => (
                    <tr key={batch.id} style={{ borderBottom: '1px solid #e0e0e0' }}>
                      <td style={{ padding: '1rem', color: '#00005b', fontWeight: '600' }}>
                        {batch.certificate_number || 'N/A'}
                      </td>
                      <td style={{ padding: '1rem', color: '#333' }}>
                        {batch.batch_name}
                      </td>
                      <td style={{ padding: '1rem', color: '#666' }}>
                        {batch.date_deployed ? formatDate(batch.date_deployed) : 'Not Set'}
                      </td>
                      <td style={{ padding: '1rem', fontWeight: '600', color: '#00005b' }}>
                        {formatCurrency(batch.total_principal || 0)}
                      </td>
                      <td style={{ padding: '1rem', color: '#666', textAlign: 'center' }}>
                        <Badge
                          bg="light"
                          text="dark"
                          style={{ fontSize: '0.85rem', padding: '0.5rem 0.75rem' }}
                        >
                          {batch.investors_count || 0}
                        </Badge>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <Badge
                          bg={getStatusVariant(batch)}
                          style={{
                            fontSize: '0.85rem',
                            padding: '0.5rem 0.75rem',
                            textTransform: 'capitalize',
                          }}
                        >
                          {getStatusText(batch)}
                        </Badge>
                      </td>
                      <td style={{ padding: '1rem' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          {uploadingBatchId === batch.id && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <Spinner animation="border" size="sm" style={{ color: '#00005b' }} />
                              <small style={{ color: '#666' }}>{uploadProgress}%</small>
                            </div>
                          )}
                          <Button
                            variant="link"
                            size="sm"
                            style={{
                              color: '#00005b',
                              textDecoration: 'none',
                              fontWeight: '600',
                              padding: '0.25rem 0.5rem',
                            }}
                            title="Edit batch"
                            onClick={() => handleEditClick(batch)}
                            disabled={uploadingBatchId !== null}
                          >
                            <Edit2 size={16} />
                          </Button>
                          <Button
                            variant="link"
                            size="sm"
                            style={{
                              color: '#28a745',
                              textDecoration: 'none',
                              fontWeight: '600',
                              padding: '0.25rem 0.5rem',
                            }}
                            title="Upload Excel file"
                            onClick={() => handleUploadExcel(batch.id)}
                            disabled={uploadingBatchId !== null}
                          >
                            <Upload size={16} />
                          </Button>
                          <Button
                            variant="link"
                            size="sm"
                            style={{
                              color: '#0066cc',
                              textDecoration: 'none',
                              fontWeight: '600',
                              padding: '0.25rem 0.5rem',
                            }}
                            title="View batch details"
                            onClick={() => handleViewBatch(batch.id)}
                            disabled={uploadingBatchId !== null}
                          >
                            <Eye size={16} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}

            {/* Table Footer Summary */}
            {batches.length > 0 && (
              <div
                style={{
                  padding: '1rem',
                  backgroundColor: '#f5f7fa',
                  borderTop: '1px solid #e0e0e0',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <p style={{ margin: 0, color: '#666', fontSize: '0.9rem' }}>
                  Total Batches: <strong>{batches.length}</strong>
                </p>
                <p style={{ margin: 0, color: '#666', fontSize: '0.9rem' }}>
                  Total Capital:{' '}
                  <strong>
                    {formatCurrency(
                      batches.reduce((sum, batch) => sum + (batch.total_capital || 0), 0)
                    )}
                  </strong>
                </p>
                <Button
                  variant="outline-secondary"
                  size="sm"
                  style={{
                    borderColor: '#00005b',
                    color: '#00005b',
                    fontWeight: '600',
                  }}
                >
                  <Download size={16} className="me-2" />
                  Export
                </Button>
              </div>
            )}
          </div>
        )}
      </Container>

      {/* Add Batch Modal */}
      <AddBatchModal
        show={showModal}
        handleClose={() => setShowModal(false)}
        onBatchAdded={handleBatchAdded}
      />

      {/* Edit Batch Modal */}
      <EditBatchModal
        show={showEditModal}
        batch={editingBatch}
        handleClose={() => setShowEditModal(false)}
        onBatchUpdated={handleBatchUpdated}
      />

      {/* Toast Notifications */}
      <ToastContainer position="top-end" style={{ padding: '1rem' }}>
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            onClose={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
            show={true}
            delay={4000}
            autohide
            style={{
              marginBottom: '0.5rem',
              backgroundColor: toast.type === 'danger' ? '#f8d7da' : '#d4edda',
              border: `1px solid ${toast.type === 'danger' ? '#f5c6cb' : '#c3e6cb'}`,
              color: toast.type === 'danger' ? '#721c24' : '#155724',
            }}
          >
            <Toast.Body>{toast.message}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </div>
  );
};

export default Dashboard;
