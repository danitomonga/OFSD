import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Container,
  Row,
  Col,
  Card,
  Spinner,
} from 'react-bootstrap';
import Topbar from '../components/Topbar';
import ReportDetail from '../components/ReportDetail';
import { getReports } from '../services/reportService';

const formatCurrency = (value) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedReportId, setSelectedReportId] = useState(null);
  const [showDetail, setShowDetail] = useState(false);

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getReports();
        setReports(res?.data || []);
      } catch (e) {
        setError(e?.response?.data?.message || e.message || 'Failed to load reports');
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, []);

  const openReport = (reportId) => {
    // Clear state first to prevent stale data flashing
    setSelectedReportId(null);
    setShowDetail(false);
    setTimeout(() => {
      setSelectedReportId(reportId);
      setShowDetail(true);
    }, 0);
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f5f7fa' }}>
      <Topbar subtitle="Reports" />
      <Container fluid style={{ padding: '2rem 1rem', maxWidth: 1200 }}>
        {/* Header */}
        <div style={{ backgroundColor: 'white', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.1)', padding: '2rem', marginBottom: '2rem' }}>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#00005b', marginBottom: 8 }}>
            📊 Reporting & Export
          </div>
          <div style={{ color: '#666', fontSize: 14, marginBottom: 0 }}>
            Generate investor statements, view distributions, and export batch data
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="danger" onClose={() => setError('')} dismissible>
            {error}
          </Alert>
        )}

        {/* Loading */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <Spinner animation="border" role="status" style={{ color: '#00005b' }}>
              <span className="visually-hidden">Loading reports...</span>
            </Spinner>
          </div>
        ) : reports.length === 0 ? (
          <Alert variant="info">
            No committed valuation reports found yet. Run and confirm a valuation first.
          </Alert>
        ) : (
          <Row className="g-3">
            {reports.map((r) => (
              <Col md={6} lg={4} key={r.id}>
                <Card style={{ boxShadow: '0 2px 4px rgba(0,0,0,0.08)', border: 'none' }}>
                  <Card.Body>
                    <Card.Title style={{ color: '#00005b', fontWeight: 800 }}>
                      {r.fund_name} Report
                    </Card.Title>
                    <div style={{ fontSize: 12, color: '#666', marginBottom: 12 }}>
                      <div>
                        <strong>Period:</strong>{' '}
                        {new Date(r.epoch_start).toLocaleDateString()} → {new Date(r.epoch_end).toLocaleDateString()}
                      </div>
                      <div>
                        <strong>Run ID:</strong> #{r.id}
                      </div>
                      <div>
                        <strong>Status:</strong>{' '}
                        <span
                          style={{
                            background: r.status === 'Committed' ? '#d4edda' : '#fff3cd',
                            color: r.status === 'Committed' ? '#155724' : '#856404',
                            padding: '2px 6px',
                            borderRadius: 3,
                            fontSize: 11,
                            fontWeight: 600,
                          }}
                        >
                          {r.status}
                        </span>
                      </div>
                      <div>
                        <strong>Rate:</strong> {Number(r.performance_rate_percent || 0).toFixed(2)}%
                      </div>
                      <div>
                        <strong>Closing AUM:</strong> {formatCurrency(r.summary?.total_closing_aum || 0)}
                      </div>
                      <div>
                        <strong>Investors:</strong> {r.summary?.investor_count ?? 0}
                      </div>
                    </div>

                    <div className="d-flex gap-2 flex-wrap" style={{ marginTop: 12 }}>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => openReport(r.id)}
                        style={{ backgroundColor: '#00005b', borderColor: '#00005b', fontSize: 12, fontWeight: 600 }}
                      >
                        👁️ View
                      </Button>
                      {/* <Button
                        size="sm"
                        variant="info"
                        style={{ fontSize: 12, fontWeight: 600 }}
                      >
                        📊 Excel
                      </Button> */}
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Container>

      <ReportDetail
        show={showDetail}
        valuationRunId={selectedReportId}
        onClose={() => {
          setShowDetail(false);
          setSelectedReportId(null);
        }}
      />
    </div>
  );
}

