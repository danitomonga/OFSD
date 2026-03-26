import React, { useMemo } from 'react';
import { Alert, Button, Table } from 'react-bootstrap';
import type { EpochLedgerRow } from '../services/valuationService';

type Props = {
  clientCode: string;
  rows: EpochLedgerRow[];
  error?: string;
};

function formatCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function formatPeriod(startIso: string, endIso: string) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const fmt = (d: Date) =>
    d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  return `${fmt(start)} → ${fmt(end)}`;
}

export const StatementTable: React.FC<Props> = ({ clientCode, rows, error }) => {
  const totals = useMemo(() => {
    const opening = rows.length ? rows[0].opening : 0;
    const profit = rows.reduce((sum, r) => sum + (r.profit || 0), 0);
    const closing = rows.length ? rows[rows.length - 1].closing : 0;
    return { opening, profit, closing };
  }, [rows]);

  const handleDownloadPdf = () => {
    // No PDF lib installed; use browser "Print to PDF" with a clean statement layout.
    const w = window.open('', '_blank', 'noopener,noreferrer');
    if (!w) return;

    const htmlRows = rows
      .map(
        (r) => `
        <tr>
          <td>${formatPeriod(r.epoch_start, r.epoch_end)}</td>
          <td style="text-align:right">${formatCurrency(r.opening)}</td>
          <td style="text-align:right">${formatCurrency(r.profit)}</td>
          <td style="text-align:right">${formatCurrency(r.closing)}</td>
        </tr>
      `
      )
      .join('');

    w.document.write(`
      <html>
        <head>
          <title>Investor Statement - ${clientCode}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
            h1 { margin: 0 0 6px; font-size: 18px; }
            .meta { margin: 0 0 18px; color: #444; font-size: 12px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 10px; font-size: 12px; }
            th { background: #f4f6ff; text-align: left; }
            tfoot td { font-weight: 700; background: #fafafa; }
            .right { text-align: right; }
          </style>
        </head>
        <body>
          <h1>Investor Statement</h1>
          <p class="meta">Client Code: <strong>${clientCode}</strong> · Generated: ${new Date().toLocaleString()}</p>
          <table>
            <thead>
              <tr>
                <th>Period</th>
                <th class="right">Opening</th>
                <th class="right">Profit</th>
                <th class="right">Closing</th>
              </tr>
            </thead>
            <tbody>
              ${htmlRows}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td class="right">${formatCurrency(totals.opening)}</td>
                <td class="right">${formatCurrency(totals.profit)}</td>
                <td class="right">${formatCurrency(totals.closing)}</td>
              </tr>
            </tfoot>
          </table>
          <script>
            window.onload = () => { window.print(); };
          </script>
        </body>
      </html>
    `);
    w.document.close();
  };

  if (error) {
    return <Alert variant="danger">{error}</Alert>;
  }

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <div style={{ fontWeight: 800, color: '#00005b' }}>Statement</div>
          <div style={{ color: '#666', fontSize: 12 }}>Client: {clientCode}</div>
        </div>
        <Button variant="outline-primary" onClick={handleDownloadPdf} disabled={!rows.length}>
          Download PDF
        </Button>
      </div>

      <Table hover responsive style={{ margin: 0 }}>
        <thead style={{ backgroundColor: '#e6e6f0' }}>
          <tr>
            <th style={{ color: '#00005b', fontWeight: 800, padding: '1rem' }}>Period</th>
            <th style={{ color: '#00005b', fontWeight: 800, padding: '1rem', textAlign: 'right' }}>
              Opening
            </th>
            <th style={{ color: '#00005b', fontWeight: 800, padding: '1rem', textAlign: 'right' }}>
              Profit
            </th>
            <th style={{ color: '#00005b', fontWeight: 800, padding: '1rem', textAlign: 'right' }}>
              Closing
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} style={{ borderBottom: '1px solid #e0e0e0' }}>
              <td style={{ padding: '1rem', color: '#333' }}>{formatPeriod(r.epoch_start, r.epoch_end)}</td>
              <td style={{ padding: '1rem', color: '#00005b', fontWeight: 700, textAlign: 'right' }}>
                {formatCurrency(r.opening)}
              </td>
              <td style={{ padding: '1rem', color: '#28a745', fontWeight: 700, textAlign: 'right' }}>
                {formatCurrency(r.profit)}
              </td>
              <td style={{ padding: '1rem', color: '#00005b', fontWeight: 800, textAlign: 'right' }}>
                {formatCurrency(r.closing)}
              </td>
            </tr>
          ))}
          {!rows.length ? (
            <tr>
              <td colSpan={4} style={{ padding: '2rem', textAlign: 'center', color: '#999' }}>
                No ledger entries yet. Run a valuation epoch first.
              </td>
            </tr>
          ) : null}
        </tbody>
      </Table>
    </div>
  );
};

