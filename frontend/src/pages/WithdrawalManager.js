import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Container, Form, Modal, Spinner, Table } from 'react-bootstrap';
import Topbar from '../components/Topbar';
import { createWithdrawal, listWithdrawals, updateWithdrawal, uploadWithdrawals } from '../services/adminService';
import { listFunds } from '../services/valuationService';

function formatCurrency(value) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

function CreateWithdrawalModal({ show, onHide, onCreated, coreFunds }) {
  const [clientId, setClientId] = useState('');
  const [fundId, setFundId] = useState('');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const reset = () => {
    setClientId('');
    setFundId('');
    setAmount('');
    setError('');
  };

  useEffect(() => {
    if (!show) reset();
  }, [show]);

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      await createWithdrawal({
        client_id: clientId.trim(),
        fund_id: Number(fundId),
        amount: Number(amount),
        status: 'Pending',
      });
      onHide();
      onCreated();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to create withdrawal');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title style={{ color: '#00005b', fontWeight: 900 }}>New Withdrawal</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error ? <Alert variant="danger">{error}</Alert> : null}
        <Form.Group className="mb-3">
          <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Client Code</Form.Label>
          <Form.Control value={clientId} onChange={(e) => setClientId(e.target.value)} placeholder="e.g. AXIOM-001" />
        </Form.Group>
        <Form.Group className="mb-3">
          <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Fund</Form.Label>
          <Form.Select value={fundId} onChange={(e) => setFundId(e.target.value)}>
            <option value="">Select…</option>
            {coreFunds.map((f) => (
              <option key={f.id} value={f.id}>
                {f.fund_name}
              </option>
            ))}
          </Form.Select>
        </Form.Group>
        <Form.Group>
          <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>Amount (USD)</Form.Label>
          <Form.Control type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Form.Group>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onHide} disabled={saving}>
          Cancel
        </Button>
        <Button
          onClick={submit}
          disabled={saving || !clientId.trim() || !fundId || !amount}
          style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 900 }}
        >
          {saving ? <Spinner size="sm" animation="border" className="me-2" /> : null}
          Create
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

function UploadWithdrawalsModal({ show, onHide, onUploaded }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!show) {
      setFile(null);
      setError('');
      setSuccess('');
    }
  }, [show]);

  const submit = async () => {
    setUploading(true);
    setError('');
    setSuccess('');
    try {
      if (!file) {
        setError('Please select a file to upload');
        return;
      }
      const res = await uploadWithdrawals(file);
      setSuccess(res.message || 'Upload successful');
      onUploaded();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title style={{ color: '#00005b', fontWeight: 900 }}>Upload Withdrawals</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error ? <Alert variant="danger">{error}</Alert> : null}
        {success ? <Alert variant="success">{success}</Alert> : null}
        <Form.Group className="mb-3">
          <Form.Label style={{ fontWeight: 800, color: '#00005b' }}>File (Excel or CSV)</Form.Label>
          <Form.Control
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
          />
          <Form.Text className="text-muted">
            Expected columns: investor_name, internal_client_code, amount(usd), fund_name, date_transferred.
          </Form.Text>
        </Form.Group>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onHide} disabled={uploading}>
          Cancel
        </Button>
        <Button
          onClick={submit}
          disabled={uploading || !file}
          style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 900 }}
        >
          {uploading ? <Spinner size="sm" animation="border" className="me-2" /> : null}
          Upload
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default function WithdrawalManager() {
  const [rows, setRows] = useState([]);
  const [statusFilter, setStatusFilter] = useState('Pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [coreFunds, setCoreFunds] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [actingId, setActingId] = useState(null);

  const loadFunds = async () => {
    try {
      const res = await listFunds(); // /api/v1/funds
      setCoreFunds(res.data || []);
    } catch {
      setCoreFunds([]);
    }
  };

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listWithdrawals(statusFilter);
      setRows(res.data || []);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to load withdrawals');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFunds();
  }, []);

  useEffect(() => {
    load();
  }, [statusFilter]);

  const approve = async (id) => {
    setActingId(id);
    try {
      await updateWithdrawal(id, { status: 'Approved' });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to approve');
    } finally {
      setActingId(null);
    }
  };

  const reject = async (id) => {
    setActingId(id);
    try {
      await updateWithdrawal(id, { status: 'Rejected' });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to reject');
    } finally {
      setActingId(null);
    }
  };

  const statusVariant = useMemo(
    () => (s) => (s === 'Approved' ? 'success' : s === 'Rejected' ? 'danger' : 'warning'),
    []
  );

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      <Topbar subtitle="Withdrawal Manager" />
      <Container fluid style={{ padding: '2rem 1rem', maxWidth: 1400 }}>
        <div style={{ backgroundColor: 'white', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div className="d-flex justify-content-between align-items-center" style={{ padding: '1.5rem', borderBottom: '1px solid #eee' }}>
            <div>
              <div style={{ fontSize: 20, fontWeight: 900, color: '#00005b' }}>Withdrawals</div>
              <div style={{ color: '#666', fontSize: 13 }}>Approved withdrawals reduce active capital in valuation.</div>
            </div>
            <div className="d-flex gap-2 align-items-center">
              <Form.Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ width: 160 }}>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </Form.Select>
              <Button
                style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 900 }}
                onClick={() => setShowUpload(true)}
              >
                Upload Withdrawals
              </Button>
              <Button
                style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 900 }}
                onClick={() => setShowCreate(true)}
              >
                New Withdrawal
              </Button>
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
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Client</th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Fund</th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem', textAlign: 'right' }}>Amount</th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Status</th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((w) => (
                  <tr key={w.id}>
                    <td style={{ padding: '1rem', fontFamily: 'monospace' }}>{w.client_id}</td>
                    <td style={{ padding: '1rem', fontWeight: 800 }}>{w.fund_name}</td>
                    <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 900, color: '#00005b' }}>
                      {formatCurrency(w.amount)}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <Badge bg={statusVariant(w.status)}>{w.status}</Badge>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {w.status === 'Pending' ? (
                        <>
                          <Button
                            size="sm"
                            variant="outline-success"
                            className="me-2"
                            onClick={() => approve(w.id)}
                            disabled={actingId === w.id}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline-danger"
                            onClick={() => reject(w.id)}
                            disabled={actingId === w.id}
                          >
                            Reject
                          </Button>
                        </>
                      ) : (
                        <span style={{ color: '#999' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </Container>

      <CreateWithdrawalModal
        show={showCreate}
        onHide={() => setShowCreate(false)}
        onCreated={load}
        coreFunds={coreFunds}
      />
      <UploadWithdrawalsModal
        show={showUpload}
        onHide={() => setShowUpload(false)}
        onUploaded={load}
      />
    </div>
  );
}

