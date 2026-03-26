import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Modal, Spinner, Table } from 'react-bootstrap';
import { Eye, Download } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { getInvestorStatementData } from '../services/reportService';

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

export default function InvestorStatementModal({
  show,
  onHide,
  investorRow, // { internal_client_code, investor_name, start_balance, deposits, withdrawals, pro_rata_profit, end_balance }
  period, // { epoch_start, epoch_end, fund_name }
}) {
  const printRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [auditHash, setAuditHash] = useState('');

  const internalCode = investorRow?.internal_client_code || '';
  const investorName = investorRow?.investor_name || 'Unknown';

  // Derive the “transactions that led to closing balance” for the selected period
  const transactions = useMemo(() => {
    if (!investorRow) return [];
    const tx = [];
    const epochEnd = period?.epoch_end;
    const fund = period?.fund_name ? ` (${period.fund_name})` : '';

    const deposits = Number(investorRow.deposits || 0);
    const withdrawals = Number(investorRow.withdrawals || 0);
    const profit = Number(investorRow.pro_rata_profit || 0);

    if (deposits) tx.push({ date: epochEnd, description: `Deposits${fund}`, amount: deposits });
    if (withdrawals) tx.push({ date: epochEnd, description: `Withdrawals${fund}`, amount: -withdrawals });
    tx.push({ date: epochEnd, description: `Pro‑rata Profit${fund}`, amount: profit });
    return tx;
  }, [investorRow, period?.epoch_end, period?.fund_name]);

  // Load the audit hash for this specific period (backend filters by ?period=<epoch_end>)
  useEffect(() => {
    const run = async () => {
      if (!show || !internalCode || !period?.epoch_end) return;
      setError('');
      setAuditHash('');
      setLoading(true);
      try {
        const res = await getInvestorStatementData(internalCode, { period: period.epoch_end });
        const payload = res?.data || res;
        const periods = payload?.periods || [];
        const p = periods[0];
        setAuditHash(p?.current_hash || payload?.latest_audit_hash || '');
      } catch (e) {
        setError(e?.response?.data?.message || e.message || 'Failed to load statement data');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [show, internalCode, period?.epoch_end]);

  const generateInvestorPDF = async () => {
    if (!printRef.current) return;
    setDownloading(true);
    setError('');
    try {
      const canvas = await html2canvas(printRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const imgData = canvas.toDataURL('image/png');

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pageWidth;
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      let y = 0;
      pdf.addImage(imgData, 'PNG', 0, y, imgWidth, imgHeight);

      // If content overflows one page, add more pages
      let heightLeft = imgHeight - pageHeight;
      while (heightLeft > 0) {
        pdf.addPage();
        y = -(imgHeight - heightLeft);
        pdf.addImage(imgData, 'PNG', 0, y, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const fname = `Statement_${internalCode}_${(period?.epoch_end || '').slice(0, 10) || 'period'}.pdf`;
      pdf.save(fname);
    } catch (e) {
      setError(e?.message || 'Failed to generate PDF');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton style={{ backgroundColor: '#f8f9fa', borderBottom: '2px solid #00005b' }}>
        <Modal.Title style={{ color: '#00005b', fontWeight: 900 }}>
          Investment Statement — {investorName} ({internalCode})
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{ maxHeight: '70vh', overflowY: 'auto' }}>
        {error ? (
          <Alert variant="danger" onClose={() => setError('')} dismissible>
            {error}
          </Alert>
        ) : null}

        {loading ? (
          <div style={{ padding: '1.5rem', textAlign: 'center' }}>
            <Spinner animation="border" style={{ color: '#00005b' }} />
          </div>
        ) : null}

        {/* Printable area */}
        <div ref={printRef} style={{ background: 'white', padding: 16, border: '1px solid #e6e6f0', borderRadius: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#00005b' }}>AIB-AXYS Africa</div>
            <div style={{ fontSize: 12, color: '#666' }}>{new Date().toLocaleDateString()}</div>
          </div>
          <div style={{ marginTop: 4, color: '#00005b', fontWeight: 900 }}>Investment Statement</div>
          <div style={{ marginTop: 6, fontSize: 12, color: '#666' }}>
            Period: {fmtDate(period?.epoch_start)} → {fmtDate(period?.epoch_end)} {period?.fund_name ? `• Fund: ${period.fund_name}` : ''}
          </div>

          <div style={{ marginTop: 16, display: 'grid', gap: 12, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div style={{ background: '#f5f7fa', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 12, color: '#666' }}>Opening Balance</div>
              <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(investorRow?.start_balance)}</div>
            </div>
            <div style={{ background: '#f5f7fa', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 12, color: '#666' }}>Pro‑rata Profit</div>
              <div style={{ fontWeight: 900, color: '#28a745' }}>{formatCurrency(investorRow?.pro_rata_profit)}</div>
            </div>
            <div style={{ background: '#f5f7fa', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 12, color: '#666' }}>Closing Balance</div>
              <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(investorRow?.end_balance)}</div>
            </div>
          </div>

          <div style={{ marginTop: 16, fontWeight: 900, color: '#00005b' }}>Transactions</div>
          <div style={{ overflowX: 'auto', marginTop: 8 }}>
            <Table size="sm" bordered hover>
              <thead style={{ backgroundColor: '#e6e6f0' }}>
                <tr>
                  <th style={{ color: '#00005b', fontWeight: 900 }}>Date</th>
                  <th style={{ color: '#00005b', fontWeight: 900 }}>Description</th>
                  <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length ? (
                  transactions.map((t, idx) => (
                    <tr key={idx}>
                      <td style={{ fontSize: 12 }}>{fmtDate(t.date)}</td>
                      <td style={{ fontWeight: 700 }}>{t.description}</td>
                      <td style={{ textAlign: 'right', fontWeight: 900, color: t.amount >= 0 ? '#28a745' : '#dc3545' }}>
                        {formatCurrency(t.amount)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} style={{ color: '#666' }}>
                      No transactions found for this period.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>

          <div style={{ marginTop: 12, fontSize: 12, color: '#666' }}>
            Audit Hash (latest):{' '}
            <span style={{ fontFamily: 'monospace', color: '#000', fontWeight: 800 }}>
              {auditHash || '—'}
            </span>
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer style={{ backgroundColor: '#f8f9fa' }}>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
        <Button
          variant="primary"
          onClick={generateInvestorPDF}
          disabled={!investorRow || downloading}
          style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 900 }}
        >
          {downloading ? (
            <>
              <Spinner size="sm" animation="border" className="me-2" />
              Generating…
            </>
          ) : (
            <>
              <Download size={16} className="me-2" style={{ display: 'inline' }} />
              Download PDF
            </>
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

// Convenience action button (optional helper)
export function ViewStatementButton({ onClick }) {
  return (
    <Button
      size="sm"
      variant="link"
      title="View Statement"
      onClick={onClick}
      style={{
        color: '#0066cc',
        textDecoration: 'none',
        fontWeight: '600',
        padding: '0.25rem 0.5rem',
      }}
    >
      <Eye size={16} />
    </Button>
  );
}

