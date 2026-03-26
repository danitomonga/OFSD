import React, { useEffect, useState } from 'react';
import { Alert, Button, Container, Form, Modal, Spinner, Table } from 'react-bootstrap';
import { Eye, Download } from 'lucide-react';
import Topbar from '../components/Topbar';
import { getInvestorProfile, getInvestorsRegistry, updateInvestorProfile } from '../services/adminService';
import { generateInvestorStatementPDF } from '../services/reportService';

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function InvestorProfileModal({ show, onHide, clientCode }) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [profile, setProfile] = useState(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!show || !clientCode) return;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getInvestorProfile(clientCode);
        setProfile(res.data);
        setName(res.data.investor_name || '');
        setEmail(res.data.investor_email || '');
        setPhone(res.data.investor_phone || '');
      } catch (e) {
        setError(e?.response?.data?.message || e.message || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    })();
  }, [show, clientCode]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await updateInvestorProfile(clientCode, {
        investor_name: name,
        investor_email: email,
        investor_phone: phone,
      });
      const res = await getInvestorProfile(clientCode);
      setProfile(res.data);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadStatement = async () => {
    setDownloading(true);
    setError('');
    try {
      await generateInvestorStatementPDF(clientCode);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to generate statement');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title style={{ color: '#00005b', fontWeight: 900 }}>Investor Profile</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error ? <Alert variant="danger">{error}</Alert> : null}
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <Spinner animation="border" style={{ color: '#00005b' }} />
          </div>
        ) : profile ? (
          <>
            <div style={{ color: '#666', fontSize: 12, marginBottom: 8 }}>
              Client Code: <strong>{profile.client_code}</strong>
            </div>

            <Form className="mb-3">
              <div className="row g-3">
                <div className="col-md-4">
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Name</Form.Label>
                  <Form.Control value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="col-md-4">
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Email</Form.Label>
                  <Form.Control value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="col-md-4">
                  <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Phone</Form.Label>
                  <Form.Control value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>
              <div className="mt-3">
                <Button
                  onClick={save}
                  disabled={saving}
                  style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 900 }}
                >
                  {saving ? <Spinner size="sm" animation="border" className="me-2" /> : null}
                  Save Changes
                </Button>
              </div>
            </Form>

            <div className="row g-3 mb-3">
              <div className="col-md-4">
                <div style={{ color: '#666', fontSize: 12 }}>Total Deposited</div>
                <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(profile.total_deposited)}</div>
              </div>
              <div className="col-md-4">
                <div style={{ color: '#666', fontSize: 12 }}>Total Profit</div>
                <div style={{ fontWeight: 900, color: '#28a745' }}>{formatCurrency(profile.total_profit)}</div>
              </div>
              <div className="col-md-4">
                <div style={{ color: '#666', fontSize: 12 }}>Current Value</div>
                <div style={{ fontWeight: 900, color: '#00005b' }}>{formatCurrency(profile.current_value)}</div>
              </div>
            </div>

            <div style={{ fontWeight: 900, color: '#00005b', marginBottom: 8 }}>Investment History</div>
            <Table hover responsive>
              <thead style={{ backgroundColor: '#e6e6f0' }}>
                <tr>
                  <th style={{ color: '#00005b', fontWeight: 900 }}>Batch</th>
                  <th style={{ color: '#00005b', fontWeight: 900 }}>Fund</th>
                  <th style={{ color: '#00005b', fontWeight: 900, textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {profile.investments.map((inv) => (
                  <tr key={inv.id}>
                    <td>{inv.batch_id}</td>
                    <td>{inv.fund_name}</td>
                    <td style={{ textAlign: 'right', fontWeight: 800 }}>{formatCurrency(inv.amount_deposited)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        ) : null}
      </Modal.Body>
      <Modal.Footer style={{ backgroundColor: '#f8f9fa', borderTop: '1px solid #eee' }}>
        <Button
          variant="secondary"
          onClick={onHide}
        >
          Close
        </Button>
        <Button
          variant="success"
          onClick={handleDownloadStatement}
          disabled={downloading}
          style={{ fontWeight: 700 }}
        >
          {downloading ? (
            <>
              <Spinner size="sm" animation="border" className="me-2" />
              Generating...
            </>
          ) : (
            <>
              <Download size={16} className="me-2" style={{ display: 'inline' }} />
              Download Statement
            </>
          )}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default function InvestorRegistry() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rows, setRows] = useState([]);
  const [selectedCode, setSelectedCode] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getInvestorsRegistry();
      setRows(res.data || []);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to load investors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      <Topbar subtitle="Investor Registry" />
      <Container fluid style={{ padding: '2rem 1rem', maxWidth: 1400 }}>
        <div style={{ backgroundColor: 'white', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ padding: '1.5rem', borderBottom: '1px solid #eee' }}>
            <div style={{ fontSize: 20, fontWeight: 900, color: '#00005b' }}>All Investors</div>
            <div style={{ color: '#666', fontSize: 13 }}>
              Global view across all batches (keyed by internal client code).
            </div>
          </div>

          {error ? (
            <Alert variant="danger" className="m-3" onClose={() => setError('')} dismissible>
              {error}
            </Alert>
          ) : null}

          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <Spinner animation="border" style={{ color: '#00005b' }} />
            </div>
          ) : (
            <Table hover responsive style={{ margin: 0 }}>
              <thead style={{ backgroundColor: '#e6e6f0' }}>
                <tr>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Client Code</th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Name</th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem', textAlign: 'right' }}>
                    Total Deposited
                  </th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem', textAlign: 'center' }}>
                    Batches
                  </th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.client_code}>
                    <td style={{ padding: '1rem', fontFamily: 'monospace' }}>{r.client_code}</td>
                    <td style={{ padding: '1rem', fontWeight: 800 }}>{r.investor_name}</td>
                    <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 900, color: '#00005b' }}>
                      {formatCurrency(r.total_deposited)}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>{r.batches_count}</td>
                    <td style={{ padding: '1rem' }}>
                      <div className="d-flex align-items-center gap-2">
                        <Button
                          variant="link"
                          size="sm"
                          title="View details"
                          onClick={() => setSelectedCode(r.client_code)}
                          style={{
                            color: '#0066cc',
                            textDecoration: 'none',
                            fontWeight: '600',
                            padding: '0.25rem 0.5rem',
                          }}
                        >
                          <Eye size={16} />
                        </Button>
                        <Button
                          variant="link"
                          size="sm"
                          title="Download statement"
                          onClick={() => generateInvestorStatementPDF(r.client_code)}
                          style={{
                            color: '#28a745',
                            textDecoration: 'none',
                            fontWeight: '600',
                            padding: '0.25rem 0.5rem',
                          }}
                        >
                          <Download size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </Container>

      <InvestorProfileModal
        show={!!selectedCode}
        onHide={() => setSelectedCode(null)}
        clientCode={selectedCode}
      />
    </div>
  );
}

