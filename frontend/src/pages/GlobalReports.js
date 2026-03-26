import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Container,
  Form,
  Row,
  Col,
  Card,
  Spinner,
  Table,
  Badge,
} from 'react-bootstrap';
import { Download, RefreshCw } from 'lucide-react';
import Topbar from '../components/Topbar';
import batchService from '../services/batchService';
import { generateMultiBatchPortfolioReport } from '../services/reportService';
import { getCoreFunds } from '../services/adminService';
import '../styles/globals.css';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);

export default function GlobalReports() {
  const [batches, setBatches] = useState([]);
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedBatches, setSelectedBatches] = useState({});
  const [fundFilter, setFundFilter] = useState('');
  const [generatingReport, setGeneratingReport] = useState(false);
  const [summary, setSummary] = useState(null);

  // Fetch all batches and core funds on mount
  useEffect(() => {
    fetchBatches();

    (async () => {
      try {
        const res = await getCoreFunds();
        setFunds(res.data || []);
      } catch (e) {
        console.warn('Failed to load core funds', e);
      }
    })();
  }, []);

  // Calculate summary whenever selected batches change
  useEffect(() => {
    calculateSummary();
  }, [selectedBatches, batches, fundFilter]);

  const fetchBatches = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await batchService.getAllBatches();
      const batchData = Array.isArray(result.data) ? result.data : result.data?.data || [];
      setBatches(batchData);
      
      // Pre-select all batches by default
      const initialSelection = {};
      batchData.forEach((batch) => {
        initialSelection[batch.id] = true;
      });
      setSelectedBatches(initialSelection);
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          e?.response?.data?.error ||
          e?.response?.data?.msg ||
          e.message ||
          'Failed to load batches'
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleBatchSelection = (batchId) => {
    setSelectedBatches((prev) => ({
      ...prev,
      [batchId]: !prev[batchId],
    }));
  };

  const selectAllBatches = () => {
    const allSelected = {};
    batches.forEach((batch) => {
      allSelected[batch.id] = true;
    });
    setSelectedBatches(allSelected);
  };

  const deselectAllBatches = () => {
    setSelectedBatches({});
  };

  const calculateSummary = () => {
    const selectedIds = Object.keys(selectedBatches).filter((key) => selectedBatches[key]).map(Number);

    if (selectedIds.length === 0) {
      setSummary(null);
      return;
    }

    const filtered = batches.filter((batch) => selectedIds.includes(batch.id));

    let totalCapital = 0;
    let totalInvestors = 0;
    let batchCount = filtered.length;
    let availableFunds = new Set();
    let hasActiveBatch = false;

    // Collect fund totals across selected batches (based on backend fund breakdown)
    const fundTotals = {};

    filtered.forEach((batch) => {
      if (!batch.is_active) {
        return; // Only include active batches in the summary
      }
      hasActiveBatch = true;

      // Add batch-level total (only for active batches)
      totalCapital += parseFloat(batch.total_principal) || 0;
      totalInvestors = Math.max(totalInvestors, batch.investors_count || 0);

      // Each batch provides fund breakdowns (from backend)
      const funds = Array.isArray(batch.funds) ? batch.funds : [];
      funds.forEach((f) => {
        const fundName = (f.fund_name || '').trim();
        if (!fundName) return;
        availableFunds.add(fundName);

        const existing = fundTotals[fundName] || 0;
        fundTotals[fundName] = existing + (parseFloat(f.total_principal) || 0);
      });
    });

    console.log('Selected Fund:', fundFilter, 'Available Funds:', Array.from(availableFunds), 'Fund totals:', fundTotals);

    // If a fund is selected, only include its capital
    if (fundFilter) {
      const fundCapital = fundTotals[fundFilter] || 0;

      if (fundCapital === 0) {
        setSummary({
          batchCount,
          totalCapital: 0,
          estimatedInvestors: 0,
          funds: fundFilter,
          warning: `No investors found for selected fund.`
        });
        return;
      }

      totalCapital = fundCapital;
      availableFunds = new Set([fundFilter]);
    }

    // If no active batches were selected, show empty state
    if (!hasActiveBatch) {
      setSummary({
        batchCount,
        totalCapital: 0,
        estimatedInvestors: 0,
        funds: 'None',
        warning: 'No active batches selected.'
      });
      return;
    }

    setSummary({
      batchCount,
      totalCapital,
      estimatedInvestors: totalInvestors,
      funds: Array.from(availableFunds).join(', ') || 'None',
      warning: null
    });
  };

  const handleGeneratePortfolioReport = async () => {
    const selectedIds = Object.keys(selectedBatches).filter((key) => selectedBatches[key]);

    if (selectedIds.length === 0) {
      setError('Please select at least one batch');
      return;
    }

    // Check if fund filter is selected but no data available
    if (fundFilter && summary?.warning) {
      setError(summary.warning);
      return;
    }

    setGeneratingReport(true);
    setError('');
    try {
      await generateMultiBatchPortfolioReport(selectedIds, fundFilter);
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          e?.response?.data?.error ||
          e?.response?.data?.msg ||
          e.message ||
          'Failed to generate portfolio report'
      );
    } finally {
      setGeneratingReport(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      <Topbar subtitle="Global Reports" />
      <Container fluid style={{ padding: '2rem 1rem', maxWidth: 1200 }}>
        {/* Header */}
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            padding: '2rem',
            marginBottom: '2rem',
          }}
        >
          <div style={{ fontSize: 24, fontWeight: 900, color: '#00005b', marginBottom: 8 }}>
            🌍 Global Portfolio Reports
          </div>
          <div style={{ color: '#666', fontSize: 14, marginBottom: 0 }}>
            Select multiple batches to generate consolidated reports, reconciliation summaries, and fund-specific analyses.
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="danger" onClose={() => setError('')} dismissible className="mb-3">
            {error}
          </Alert>
        )}

        {/* Batch Selection & Filters */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <Spinner animation="border" role="status" style={{ color: '#00005b' }}>
              <span className="visually-hidden">Loading batches...</span>
            </Spinner>
          </div>
        ) : (
          <>
            <Row className="g-3 mb-4">
              {/* Batch Selection Panel */}
              <Col lg={8}>
                <Card style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.08)', border: 'none' }}>
                  <Card.Header style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #e6e6f0' }}>
                    <div className="d-flex justify-content-between align-items-center">
                      <Card.Title style={{ color: '#00005b', fontWeight: 900, margin: 0 }}>
                        📊 Select Batches ({Object.values(selectedBatches).filter(Boolean).length}/{batches.length})
                      </Card.Title>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={selectAllBatches}
                          style={{ fontSize: 12, fontWeight: 600 }}
                        >
                          Select All
                        </Button>
                        <Button
                          variant="outline-secondary"
                          size="sm"
                          onClick={deselectAllBatches}
                          style={{ fontSize: 12, fontWeight: 600 }}
                        >
                          Clear
                        </Button>
                      </div>
                    </div>
                  </Card.Header>
                  <Card.Body style={{ maxHeight: '400px', overflowY: 'auto' }}>
                    {batches.length === 0 ? (
                      <div style={{ textAlign: 'center', color: '#666', padding: '1rem' }}>
                        No batches available
                      </div>
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {batches.map((batch) => (
                          <Form.Check
                            key={batch.id}
                            type="checkbox"
                            id={`batch-${batch.id}`}
                            label={
                              <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
                                <div>
                                  <strong style={{ color: '#00005b' }}>{batch.batch_name}</strong>
                                  <div style={{ fontSize: 12, color: '#666' }}>
                                    {batch.certificate_number || 'N/A'} • {formatCurrency(batch.total_principal)} • {batch.investors_count || 0} investors
                                  </div>
                                </div>
                                <Badge
                                  bg={batch.is_active ? 'success' : 'secondary'}
                                  style={{ height: 'fit-content' }}
                                >
                                  {batch.is_active ? 'Active' : 'Closed'}
                                </Badge>
                              </div>
                            }
                            checked={selectedBatches[batch.id] || false}
                            onChange={() => toggleBatchSelection(batch.id)}
                            style={{ marginBottom: '0.5rem' }}
                          />
                        ))}
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </Col>

              {/* Summary & Filters */}
              <Col lg={4}>
                <Card style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.08)', border: 'none', marginBottom: '1rem' }}>
                  <Card.Header style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #e6e6f0' }}>
                    <Card.Title style={{ color: '#00005b', fontWeight: 900, margin: 0 }}>
                      📈 Selection Summary
                    </Card.Title>
                  </Card.Header>
                  <Card.Body>
                    {summary ? (
                      <>
                        <div style={{ marginBottom: '1rem' }}>
                          <div style={{ fontSize: 12, color: '#666' }}>Total Batches</div>
                          <div style={{ fontSize: 18, fontWeight: 900, color: '#00005b' }}>
                            {summary.batchCount}
                          </div>
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                          <div style={{ fontSize: 12, color: '#666' }}>Combined Capital</div>
                          <div style={{ fontSize: 18, fontWeight: 900, color: '#00005b' }}>
                            {formatCurrency(summary.totalCapital)}
                          </div>
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                          <div style={{ fontSize: 12, color: '#666' }}>Funds</div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: summary.warning ? '#dc3545' : '#28a745' }}>
                            {summary.funds}
                          </div>
                          {summary.warning && (
                            <div style={{ fontSize: 11, color: '#dc3545', marginTop: '0.25rem' }}>
                              ⚠️ {summary.warning}
                            </div>
                          )}
                        </div>
                      </>
                    ) : (
                      <div style={{ textAlign: 'center', color: '#999', padding: '1rem' }}>
                        Select batches to see summary
                      </div>
                    )}
                  </Card.Body>
                </Card>

                {/* Fund Filter */}
                <Card style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.08)', border: 'none' }}>
                  <Card.Header style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #e6e6f0' }}>
                    <Card.Title style={{ color: '#00005b', fontWeight: 900, margin: 0 }}>
                      🎯 Fund Filter
                    </Card.Title>
                  </Card.Header>
                  <Card.Body>
                    <Form.Group>
                      <Form.Label style={{ fontWeight: 700, color: '#00005b', marginBottom: '0.5rem' }}>
                        Filter by Fund (Optional)
                      </Form.Label>
                      <Form.Select
                        value={fundFilter}
                        onChange={(e) => setFundFilter(e.target.value)}
                        style={{ fontSize: 14, fontWeight: 600 }}
                      >
                        <option value="">All Funds</option>
                        {funds.map((f) => (
                          <option key={f.id} value={f.fund_name}>
                            {f.fund_name}
                          </option>
                        ))}
                      </Form.Select>
                      <div style={{ fontSize: 12, color: '#999', marginTop: '0.5rem' }}>
                        Leave blank to include all funds in the report
                      </div>
                    </Form.Group>
                  </Card.Body>
                </Card>
              </Col>
            </Row>

            {/* Generate Report Button */}
            {summary && (
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
                <Button
                  variant="success"
                  size="lg"
                  onClick={handleGeneratePortfolioReport}
                  disabled={generatingReport}
                  style={{ fontWeight: 900, fontSize: 16, padding: '0.75rem 2rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  {generatingReport ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      {fundFilter ? `Filtering ${fundFilter} Report...` : 'Generating Excel Report...'}
                    </>
                  ) : (
                    <>
                      <Download size={20} />
                      Generate Portfolio Report (Excel)
                    </>
                  )}
                </Button>
                <Button
                  variant="outline-primary"
                  size="lg"
                  onClick={fetchBatches}
                  style={{ fontWeight: 700, fontSize: 14, padding: '0.75rem 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <RefreshCw size={16} />
                  Refresh Batches
                </Button>
              </div>
            )}

            {/* Report Details Table */}
            {summary && (
              <Card style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.08)', border: 'none' }}>
                <Card.Header style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #e6e6f0' }}>
                  <Card.Title style={{ color: '#00005b', fontWeight: 900, margin: 0 }}>
                    📋 Selected Batches for Report
                  </Card.Title>
                </Card.Header>
                <Card.Body>
                  <div style={{ overflowX: 'auto' }}>
                    <Table striped bordered hover size="sm">
                      <thead style={{ backgroundColor: '#e6e6f0' }}>
                        <tr>
                          <th style={{ color: '#00005b', fontWeight: 900 }}>Batch Name</th>
                          <th style={{ color: '#00005b', fontWeight: 900 }}>Certificate</th>
                          <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'right' }}>Capital</th>
                          <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'center' }}>Investors</th>
                          <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'center' }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {batches
                          .filter((batch) => selectedBatches[batch.id])
                          .map((batch) => (
                            <tr key={batch.id}>
                              <td style={{ fontWeight: 600 }}>{batch.batch_name}</td>
                              <td style={{ fontSize: 12 }}>{batch.certificate_number || 'N/A'}</td>
                              <td style={{ textAlign: 'right', fontWeight: 600 }}>
                                {formatCurrency(batch.total_principal)}
                              </td>
                              <td style={{ textAlign: 'center' }}>{batch.investors_count || 0}</td>
                              <td style={{ textAlign: 'center' }}>
                                <Badge bg={batch.is_active ? 'success' : 'secondary'}>
                                  {batch.is_active ? 'Active' : 'Closed'}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </Table>
                  </div>
                </Card.Body>
              </Card>
            )}
          </>
        )}
      </Container>
    </div>
  );
}
