import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Modal, Spinner, Table } from 'react-bootstrap';
import { downloadReportPDF, getReportDetail } from '../services/reportService';
import InvestorStatementModal from './InvestorStatementModal';
import { Eye } from 'lucide-react';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const fmtDate = (iso) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString();
  } catch {
    return String(iso);
  }
};

export default function ReportDetail({ show, valuationRunId, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [showStatement, setShowStatement] = useState(false);
  const [statementRow, setStatementRow] = useState(null);

  // Clear stale selection immediately when changing runs
  useEffect(() => {
    if (!show) return;
    setError('');
    setReport(null);
  }, [show, valuationRunId]);

  useEffect(() => {
    const run = async () => {
      if (!show || !valuationRunId) return;
      setLoading(true);
      setError('');
      try {
        const res = await getReportDetail(valuationRunId);
        setReport(res?.data || null);
      } catch (e) {
        setError(e?.response?.data?.message || e?.response?.data?.error || e.message || 'Failed to load report');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [show, valuationRunId]);

  const summary = report?.summary || {};
  const reconciliation = summary?.reconciliation || {};
  const investorRows = report?.investor_breakdown || [];

  const reconOk = useMemo(() => {
    const diff = Number(reconciliation?.difference || 0);
    return Math.abs(diff) <= 0.05;
  }, [reconciliation?.difference]);

  return (
    <Modal show={show} onHide={onClose} size="xl" centered backdrop="static">
      <Modal.Header closeButton style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #00005b' }}>
        <Modal.Title style={{ color: '#00005b', fontWeight: 900 }}>
          Report: {report?.fund_name || '—'} ({fmtDate(report?.epoch_start)} → {fmtDate(report?.epoch_end)})
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
        {error && (
          <Alert variant="danger" onClose={() => setError('')} dismissible>
            {error}
          </Alert>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <Spinner animation="border" role="status" style={{ color: '#00005b' }} />
          </div>
        ) : report ? (
          <>
            <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginBottom: 16 }}>
              <div style={{ background: '#fff', borderRadius: 8, padding: 12, border: '1px solid #e6e6f0' }}>
                <div style={{ fontSize: 12, color: '#666' }}>Fund</div>
                <div style={{ fontWeight: 900, color: '#00005b' }}>{report.fund_name}</div>
              </div>
              <div style={{ background: '#fff', borderRadius: 8, padding: 12, border: '1px solid #e6e6f0' }}>
                <div style={{ fontSize: 12, color: '#666' }}>Performance Rate</div>
                <div style={{ fontWeight: 900, color: '#00005b' }}>{Number(report.performance_rate_percent || 0).toFixed(2)}%</div>
              </div>
              <div style={{ background: '#fff', borderRadius: 8, padding: 12, border: '1px solid #e6e6f0' }}>
                <div style={{ fontSize: 12, color: '#666' }}>Status</div>
                <div style={{ fontWeight: 900, color: report.status === 'Committed' ? '#28a745' : '#dc3545' }}>{report.status}</div>
              </div>
            </div>

            <div style={{ background: '#fff', borderRadius: 8, padding: 12, border: '1px solid #e6e6f0', marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
                <div style={{ color: '#00005b', fontWeight: 900, fontSize: 16 }}>Financial Summary</div>
                <div
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: reconOk ? '#d4edda' : '#f8d7da',
                    color: reconOk ? '#155724' : '#721c24',
                    fontWeight: 800,
                    fontSize: 12,
                  }}
                  title="Local (EpochLedger closing AUM) vs Head Office Total"
                >
                  Reconciliation: {reconOk ? 'OK' : 'Mismatch'}
                </div>
              </div>

              <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                <div>
                  <div style={{ fontSize: 12, color: '#666' }}>Total Opening Capital</div>
                  <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(summary.total_opening_capital)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#666' }}>Total Deposits</div>
                  <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(summary.total_deposits)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#666' }}>Total Withdrawals</div>
                  <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(summary.total_withdrawals)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#666' }}>Total Profit Distributed</div>
                  <div style={{ fontWeight: 900, color: '#28a745' }}>{formatCurrency(summary.total_profit_distributed)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#666' }}>Closing AUM (Local)</div>
                  <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(summary.total_closing_aum)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 12, color: '#666' }}>Head Office Total</div>
                  <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(reconciliation.head_office_total)}</div>
                </div>
              </div>
            </div>

            <div style={{ background: '#fff', borderRadius: 8, padding: 12, border: '1px solid #e6e6f0' }}>
              <div style={{ color: '#00005b', fontWeight: 900, fontSize: 16, marginBottom: 8 }}>
                Investor Breakdown ({summary.investor_count || investorRows.length})
              </div>
              <div style={{ overflowX: 'auto' }}>
                <Table striped bordered hover size="sm">
                  <thead style={{ backgroundColor: '#e6e6f0' }}>
                    <tr>
                      <th style={{ color: '#00005b', fontWeight: 900 }}>Client Code</th>
                      <th style={{ color: '#00005b', fontWeight: 900 }}>Investor</th>
                      <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'right' }}>Opening</th>
                      <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'right' }}>Deposits</th>
                      <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'right' }}>Withdrawals</th>
                      <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'right' }}>Pro‑rata Profit</th>
                      <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'right' }}>New Balance</th>
                      <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'center' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {investorRows.map((row) => (
                      <tr key={row.internal_client_code}>
                        <td style={{ fontWeight: 800 }}>{row.internal_client_code}</td>
                        <td style={{ fontWeight: 600 }}>{row.investor_name || 'Unknown'}</td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{formatCurrency(row.start_balance)}</td>
                        <td style={{ textAlign: 'right' }}>{formatCurrency(row.deposits)}</td>
                        <td style={{ textAlign: 'right' }}>{formatCurrency(row.withdrawals)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 900, color: '#28a745' }}>{formatCurrency(row.pro_rata_profit)}</td>
                        <td style={{ textAlign: 'right', fontWeight: 900, color: '#00005b' }}>{formatCurrency(row.end_balance)}</td>
                        <td style={{ textAlign: 'center' }}>
                          <Button
                            variant="link"
                            size="sm"
                            title="View Statement"
                            onClick={() => {
                              setStatementRow(row);
                              setShowStatement(true);
                            }}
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
              </div>
            </div>
          </>
        ) : (
          <Alert variant="info">Select a report to view details.</Alert>
        )}
      </Modal.Body>
      <Modal.Footer style={{ backgroundColor: '#f8f9fa' }}>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button
          variant="success"
          disabled={!valuationRunId || downloading}
          onClick={async () => {
            setDownloading(true);
            setError('');
            try {
              await downloadReportPDF(valuationRunId);
            } catch (e) {
              setError(e?.response?.data?.message || e?.response?.data?.error || e.message || 'Failed to export PDF');
            } finally {
              setDownloading(false);
            }
          }}
        >
          {downloading ? 'Exporting…' : 'Export to PDF'}
        </Button>
      </Modal.Footer>

      <InvestorStatementModal
        show={showStatement}
        onHide={() => {
          setShowStatement(false);
          setStatementRow(null);
        }}
        investorRow={statementRow}
        period={{
          epoch_start: report?.epoch_start,
          epoch_end: report?.epoch_end,
          fund_name: report?.fund_name,
        }}
      />
    </Modal>
  );
}

