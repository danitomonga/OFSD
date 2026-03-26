import React from 'react';
import { Container, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import authService from '../services/authService';

export default function Topbar({ subtitle }) {
  const navigate = useNavigate();
  const role = authService.getUserRole();

  return (
    <Navbar
      style={{
        background: 'linear-gradient(135deg, #00005b 0%, #0a0a47 100%)',
        boxShadow: '0 4px 12px rgba(0, 0, 91, 0.2)',
      }}
      sticky="top"
    >
      <Container fluid>
        <Navbar.Brand
          style={{
            fontSize: '1.5rem',
            fontWeight: '700',
            color: 'white',
            letterSpacing: '0.5px',
            cursor: 'pointer',
          }}
          onClick={() => navigate('/dashboard')}
        >
          🏛️ OFDS
        </Navbar.Brand>

        <Navbar.Text style={{ color: 'rgba(255, 255, 255, 0.7)', fontSize: '0.9rem' }}>
          {subtitle || 'Operations Fund Distribution System'}
        </Navbar.Text>

        <Nav className="ms-auto" style={{ alignItems: 'center' }}>
          <Nav.Item style={{ marginRight: '1rem' }}>
            <span style={{ color: 'rgba(255, 255, 255, 0.8)', fontSize: '0.9rem' }}>
              Role: <strong>{role || 'User'}</strong>
            </span>
          </Nav.Item>

          <NavDropdown
            title={<span style={{ color: 'white', fontWeight: 700 }}>Admin</span>}
            id="admin-dropdown"
            align="end"
            menuVariant="dark"
            style={{ marginRight: '0.75rem' }}
          >
            <NavDropdown.Item onClick={() => navigate('/admin/funds')}>Manage Funds</NavDropdown.Item>
            <NavDropdown.Item onClick={() => navigate('/admin/investors')}>Investor Registry</NavDropdown.Item>
            <NavDropdown.Item onClick={() => navigate('/admin/distribution')}>Distribution Center</NavDropdown.Item>
            <NavDropdown.Item onClick={() => navigate('/admin/withdrawals')}>Withdrawals</NavDropdown.Item>
            <NavDropdown.Divider />
            <NavDropdown.Item onClick={() => navigate('/admin/reports')}>Batch Reports</NavDropdown.Item>
            <NavDropdown.Item onClick={() => navigate('/admin/global-reports')}>Global Reports</NavDropdown.Item>
          </NavDropdown>

          <Nav.Link
            onClick={() => {
              authService.logout();
              window.location.href = '/login';
            }}
            style={{
              color: 'white',
              fontWeight: 700,
              background: 'rgba(255, 255, 255, 0.18)',
              border: '1px solid rgba(255,255,255,0.35)',
              borderRadius: 6,
              padding: '0.4rem 0.75rem',
            }}
          >
            Logout
          </Nav.Link>
        </Nav>
      </Container>
    </Navbar>
  );
}

