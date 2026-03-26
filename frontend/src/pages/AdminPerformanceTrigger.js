import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Container, Form, Row, Col, Spinner } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import { listFunds, dryRunEpochValuation, commitEpochValuation } from '../services/valuationService.js';
import Topbar from '../components/Topbar';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);

export default function AdminPerformanceTrigger() {
  const navigate = useNavigate();

  const [funds, setFunds] = useState([]);
  const [fundName, setFundName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [performanceRatePercent, setPerformanceRatePercent] = useState('');
  const [headOfficeTotal, setHeadOfficeTotal] = useState('');

  const [loadingFunds, setLoadingFunds] = useState(false);
  const [dryRunLoading, setDryRunLoading] = useState(false);
  const [commitLoading, setCommitLoading] = useState(false);

  const [error, setError] = useState('');
  const [dryRun, setDryRun] = useState(null);
  const [commitResult, setCommitResult] = useState(null);

  useEffect(() => {
    (async () => {
      setLoadingFunds(true);
      setError('');
      try {
        const res = await listFunds();
        setFunds(res.data || []);
      } catch (e) {
        setError(e?.response?.data?.message || e.message || 'Failed to load funds');
      } finally {
        setLoadingFunds(false);
      }
    })();
  }, []);

  const diff = dryRun?.data?.diff;
  // Force reconciliation to TRUE if diff is within tolerance ($0.01)
  const isReconciled = typeof diff === 'number' && diff <= 0.01;
  const isMismatch = typeof diff === 'number' && diff > 0.01;

  const canDryRun =
    fundName && startDate && endDate && performanceRatePercent !== '' && headOfficeTotal !== '';
  
  // Confirm button is only enabled if reconciliation is OK
  const canCommit = isReconciled && !commitLoading;

  const handleDryRun = async () => {
    setDryRun(null);
    setCommitResult(null);
    setError('');
    setDryRunLoading(true);
    try {
      const res = await dryRunEpochValuation({
        fundName,
        startDate,
        endDate,
        performanceRatePercent,
        headOfficeTotal,
      });
      setDryRun(res);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Dry run failed');
    } finally {
      setDryRunLoading(false);
    }
  };

  const handleCommit = async () => {
    setCommitResult(null);
    setError('');
    setCommitLoading(true);
    try {
      const res = await commitEpochValuation({
        fundName,
        startDate,
        endDate,
        performanceRatePercent,
        headOfficeTotal,
      });
      setCommitResult(res);
      // Optional: redirect after success
      setTimeout(() => {
        // Could redirect to reports or batch details
        // navigate('/admin/batch-details'); 
      }, 2000);
    } catch (e) {
      const errorMsg = e?.response?.data?.message || e.message || 'Commit failed';
      setError(errorMsg);
      console.error('Commit error:', e);
    } finally {
      setCommitLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      <Topbar subtitle="Distribution Center" />

      <Container fluid style={{ padding: '2rem 1rem', maxWidth: 1100 }}>
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '0.5rem',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
            padding: '2rem',
          }}
        >
          <h2 style={{ color: '#00005b', fontWeight: 900, marginBottom: '0.25rem' }}>
            Monthly Performance Trigger
          </h2>
          <div style={{ color: '#666', marginBottom: '1.5rem' }}>
            Dry-run the epoch valuation, reconcile, then commit to lock hashes.
          </div>

          {error ? (
            <Alert variant="danger" onClose={() => setError('')} dismissible>
              {error}
            </Alert>
          ) : null}

          <Form>
            <Row className="g-3">
              <Col xs={12} md={6}>
                <Form.Group>
                  <Form.Label style={{ fontWeight: 700, color: '#00005b' }}>Fund</Form.Label>
                  <Form.Select
                    value={fundName}
                    onChange={(e) => setFundName(e.target.value)}
                    disabled={loadingFunds}
                  >
                    <option value="">Select a fund…</option>
                    {funds.map((f) => (
                      <option key={f.fund_name} value={f.fund_name}>
                        {f.fund_name}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Text muted>{loadingFunds ? 'Loading funds…' : 'Select any core fund created via batch upload.'}</Form.Text>
                </Form.Group>
              </Col>

              <Col xs={12} md={3}>
                <Form.Group>
                  <Form.Label style={{ fontWeight: 700, color: '#00005b' }}>Start Date</Form.Label>
                  <Form.Control type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </Form.Group>
              </Col>

              <Col xs={12} md={3}>
                <Form.Group>
                  <Form.Label style={{ fontWeight: 700, color: '#00005b' }}>End Date</Form.Label>
                  <Form.Control type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </Form.Group>
              </Col>

              <Col xs={12} md={3}>
                <Form.Group>
                  <Form.Label style={{ fontWeight: 700, color: '#00005b' }}>Performance Rate (%)</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.0001"
                    placeholder="e.g. 5"
                    value={performanceRatePercent}
                    onChange={(e) => setPerformanceRatePercent(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col xs={12} md={3}>
                <Form.Group>
                  <Form.Label style={{ fontWeight: 700, color: '#00005b' }}>Head Office Total</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    placeholder="e.g. 123456.78"
                    value={headOfficeTotal}
                    onChange={(e) => setHeadOfficeTotal(e.target.value)}
                  />
                </Form.Group>
              </Col>

              <Col xs={12} md={6} className="d-flex align-items-end gap-2">
                <Button
                  variant="primary"
                  onClick={handleDryRun}
                  disabled={!canDryRun || dryRunLoading || commitLoading}
                  style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 800 }}
                >
                  {dryRunLoading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" /> Dry Running…
                    </>
                  ) : (
                    'Dry Run'
                  )}
                </Button>

                <Button
                  variant="success"
                  onClick={handleCommit}
                  disabled={!canCommit}
                  style={{ fontWeight: 800 }}
                  title={canCommit ? 'Reconciliation verified. Ready to commit.' : 'Run Dry Run first and ensure reconciliation passes ($0.01 tolerance)'}
                >
                  {commitLoading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" /> Committing…
                    </>
                  ) : (
                    'Confirm & Commit'
                  )}
                </Button>
              </Col>
            </Row>
          </Form>

          {/* Dry run preview */}
          {dryRun?.data ? (
            <div
              style={{
                marginTop: '1.5rem',
                padding: '1.25rem',
                borderRadius: '0.5rem',
                border: `2px solid ${isMismatch ? '#dc3545' : '#28a745'}`,
                background: isMismatch ? '#fff5f5' : '#f3fff6',
              }}
            >
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div style={{ fontWeight: 900, color: '#00005b' }}>Dry Run Result</div>
                <Badge bg={isMismatch ? 'danger' : 'success'}>
                  {isMismatch ? 'Mismatch' : 'Reconciled'}
                </Badge>
              </div>
              <Row>
                <Col xs={12} md={4} className="mb-2">
                  <div style={{ color: '#666', fontSize: 12 }}>Reconciliation Total (AUM + Profit + Withdrawals)</div>
                  <div style={{ fontWeight: 900, color: '#00005b', fontSize: 18 }}>
                    {formatCurrency(dryRun.data.calculated_total)}
                  </div>
                </Col>
                <Col xs={12} md={4} className="mb-2">
                  <div style={{ color: '#666', fontSize: 12 }}>Head Office Total</div>
                  <div style={{ fontWeight: 900, color: '#00005b', fontSize: 18 }}>
                    {formatCurrency(Number(headOfficeTotal))}
                  </div>
                </Col>
                <Col xs={12} md={4} className="mb-2">
                  <div style={{ color: '#666', fontSize: 12 }}>Difference</div>
                  <div
                    style={{
                      fontWeight: 900,
                      fontSize: 18,
                      color: isMismatch ? '#dc3545' : '#28a745',
                    }}
                  >
                    {formatCurrency(diff || 0)}
                  </div>
                </Col>
              </Row>
              <div style={{ color: '#666', fontSize: 12, marginTop: 8 }}>
                <div>Months Detected: <strong>{dryRun.data.months_detected}</strong></div>
                <div>Period Days: <strong>{dryRun.data.period_days}</strong></div>
                <div>Total Principal (before withdrawals): <strong>{formatCurrency(dryRun.data.total_open_capital)}</strong></div>
                <div>Withdrawals (period): <strong>{formatCurrency(dryRun.data.withdrawals_applied)}</strong></div>
                <div>Expected Closing AUM (AUM + Profit): <strong>{formatCurrency(dryRun.data.expected_closing_aum ?? dryRun.data.current_aum)}</strong></div>
                <div>Current AUM (after withdrawals, before this period's profit): <strong>{formatCurrency(dryRun.data.current_aum ?? dryRun.data.total_active_capital)}</strong></div>
                <div>
                  Investor rows: <strong>{dryRun.data.investor_rows}</strong> · Total profit (period):{' '}
                  <strong>{formatCurrency(dryRun.data.total_profit)}</strong> · Total capital:{' '}
                  <strong>{formatCurrency(dryRun.data.total_capital)}</strong>
                </div>
                {dryRun.data.calculation ? (
                  <div style={{ marginTop: 6, fontSize: 12 }}>
                    <div style={{ fontWeight: 700 }}>Calculation</div>
                    <div>{dryRun.data.calculation.formula}</div>
                    <div>
                      Total active capital: <strong>{formatCurrency(dryRun.data.calculation.total_active_capital)}</strong>
                    </div>
                    <div>
                      Months detected: <strong>{dryRun.data.calculation.months_detected}</strong>
                    </div>
                    <div>
                      Profit: <strong>{formatCurrency(dryRun.data.calculation.total_profit)}</strong>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Batch breakdown */}
              {Array.isArray(dryRun.data.batch_breakdown) && dryRun.data.batch_breakdown.length ? (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 900, color: '#00005b', marginBottom: 8 }}>
                    Batch Breakdown (Profit Allocation)
                  </div>
                  <div style={{ border: '1px solid #e0e0e0', borderRadius: 8, overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead style={{ background: '#e6e6f0' }}>
                        <tr>
                          <th style={{ padding: 10, textAlign: 'left', color: '#00005b' }}>Batch</th>
                          <th style={{ padding: 10, textAlign: 'right', color: '#00005b' }}>Capital</th>
                          <th style={{ padding: 10, textAlign: 'right', color: '#00005b' }}>Profit</th>
                          <th style={{ padding: 10, textAlign: 'right', color: '#00005b' }}>Rows</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dryRun.data.batch_breakdown.map((b) => (
                          <tr key={b.batch_id} style={{ borderTop: '1px solid #eee' }}>
                            <td style={{ padding: 10 }}>
                              <div style={{ fontWeight: 800, color: '#333' }}>{b.batch_name}</div>
                              <div style={{ fontSize: 12, color: '#666' }}>
                                {b.certificate_number || 'N/A'} · Batch #{b.batch_id}
                              </div>
                            </td>
                            <td style={{ padding: 10, textAlign: 'right', fontWeight: 700, color: '#00005b' }}>
                              {formatCurrency(b.total_capital)}
                            </td>
                            <td style={{ padding: 10, textAlign: 'right', fontWeight: 900, color: '#28a745' }}>
                              {formatCurrency(b.total_profit)}
                            </td>
                            <td style={{ padding: 10, textAlign: 'right', color: '#666' }}>{b.investor_rows}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {Array.isArray(dryRun.data.investor_breakdown) && dryRun.data.investor_breakdown.length ? (
                <div style={{ marginTop: 12 }}>
                  <div style={{ fontWeight: 900, color: '#00005b', marginBottom: 8 }}>
                    Investor Breakdown (Weighted Capital & Profit)
                  </div>
                  <div style={{ border: '1px solid #e0e0e0', borderRadius: 8, overflow: 'hidden' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <thead style={{ background: '#e6e6f0' }}>
                        <tr>
                          <th style={{ padding: 10, textAlign: 'left', color: '#00005b' }}>Investor</th>
                          <th style={{ padding: 10, textAlign: 'right', color: '#00005b' }}>Weighted Capital</th>
                          <th style={{ padding: 10, textAlign: 'right', color: '#00005b' }}>Profit %</th>
                          <th style={{ padding: 10, textAlign: 'right', color: '#00005b' }}>Profit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dryRun.data.investor_breakdown.map((i) => (
                          <tr key={i.internal_client_code} style={{ borderTop: '1px solid #eee' }}>
                            <td style={{ padding: 10 }}>
                              <div style={{ fontWeight: 800, color: '#333' }}>{i.internal_client_code}</div>
                            </td>
                            <td style={{ padding: 10, textAlign: 'right', fontWeight: 700, color: '#00005b' }}>
                              {formatCurrency(i.weighted_capital)}
                            </td>
                            <td style={{ padding: 10, textAlign: 'right', color: '#666' }}>
                              {i.profit_share.toFixed(2)}%
                            </td>
                            <td style={{ padding: 10, textAlign: 'right', fontWeight: 900, color: '#28a745' }}>
                              {formatCurrency(i.profit)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
              {isMismatch ? (
                <Alert variant="danger" className="mt-3 mb-0">
                  ⚠️ Reconciliation failed. Difference (${formatCurrency(diff)}) exceeds $0.01 tolerance. Adjust Head Office Total or verify inputs before committing.
                </Alert>
              ) : null}
            </div>
          ) : null}

          {commitResult?.data ? (
            <Alert variant="success" className="mt-3">
              <div style={{ fontWeight: 900, marginBottom: 8 }}>✓ Epoch Valuation Committed Successfully</div>
              <div style={{ fontSize: 12, color: '#666' }}>
                <strong>Fund:</strong> {commitResult.data.core_fund_name} | 
                <strong> Investors Processed:</strong> {commitResult.data.investors_processed} | 
                <strong> Period Total:</strong> {formatCurrency(commitResult.data.ledger_total_end_balance)}
              </div>
              {commitResult.data.batches_updated?.length ? (
                <div style={{ marginTop: 8, fontSize: 12 }}>
                  <strong>Batches Updated:</strong> {commitResult.data.batches_updated.map(b => `${b.batch_id} (${b.status})`).join(', ')}
                </div>
              ) : null}
            </Alert>
          ) : null}
        </div>
      </Container>
    </div>
  );
}

