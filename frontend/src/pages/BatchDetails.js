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
  Form,
  Modal,
} from 'react-bootstrap';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Circle, Eye, Download } from 'lucide-react';
import batchService from '../services/batchService';
import authService from '../services/authService';
import { fetchBatchValuationSummary } from '../services/valuationService.js';
import { generateBatchSummaryReport, getBatchReconciliationReport } from '../services/reportService';
import Topbar from '../components/Topbar';
import { getInvestorProfile, updateInvestorProfile, getCoreFunds } from '../services/adminService';
import '../styles/globals.css';

/**
 * Batch Details Page Component
 * Displays:
 * - Batch information
 * - List of all investors in the batch
 * - 4-stage progress tracker
 * - Summary with totals
 */

const BatchDetails = () => {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const [batch, setBatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingTransferred, setUpdatingTransferred] = useState(false);
  const [updatingActive, setUpdatingActive] = useState(false);
  const [updatingDeploymentConfirmed, setUpdatingDeploymentConfirmed] = useState(false);
  const [valuationSummary, setValuationSummary] = useState(null);
  const [valuationLoading, setValuationLoading] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [reconciliationData, setReconciliationData] = useState(null);
  const [showInvestorModal, setShowInvestorModal] = useState(false);
  const [selectedClientCode, setSelectedClientCode] = useState(null);
  const [investorProfile, setInvestorProfile] = useState(null);
  const [investorSaving, setInvestorSaving] = useState(false);
  const [investorError, setInvestorError] = useState('');

  const [showAddInvestor, setShowAddInvestor] = useState(false);
  const [addInvestorError, setAddInvestorError] = useState('');
  const [addInvestorSaving, setAddInvestorSaving] = useState(false);
  const [coreFunds, setCoreFunds] = useState([]);
  const [addInvestorForm, setAddInvestorForm] = useState({
    investor_name: '',
    investor_email: '',
    internal_client_code: '',
    amount_deposited: '',
    date_transferred: '',
    fund_name: '',
  });

  /**
   * Fetch batch details on mount
   */
  useEffect(() => {
    fetchBatchDetails();
    (async () => {
      try {
        const res = await getCoreFunds();
        setCoreFunds(res.data || []);
      } catch (e) {
        console.warn('Failed to load core funds', e);
      }
    })();
  }, [batchId]);

  useEffect(() => {
    fetchValuationSummary();
  }, [batchId]);

  useEffect(() => {
    if (!showInvestorModal || !selectedClientCode) return;
    (async () => {
      setInvestorError('');
      try {
        const res = await getInvestorProfile(selectedClientCode);
        setInvestorProfile(res.data);
      } catch (e) {
        setInvestorError(e?.response?.data?.message || e.message || 'Failed to load investor');
      }
    })();
  }, [showInvestorModal, selectedClientCode]);

  /**
   * Fetch batch details from API
   */
  const fetchBatchDetails = async () => {
    setLoading(true);
    setError('');

    try {
      const result = await batchService.getBatchById(batchId);

      if (result.success) {
        setBatch(result.data);
      } else {
        setError(result.error || 'Failed to load batch details.');
      }
    } catch (err) {
      console.error('Fetch batch details error:', err);
      setError('An error occurred while loading batch details.');
    } finally {
      setLoading(false);
    }
  };

  const fetchValuationSummary = async () => {
    setValuationLoading(true);
    try {
      const res = await fetchBatchValuationSummary(batchId);
      setValuationSummary(res.data);
    } catch (e) {
      // non-blocking: keep page usable even if no ledger exists yet
      setValuationSummary(null);
    } finally {
      setValuationLoading(false);
    }
  };

  /**
   * Toggle transferred status
   */
  const handleToggleTransferred = async () => {
    if (!batch) return;

    setUpdatingTransferred(true);
    try {
      const result = await batchService.toggleTransferred(batchId);

      if (result.success) {
        // Update local batch state
        setBatch({
          ...batch,
          is_transferred: result.data.is_transferred,
          current_stage: result.data.current_stage,
        });
      }
    } catch (err) {
      console.error('Toggle transferred error:', err);
      setError('Failed to update transferred status.');
    } finally {
      setUpdatingTransferred(false);
    }
  };

  /**
   * Toggle active status
   */
  const handleToggleActive = async () => {
    if (!batch) return;

    setUpdatingActive(true);
    try {
      const result = await batchService.toggleActive(batchId);

      if (result.success) {
        // Update local batch state
        setBatch({
          ...batch,
          is_active: result.data.is_active,
          current_stage: result.data.current_stage,
          status: result.data.status,
        });
      }
    } catch (err) {
      console.error('Toggle active error:', err);
      setError('Failed to update active status.');
    } finally {
      setUpdatingActive(false);
    }
  };

  /**
   * Toggle deployment confirmed status
   */
  const handleToggleDeploymentConfirmed = async () => {
    if (!batch) return;

    setUpdatingDeploymentConfirmed(true);
    try {
      const newValue = !batch.deployment_confirmed;
      const result = await batchService.toggleDeploymentConfirmed(batchId, newValue);

      if (result.success) {
        // Update local batch state
        setBatch({
          ...batch,
          deployment_confirmed: result.data.deployment_confirmed,
          current_stage: result.data.current_stage || batch.current_stage,
        });
      }
    } catch (err) {
      console.error('Toggle deployment confirmed error:', err);
      setError('Failed to update deployment confirmation status.');
    } finally {
      setUpdatingDeploymentConfirmed(false);
    }
  };

  /**
   * Generate batch summary report (Excel)
   */
  const handleGenerateBatchReport = async () => {
    if (!batch) return;
    setGeneratingReport(true);
    setError('');
    try {
      await generateBatchSummaryReport(batchId);
    } catch (err) {
      console.error('Generate report error:', err);
      setError(err?.response?.data?.message || err?.response?.data?.error || err.message || 'Failed to generate batch report');
    } finally {
      setGeneratingReport(false);
    }
  };

  /**
   * Get batch reconciliation report
   */
  const handleFetchReconciliation = async () => {
    if (!batch) return;
    try {
      const result = await getBatchReconciliationReport(batchId);
      setReconciliationData(result);
    } catch (err) {
      console.error('Reconciliation error:', err);
      setError(err?.response?.data?.message || 'Failed to fetch reconciliation data');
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
   * Format date
   */
  const formatDate = (dateString) => {
    if (!dateString) return 'Not Set';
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
   * Get stage status text
   */
  const getStageStatus = (stage) => {
    switch (stage) {
      case 1:
        return 'Deposited';
      case 2:
        return 'Funds Transferred to AIP';
      case 3:
        return 'Deployed';
      case 4:
        return 'Active';
      default:
        return 'Unknown';
    }
  };

  /**
   * Progress tracker component
   */
  const ProgressTracker = ({ batch }) => {
    // Calculate which stages are complete based on 4-stage logic
    const getCompletedStages = () => {
      const completed = [];
      
      // Stage 1: Deposited - Complete if investors_count > 0
      if (batch.investors_count > 0) {
        completed.push(1);
      }
      
      // Stage 2: Transferred - Complete if is_transferred = true
      if (batch.is_transferred) {
        completed.push(2);
      }
      
      // Stage 3: Deployed - Complete if date_deployed is set AND deployment_confirmed = true
      if (batch.date_deployed && batch.deployment_confirmed) {
        completed.push(3);
      }
      
      // Stage 4: Active - Complete if is_active = true
      if (batch.is_active) {
        completed.push(4);
      }
      
      return completed;
    };

    const completedStages = getCompletedStages();
    const currentStage = completedStages.length > 0 ? Math.max(...completedStages) : 0;

    const stages = [
      { 
        number: 1, 
        label: 'Deposited', 
        description: 'Investors uploaded',
        isComplete: completedStages.includes(1)
      },
      { 
        number: 2, 
        label: 'Transferred', 
        description: 'Funds moved to AIP',
        isComplete: completedStages.includes(2)
      },
      { 
        number: 3, 
        label: 'Deployed', 
        description: 'Date deployed & confirmed',
        isComplete: completedStages.includes(3)
      },
      { 
        number: 4, 
        label: 'Active', 
        description: 'Status is active',
        isComplete: completedStages.includes(4)
      },
    ];

    return (
      <div style={{ marginTop: '3rem', marginBottom: '2rem' }}>
        <h5 style={{ color: '#00005b', fontWeight: '700', marginBottom: '1.5rem' }}>
          Progress Tracker
        </h5>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {stages.map((stage, index) => (
            <React.Fragment key={stage.number}>
              {/* Stage Circle */}
              <div style={{ textAlign: 'center', minWidth: '100px' }}>
                <div
                  style={{
                    width: '50px',
                    height: '50px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 0.5rem',
                    backgroundColor: stage.isComplete ? '#00005b' : '#e0e0e0',
                    color: stage.isComplete ? 'white' : '#999',
                    fontWeight: '700',
                    fontSize: '1.2rem',
                  }}
                >
                  {stage.isComplete ? (
                    <CheckCircle size={24} />
                  ) : (
                    stage.number
                  )}
                </div>
                <div style={{ fontSize: '0.85rem', color: '#00005b', fontWeight: '600' }}>
                  {stage.label}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#999' }}>
                  {stage.description}
                </div>
              </div>

              {/* Connector Line */}
              {index < stages.length - 1 && (
                <div
                  style={{
                    flex: 1,
                    height: '3px',
                    backgroundColor: stage.isComplete ? '#00005b' : '#e0e0e0',
                    marginBottom: '4rem',
                    minWidth: '20px',
                  }}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    );
  };

  const openInvestor = (clientCode) => {
    setSelectedClientCode(clientCode);
    setInvestorProfile(null);
    setShowInvestorModal(true);
  };

  const saveInvestor = async (patch) => {
    if (!selectedClientCode) return;
    setInvestorSaving(true);
    setInvestorError('');
    try {
      await updateInvestorProfile(selectedClientCode, patch);
      const res = await getInvestorProfile(selectedClientCode);
      setInvestorProfile(res.data);
      await fetchBatchDetails(); // refresh list view
    } catch (e) {
      setInvestorError(e?.response?.data?.message || e.message || 'Failed to save');
    } finally {
      setInvestorSaving(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      <Topbar subtitle="Batch Details" />

      {/* Main Content */}
      <Container fluid style={{ padding: '2rem 1rem', maxWidth: '1400px' }}>
        {/* Back Button */}
        <div style={{ marginBottom: '2rem' }}>
          <Button
            variant="outline-secondary"
            size="sm"
            onClick={() => navigate('/dashboard')}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </Button>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="danger" onClose={() => setError('')} dismissible className="mb-4">
            {error}
          </Alert>
        )}

        {/* Loading State */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <Spinner
              animation="border"
              role="status"
              style={{ color: '#00005b', width: '3rem', height: '3rem' }}
            >
              <span className="visually-hidden">Loading batch details...</span>
            </Spinner>
            <p style={{ marginTop: '1rem', color: '#666' }}>Loading batch details...</p>
          </div>
        ) : batch ? (
          <>
            {/* Batch Header & Info */}
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '0.5rem',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                padding: '2rem',
                marginBottom: '2rem',
              }}
            >
              <Row>
                <Col xs={12} md={6}>
                  <h1
                    style={{
                      color: '#00005b',
                      fontSize: '1.8rem',
                      fontWeight: '700',
                      marginBottom: '1rem',
                    }}
                  >
                    {batch.batch_name}
                  </h1>
                  <div style={{ marginBottom: '0.5rem' }}>
                    <span style={{ color: '#666', fontWeight: '500' }}>Certificate:</span>
                    <span style={{ color: '#00005b', fontWeight: '600', marginLeft: '0.5rem' }}>
                      {batch.certificate_number || 'Not Set'}
                    </span>
                  </div>
                  <div style={{ marginBottom: '0.5rem' }}>
                    <span style={{ color: '#666', fontWeight: '500' }}>Date Deployed:</span>
                    <span style={{ color: '#00005b', fontWeight: '600', marginLeft: '0.5rem' }}>
                      {formatDate(batch.date_deployed)}
                    </span>
                  </div>
                </Col>
                <Col xs={12} md={6} style={{ textAlign: 'right' }}>
                  <Badge
                    bg={batch.is_active ? 'success' : 'danger'}
                    style={{
                      fontSize: '1rem',
                      padding: '0.5rem 1rem',
                      textTransform: 'capitalize',
                      marginBottom: '1rem',
                    }}
                  >
                    {batch.is_active ? 'Active' : 'Deactivated'}
                  </Badge>

                  {/* Report Generation Button */}
                  <div style={{ marginBottom: '1rem' }}>
                    <Button
                      variant="success"
                      size="sm"
                      onClick={handleGenerateBatchReport}
                      disabled={generatingReport}
                      style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                    >
                      {generatingReport ? (
                        <>
                          <Spinner size="sm" animation="border" className="me-1" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Download size={16} />
                          Generate Report
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Control Checkboxes */}
                  <div style={{ marginTop: '1rem', textAlign: 'right' }}>
                    <Form.Group className="mb-2">
                      <Form.Check
                        type="checkbox"
                        id="is_transferred"
                        label="Mark as Transferred"
                        checked={batch.is_transferred || false}
                        onChange={handleToggleTransferred}
                        disabled={updatingTransferred}
                        style={{ fontWeight: '500' }}
                      />
                    </Form.Group>
                    {batch.date_deployed && (
                      <Form.Group className="mb-2">
                        <Form.Check
                          type="checkbox"
                          id="deployment_confirmed"
                          label="Confirm Deployment"
                          checked={batch.deployment_confirmed || false}
                          onChange={handleToggleDeploymentConfirmed}
                          disabled={updatingDeploymentConfirmed}
                          style={{ fontWeight: '500' }}
                        />
                      </Form.Group>
                    )}
                    <Form.Group>
                      <Form.Check
                        type="checkbox"
                        id="is_active"
                        label="Set Active"
                        checked={batch.is_active || false}
                        onChange={handleToggleActive}
                        disabled={updatingActive}
                        style={{ fontWeight: '500' }}
                      />
                    </Form.Group>
                  </div>
                </Col>
              </Row>
            </div>

            {/* Investors Table */}
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '0.5rem',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                overflow: 'hidden',
                marginBottom: '2rem',
              }}
            >
              <div style={{ padding: '1.5rem', borderBottom: '1px solid #e0e0e0' }}>
                <div className="d-flex justify-content-between align-items-center">
                  <h5 style={{ color: '#00005b', fontWeight: '700', margin: 0 }}>
                    Investors ({batch.investors_count || 0})
                  </h5>
                  <Button
                    size="sm"
                    style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 800 }}
                    onClick={() => {
                      setAddInvestorError('');
                      setAddInvestorForm({
                        investor_name: '',
                        investor_email: '',
                        internal_client_code: '',
                        amount_deposited: '',
                        date_transferred: '',
                        fund_name: coreFunds.length > 0 ? coreFunds[0].fund_name : 'Default',
                      });
                      setShowAddInvestor(true);
                    }}
                  >
                    Add Investor
                  </Button>
                </div>
              </div>

              {batch.investments && batch.investments.length > 0 ? (
                <Table hover responsive style={{ margin: 0 }}>
                  <thead style={{ backgroundColor: '#e6e6f0' }}>
                    <tr>
                      <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                        Investor Name
                      </th>
                      <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                        Internal Code
                      </th>
                      <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                        Amount
                      </th>
                      <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                        Fund
                      </th>
                      <th style={{ color: '#00005b', fontWeight: '700', padding: '1rem' }}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {batch.investments.map((investor) => (
                      <tr key={investor.id} style={{ borderBottom: '1px solid #e0e0e0' }}>
                        <td style={{ padding: '1rem', color: '#333' }}>
                          {investor.investor_name}
                        </td>
                        <td style={{ padding: '1rem', color: '#666' }}>
                          {investor.internal_client_code || 'N/A'}
                        </td>
                        <td
                          style={{
                            padding: '1rem',
                            fontWeight: '600',
                            color: '#00005b',
                          }}
                        >
                          {formatCurrency(investor.amount_deposited)}
                        </td>
                        <td style={{ padding: '1rem', color: '#666' }}>
                          <Badge bg="light" text="dark">
                            {investor.fund_name || 'Default'}
                          </Badge>
                        </td>
                        <td style={{ padding: '1rem' }}>
                          <Button
                            size="sm"
                            variant="link"
                            title="View details"
                            onClick={() => openInvestor(investor.internal_client_code)}
                            style={{
                              color: '#0066cc',
                              textDecoration: 'none',
                              fontWeight: '600',
                              padding: '0.25rem 0.5rem',
                            }}
                          >
                            <Eye size={16} />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              ) : (
                <div
                  style={{
                    padding: '3rem',
                    textAlign: 'center',
                    color: '#999',
                  }}
                >
                  <p>No investors in this batch yet.</p>
                </div>
              )}
            </div>

            {/* Batch Performance Summary (Epoch Ledger) */}
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '0.5rem',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                padding: '2rem',
                marginBottom: '2rem',
              }}
            >
              <h5 style={{ color: '#00005b', fontWeight: '700', marginBottom: '1.5rem' }}>
                Batch Performance Summary
              </h5>

              {valuationLoading ? (
                <div style={{ color: '#666' }}>
                  <Spinner animation="border" size="sm" className="me-2" /> Loading valuation summary...
                </div>
              ) : valuationSummary ? (
                <Row>
                  <Col xs={12} md={4} className="mb-3">
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        Initial Capital
                      </div>
                      <div style={{ color: '#00005b', fontWeight: '800', fontSize: '1.3rem' }}>
                        {formatCurrency(valuationSummary.initial_capital || 0)}
                      </div>
                    </div>
                  </Col>
                  <Col xs={12} md={4} className="mb-3">
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        Total Profit Earned
                      </div>
                      <div style={{ color: '#28a745', fontWeight: '800', fontSize: '1.3rem' }}>
                        {formatCurrency(valuationSummary.total_profit_earned || 0)}
                      </div>
                    </div>
                  </Col>
                  <Col xs={12} md={4} className="mb-3">
                    <div style={{ textAlign: 'center' }}>
                      <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                        Current Value
                      </div>
                      <div style={{ color: '#00005b', fontWeight: '800', fontSize: '1.3rem' }}>
                        {formatCurrency(valuationSummary.current_value || 0)}
                      </div>
                    </div>
                  </Col>
                </Row>
              ) : (
                <Alert variant="info" className="mb-0">
                  No epoch-ledger valuation has been run for this batch yet.
                </Alert>
              )}
            </div>

            {/* Progress Tracker */}
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '0.5rem',
                boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
                padding: '2rem',
                marginBottom: '2rem',
              }}
            >
              <ProgressTracker batch={batch} />
            </div>

            {/* Summary Footer */}
            <div
              style={{
                backgroundColor: '#f8f8f8',
                borderRadius: '0.5rem',
                padding: '2rem',
                borderTop: '3px solid #00005b',
              }}
            >
              <h5
                style={{
                  color: '#00005b',
                  fontWeight: '700',
                  marginBottom: '1.5rem',
                }}
              >
                Summary
              </h5>
              <Row>
                <Col xs={12} sm={6} md={3} className="mb-3">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      Total Capital
                    </div>
                    <div
                      style={{
                        color: '#00005b',
                        fontWeight: '700',
                        fontSize: '1.3rem',
                      }}
                    >
                      {formatCurrency(batch.total_principal || 0)}
                    </div>
                  </div>
                </Col>
                <Col xs={12} sm={6} md={3} className="mb-3">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      Total Investors
                    </div>
                    <div
                      style={{
                        color: '#00005b',
                        fontWeight: '700',
                        fontSize: '1.3rem',
                      }}
                    >
                      {batch.investors_count || 0}
                    </div>
                  </div>
                </Col>
                <Col xs={12} sm={6} md={3} className="mb-3">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      Current Stage
                    </div>
                    <div
                      style={{
                        color: '#00005b',
                        fontWeight: '700',
                        fontSize: '1.3rem',
                      }}
                    >
                      Stage {batch.current_stage || 1}
                    </div>
                  </div>
                </Col>
                <Col xs={12} sm={6} md={3} className="mb-3">
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ color: '#666', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                      Status
                    </div>
                    <Badge
                      bg={batch.status === 'Active' ? 'success' : 'warning'}
                      style={{
                        fontSize: '0.95rem',
                        padding: '0.5rem 0.75rem',
                        textTransform: 'capitalize',
                      }}
                    >
                      {getStageStatus(batch.current_stage || 1)}
                    </Badge>
                  </div>
                </Col>
              </Row>
            </div>
          </>
        ) : (
          <Alert variant="danger">
            Batch not found. <a href="/dashboard">Return to Dashboard</a>
          </Alert>
        )}
      </Container>

      {/* Investor View/Edit Modal */}
      <Modal show={showInvestorModal} onHide={() => setShowInvestorModal(false)} centered size="lg" backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title style={{ color: '#00005b', fontWeight: 900 }}>Investor Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {investorError ? <Alert variant="danger">{investorError}</Alert> : null}
          {!investorProfile ? (
            <div style={{ padding: '1rem', textAlign: 'center', color: '#666' }}>
              <Spinner animation="border" size="sm" className="me-2" /> Loading…
            </div>
          ) : (
            <Form>
              <Row className="g-3">
                <Col md={4}>
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Client Code</Form.Label>
                  <Form.Control value={investorProfile.client_code} disabled />
                </Col>
                <Col md={4}>
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Name</Form.Label>
                  <Form.Control
                    defaultValue={investorProfile.investor_name}
                    onBlur={(e) => saveInvestor({ investor_name: e.target.value })}
                    disabled={investorSaving}
                  />
                </Col>
                <Col md={4}>
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Email</Form.Label>
                  <Form.Control
                    defaultValue={investorProfile.investor_email}
                    onBlur={(e) => saveInvestor({ investor_email: e.target.value })}
                    disabled={investorSaving}
                  />
                </Col>
              </Row>
              <Row className="g-3 mt-1">
                <Col md={4}>
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Phone</Form.Label>
                  <Form.Control
                    defaultValue={investorProfile.investor_phone}
                    onBlur={(e) => saveInvestor({ investor_phone: e.target.value })}
                    disabled={investorSaving}
                  />
                </Col>
                <Col md={4}>
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Total Deposited</Form.Label>
                  <Form.Control value={formatCurrency(investorProfile.total_deposited)} disabled />
                </Col>
                <Col md={4}>
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Current Value</Form.Label>
                  <Form.Control value={formatCurrency(investorProfile.current_value)} disabled />
                </Col>
              </Row>
            </Form>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setShowInvestorModal(false)} disabled={investorSaving}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Add Investor Modal */}
      <Modal show={showAddInvestor} onHide={() => setShowAddInvestor(false)} centered size="lg" backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title style={{ color: '#00005b', fontWeight: 900 }}>Add Investor</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {addInvestorError ? <Alert variant="danger">{addInvestorError}</Alert> : null}
          <Form>
            <Row className="g-3">
              <Col md={6}>
                <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Name</Form.Label>
                <Form.Control
                  value={addInvestorForm.investor_name}
                  onChange={(e) => setAddInvestorForm({ ...addInvestorForm, investor_name: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Email</Form.Label>
                <Form.Control
                  value={addInvestorForm.investor_email}
                  onChange={(e) => setAddInvestorForm({ ...addInvestorForm, investor_email: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Internal Code</Form.Label>
                <Form.Control
                  value={addInvestorForm.internal_client_code}
                  onChange={(e) => setAddInvestorForm({ ...addInvestorForm, internal_client_code: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Fund</Form.Label>
                <Form.Select
                  value={addInvestorForm.fund_name}
                  onChange={(e) => setAddInvestorForm({ ...addInvestorForm, fund_name: e.target.value })}
                >
                  {coreFunds.length === 0 ? (
                    <option value="Default">Default</option>
                  ) : (
                    coreFunds.map((cf) => (
                      <option key={cf.id} value={cf.fund_name}>
                        {cf.fund_name}
                      </option>
                    ))
                  )}
                </Form.Select>
              </Col>
              <Col md={6}>
                <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Amount (USD)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  value={addInvestorForm.amount_deposited}
                  onChange={(e) => setAddInvestorForm({ ...addInvestorForm, amount_deposited: e.target.value })}
                />
              </Col>
              <Col md={6}>
                <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Date Transferred</Form.Label>
                <Form.Control
                  type="date"
                  value={addInvestorForm.date_transferred}
                  onChange={(e) => setAddInvestorForm({ ...addInvestorForm, date_transferred: e.target.value })}
                />
              </Col>
            </Row>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setShowAddInvestor(false)} disabled={addInvestorSaving}>
            Cancel
          </Button>
          <Button
            style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 900 }}
            disabled={
              addInvestorSaving ||
              !addInvestorForm.investor_name.trim() ||
              !addInvestorForm.internal_client_code.trim() ||
              !addInvestorForm.amount_deposited
            }
            onClick={async () => {
              setAddInvestorSaving(true);
              setAddInvestorError('');
              try {
                const payload = {
                  batch_id: Number(batchId),
                  investor_name: addInvestorForm.investor_name.trim(),
                  investor_email: addInvestorForm.investor_email.trim(),
                  internal_client_code: addInvestorForm.internal_client_code.trim(),
                  amount_deposited: Number(addInvestorForm.amount_deposited),
                  fund_name: addInvestorForm.fund_name,
                  date_transferred: addInvestorForm.date_transferred
                    ? new Date(addInvestorForm.date_transferred).toISOString()
                    : null,
                };

                const result = await batchService.addInvestment(payload);
                if (!result.success) throw new Error(result.error || 'Failed to add investor');

                setShowAddInvestor(false);
                await fetchBatchDetails();
                await fetchValuationSummary();
              } catch (e) {
                setAddInvestorError(e.message || 'Failed to add investor');
              } finally {
                setAddInvestorSaving(false);
              }
            }}
          >
            {addInvestorSaving ? <Spinner size="sm" animation="border" className="me-2" /> : null}
            Save
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default BatchDetails;
