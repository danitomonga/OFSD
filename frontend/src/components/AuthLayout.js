import React from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import '../styles/globals.css';

/**
 * AuthLayout Component
 * Reusable component for centering and styling authentication forms
 * Features:
 * - Centered layout with responsive columns
 * - Primary theme color (#00005b) for background and accents
 * - Enterprise-grade appearance
 * - Mobile responsive
 */
const AuthLayout = ({
  children,
  title,
  subtitle,
  showLogo = true,
}) => {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        paddingTop: '2rem',
        paddingBottom: '2rem',
      }}
    >
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={8} lg={6} xl={5}>
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '0.75rem',
                boxShadow:
                  '0 10px 30px rgba(0, 0, 91, 0.2), 0 1px 8px rgba(0, 0, 0, 0.15)',
                padding: '2.5rem',
                animation: 'slideInUp 0.5s ease-out',
              }}
            >
              {/* Logo/Header Section */}
              {showLogo && (
                <div className="text-center mb-4">
                  <div
                    style={{
                      width: '60px',
                      height: '60px',
                      backgroundColor: '#00005b',
                      borderRadius: '50%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      margin: '0 auto 1rem',
                      boxShadow: '0 4px 12px rgba(0, 0, 91, 0.3)',
                    }}
                  >
                    <span
                      style={{
                        color: 'white',
                        fontSize: '1.75rem',
                        fontWeight: 'bold',
                        letterSpacing: '1px',
                      }}
                    >
                      OF
                    </span>
                  </div>
                  <h1
                    style={{
                      fontSize: '1.75rem',
                      color: '#00005b',
                      marginBottom: '0.25rem',
                      fontWeight: '700',
                      letterSpacing: '0.5px',
                    }}
                  >
                    OFDS
                  </h1>
                  <p
                    style={{
                      color: '#6c757d',
                      fontSize: '0.875rem',
                      margin: 0,
                      letterSpacing: '0.5px',
                    }}
                  >
                    Operations Fund Distribution System
                  </p>
                </div>
              )}

              {/* Title and Subtitle */}
              {title && (
                <div className="text-center mb-4">
                  <h2
                    style={{
                      fontSize: '1.5rem',
                      color: '#00005b',
                      marginBottom: '0.75rem',
                      fontWeight: '600',
                    }}
                  >
                    {title}
                  </h2>
                  {subtitle && (
                    <p style={{ color: '#6c757d', fontSize: '0.95rem' }}>
                      {subtitle}
                    </p>
                  )}
                </div>
              )}

              {/* Form Content */}
              <div>{children}</div>

              {/* Decorative Line */}
              <div
                style={{
                  height: '3px',
                  background: 'linear-gradient(90deg, transparent, #00005b, transparent)',
                  margin: '2rem 0',
                }}
              />

              {/* Footer */}
              <p
                style={{
                  textAlign: 'center',
                  color: '#999',
                  fontSize: '0.75rem',
                  marginTop: '1.5rem',
                  marginBottom: 0,
                  letterSpacing: '0.5px',
                }}
              >
                © 2026 OFDS. All rights reserved.
              </p>
            </div>
          </Col>
        </Row>
      </Container>

      <style>{`
        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default AuthLayout;
