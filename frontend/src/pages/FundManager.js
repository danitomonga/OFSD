import React, { useEffect, useState } from 'react';
import { Alert, Badge, Button, Container, Modal, Form, Spinner, Table, Toast, ToastContainer } from 'react-bootstrap';
import Topbar from '../components/Topbar';
import { createCoreFund, deactivateCoreFund, getCoreFunds, updateCoreFund } from '../services/adminService';

function FundModal({ show, onHide, onSubmit, initialName, loading }) {
  const [name, setName] = useState(initialName || '');

  useEffect(() => setName(initialName || ''), [initialName, show]);

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title style={{ color: '#00005b', fontWeight: 800 }}>
          {initialName ? 'Edit Fund' : 'Add Fund'}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form.Group>
          <Form.Label style={{ fontWeight: 700, color: '#00005b' }}>Fund Name</Form.Label>
          <Form.Control
            type="text"
            placeholder="e.g. Axiom"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
          />
          <Form.Text muted>Core funds are global buckets used for valuation; funds are created from batch uploads.</Form.Text>
        </Form.Group>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onHide} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={() => onSubmit(name.trim())}
          disabled={loading || !name.trim()}
          style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 800 }}
        >
          {loading ? <Spinner size="sm" animation="border" className="me-2" /> : null}
          Save
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

export default function FundManager() {
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCoreFunds();
      setFunds(res.data || []);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to load funds');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (name) => {
    setSaving(true);
    setError('');
    try {
      await createCoreFund(name);
      setShowAdd(false);
      setToast({ type: 'success', message: `Fund "${name}" added successfully.` });
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to create fund');
    } finally {
      setSaving(false);
    }
  };

  const handleEditSave = async () => {
    if (!editing) return;
    setSaving(true);
    setError('');
    try {
      await updateCoreFund(editing.id, { is_active: !editing.is_active });
      setEditing(null);
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to update fund');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (fundId) => {
    setSaving(true);
    setError('');
    try {
      await deactivateCoreFund(fundId);
      await load();
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Failed to deactivate fund');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      <Topbar subtitle="Manage Funds" />
      <Container fluid style={{ padding: '2rem 1rem', maxWidth: 1200 }}>
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '0.5rem',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
            padding: '1.5rem',
          }}
        >
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <div style={{ fontSize: 20, fontWeight: 900, color: '#00005b' }}>Core Funds</div>
              <div style={{ color: '#666', fontSize: 13 }}>
                These are the global valuation buckets (distinct from batches). Funds are created from uploaded batch data.
              </div>
            </div>
            <Button
              onClick={() => setShowAdd(true)}
              disabled={saving}
              style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontWeight: 800 }}
            >
              Add Fund
            </Button>
          </div>

          {error ? (
            <Alert variant="danger" onClose={() => setError('')} dismissible>
              {error}
            </Alert>
          ) : null}

          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
              <Spinner animation="border" style={{ color: '#00005b' }} />
            </div>
          ) : funds.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>
              <p style={{ fontSize: '1rem', marginBottom: '0.5rem' }}>
                No funds registered. Upload a batch to populate.
              </p>
            </div>
          ) : (
            <Table hover responsive style={{ margin: 0 }}>
              <thead style={{ backgroundColor: '#e6e6f0' }}>
                <tr>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Fund</th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Status</th>
                  <th style={{ color: '#00005b', fontWeight: 900, padding: '1rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {funds.map((f) => (
                  <tr key={f.id}>
                    <td style={{ padding: '1rem', fontWeight: 900, color: '#333' }}>{f.fund_name}</td>
                    <td style={{ padding: '1rem' }}>
                      <Badge bg={f.is_active ? 'success' : 'danger'}>
                        {f.is_active ? 'Active' : 'Deactivated'}
                      </Badge>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <Button
                        variant="outline-primary"
                        size="sm"
                        className="me-2"
                        onClick={() => setEditing(f)}
                        disabled={saving}
                      >
                        Toggle Active
                      </Button>
                      <Button
                        variant="outline-danger"
                        size="sm"
                        onClick={() => handleDeactivate(f.id)}
                        disabled={saving}
                      >
                        Deactivate
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>
      </Container>

      <FundModal show={showAdd} onHide={() => setShowAdd(false)} onSubmit={handleAdd} loading={saving} />

      <Modal show={!!editing} onHide={() => setEditing(null)} centered backdrop="static">
        <Modal.Header closeButton>
          <Modal.Title style={{ color: '#00005b', fontWeight: 900 }}>Update Fund</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editing ? (
            <div>
              Toggle <strong>{editing.fund_name}</strong> to{' '}
              <strong>{editing.is_active ? 'Deactivated' : 'Active'}</strong>?
            </div>
          ) : null}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setEditing(null)} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleEditSave} disabled={saving} style={{ fontWeight: 900 }}>
            {saving ? <Spinner size="sm" animation="border" className="me-2" /> : null}
            Confirm
          </Button>
        </Modal.Footer>
      </Modal>

      <ToastContainer position="top-end" style={{ padding: '1rem' }}>
        {toast ? (
          <Toast
            onClose={() => setToast(null)}
            show={true}
            delay={3500}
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
        ) : null}
      </ToastContainer>
    </div>
  );
}

