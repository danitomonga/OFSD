"""
Pytest Configuration & Fixtures
================================
Sets up test environment, database, and reusable test fixtures.

Run tests with:
    pytest
    pytest -v                  # verbose
    pytest --cov              # with coverage
    pytest tests/test_investments.py -v
"""

import pytest
import os
from datetime import datetime
from decimal import Decimal
from app.database.database import db
from config import TestingConfig
from main import create_app
from app.Batch.model import Batch
from app.Investments.model import Investment, Withdrawal
from app.Batch.fund_routes import CoreFund
from app.utils.audit_log import AuditLog


@pytest.fixture(scope='session')
def app():
    """
    Create application for the test session.
    Uses TestingConfig for isolated database.
    """
    app = create_app(config_filename=TestingConfig)
    
    with app.app_context():
        # Create all tables
        db.create_all()
        yield app
        # Cleanup
        db.session.remove()
        db.drop_all()


@pytest.fixture
def client(app):
    """
    Test client for making requests to the app.
    """
    return app.test_client()


@pytest.fixture
def runner(app):
    """
    Test runner for CLI commands.
    """
    return app.test_cli_runner()


@pytest.fixture(autouse=True)
def reset_db(app):
    """
    Reset database before each test.
    This fixture runs automatically for all tests.
    """
    with app.app_context():
        db.session.rollback()
        db.drop_all()
        db.create_all()
        yield
        db.session.remove()


@pytest.fixture
def auth_token(client):
    """
    Generate a valid JWT token for authenticated requests.
    Uses flask-jwt-extended to create a test token.
    """
    from flask_jwt_extended import create_access_token
    
    # Create a test user (or use a known user_id)
    test_user_id = 1
    return create_access_token(identity=test_user_id)


def get_auth_headers(token):
    """Helper to create authorization headers"""
    return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def sample_batch(app):
    """
    Create a sample batch for testing.
    """
    with app.app_context():
        batch = Batch(
            batch_name='Test Batch 2026-Q1',
            certificate_number='CERT-2026-001',
            total_principal=Decimal('1000000.00'),
            duration_days=30,
            is_active=False,
            is_transferred=False,
            deployment_confirmed=False,
            stage=1,
        )
        db.session.add(batch)
        db.session.commit()
        return batch


@pytest.fixture
def sample_investments(app, sample_batch):
    """
    Create sample investments for testing.
    """
    with app.app_context():
        investments = [
            Investment(
                investor_name='John Doe',
                investor_email='john@example.com',
                investor_phone='+1234567890',
                internal_client_code='INV-001',
                amount_deposited=Decimal('50000.00'),
                date_deposited=datetime.utcnow(),
                batch_id=sample_batch.id,
                wealth_manager='Jane Smith',
                IFA='Robert Johnson',
                contract_note='https://example.com/contract-001',
            ),
            Investment(
                investor_name='Alice Johnson',
                investor_email='alice@example.com',
                investor_phone='+9876543210',
                internal_client_code='INV-002',
                amount_deposited=Decimal('100000.00'),
                date_deposited=datetime.utcnow(),
                batch_id=sample_batch.id,
                wealth_manager='Jane Smith',
                IFA='Sarah Williams',
                contract_note='https://example.com/contract-002',
            ),
        ]
        db.session.add_all(investments)
        db.session.commit()
        return investments


@pytest.fixture
def sample_core_fund(app):
    """
    Create a sample fund for testing.
    """
    with app.app_context():
        fund = CoreFund(
            fund_name='OFDS-2026-Q1',
            fund_code='OFDS2601',
            asset_class='Private Equity',
            benchmark='MSCI World',
        )
        db.session.add(fund)
        db.session.commit()
        return fund


@pytest.fixture
def sample_withdrawal(app, sample_investments, sample_core_fund):
    """
    Create a sample withdrawal for testing.
    """
    with app.app_context():
        withdrawal = Withdrawal(
            internal_client_code='INV-001',
            fund_id=sample_core_fund.id,
            fund_name=sample_core_fund.fund_name,
            amount=Decimal('10000.00'),
            date_withdrawn=datetime.utcnow(),
            status='Pending',
        )
        db.session.add(withdrawal)
        db.session.commit()
        return withdrawal


class MockEmailService:
    """Mock email service for testing without sending real emails"""
    
    sent_emails = []
    
    @classmethod
    def reset(cls):
        cls.sent_emails = []
    
    @classmethod
    def send_email(cls, to_email, subject, html_body):
        """Record email in sent_emails instead of sending"""
        cls.sent_emails.append({
            'to': to_email,
            'subject': subject,
            'body': html_body,
            'timestamp': datetime.utcnow(),
        })
        return True
    
    @classmethod
    def get_sent_emails(cls, subject_filter=None):
        """Retrieve sent emails, optionally filtered by subject"""
        if subject_filter:
            return [e for e in cls.sent_emails if subject_filter in e['subject']]
        return cls.sent_emails


@pytest.fixture
def mock_email(monkeypatch):
    """
    Mock the email service to capture emails without sending.
    """
    MockEmailService.reset()
    
    # Patch the email sending function
    def mock_send(to_email, subject, html_body, **kwargs):
        MockEmailService.send_email(to_email, subject, html_body)
    
    # In your actual implementation, patch the email service directly
    # This depends on your email implementation
    return MockEmailService


# ==================== PYTEST COMMAND OPTIONS ====================
# Add to conftest.py for default pytest options

def pytest_configure(config):
    """Configure pytest with custom markers"""
    config.addinivalue_line(
        "markers", "unit: mark test as a unit test"
    )
    config.addinivalue_line(
        "markers", "integration: mark test as an integration test"
    )
    config.addinivalue_line(
        "markers", "slow: mark test as slow running"
    )


# ==================== HELPER FUNCTIONS ====================

def create_test_batch(name='Test Batch', stage=1, is_active=False, **kwargs):
    """Helper to create test batch with defaults"""
    defaults = {
        'batch_name': name,
        'certificate_number': f'CERT-{name.replace(" ", "-")}',
        'total_principal': Decimal('1000000.00'),
        'duration_days': 30,
        'stage': stage,
        'is_active': is_active,
        'is_transferred': False,
        'deployment_confirmed': False,
    }
    defaults.update(kwargs)
    batch = Batch(**defaults)
    db.session.add(batch)
    db.session.commit()
    return batch


def create_test_investment(batch_id, investor_name='Test Investor', **kwargs):
    """Helper to create test investment with defaults"""
    defaults = {
        'investor_name': investor_name,
        'investor_email': 'test@example.com',
        'investor_phone': '+1234567890',
        'internal_client_code': f'INV-{investor_name.replace(" ", "-")}',
        'amount_deposited': Decimal('50000.00'),
        'date_deposited': datetime.utcnow(),
        'batch_id': batch_id,
        'wealth_manager': 'Test Manager',
        'IFA': 'Test IFA',
    }
    defaults.update(kwargs)
    investment = Investment(**defaults)
    db.session.add(investment)
    db.session.commit()
    return investment
