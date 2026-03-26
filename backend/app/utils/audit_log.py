"""
Audit Logging Module
===================
Provides decorators and helper functions to track all significant actions in the application.
Supports insert-only audit trail for compliance and security.

Usage:
    @audit_log('UPLOAD_FILE', target_type='batch', target_id_param='batch_id')
    def upload_investments(batch_id, file_data):
        ...

    @audit_log('TOGGLE_ACTIVE', target_type='batch')
    def toggle_batch_active(batch_id):
        batch.is_active = not batch.is_active
        db.session.commit()
        return batch
"""

from functools import wraps
from datetime import datetime
from flask import request, g, jsonify
from app.database.database import db
from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text
from base_model import Base
import json
from typing import Any, Optional, Callable


class AuditLog(Base, db.Model):
    """
    Insert-only audit log table for compliance and security tracking.
    Logs all significant actions including file uploads, toggles, and email notifications.
    """
    __tablename__ = 'audit_logs'
    
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, nullable=True, index=True)  # NULL for anonymous actions
    action = Column(String(100), nullable=False, index=True)  # UPLOAD_FILE, TOGGLE_ACTIVE, SEND_EMAIL, etc.
    target_type = Column(String(50), nullable=True)  # 'batch', 'investment', 'withdrawal', etc.
    target_id = Column(Integer, nullable=True, index=True)  # FK to the affected resource
    target_name = Column(String(255), nullable=True)  # Human-readable identifier (batch_name, investor_name)
    description = Column(Text, nullable=True)  # Additional context (e.g., "Excel file with 50 rows")
    old_value = Column(Text, nullable=True)  # Previous state (JSON serialized)
    new_value = Column(Text, nullable=True)  # New state (JSON serialized)
    ip_address = Column(String(45), nullable=True, index=True)  # IPv4 or IPv6
    user_agent = Column(String(500), nullable=True)  # Browser/client info
    timestamp = Column(DateTime, nullable=False, default=datetime.utcnow, index=True)
    success = Column(Boolean, default=True)  # Whether action completed successfully
    error_message = Column(Text, nullable=True)  # Error details if success=False
    
    def __repr__(self):
        return f'<AuditLog {self.action} on {self.target_type}#{self.target_id} at {self.timestamp}>'
    
    def to_dict(self):
        """Serialize audit log to dictionary"""
        return {
            'id': self.id,
            'user_id': self.user_id,
            'action': self.action,
            'target_type': self.target_type,
            'target_id': self.target_id,
            'target_name': self.target_name,
            'description': self.description,
            'old_value': self.old_value,
            'new_value': self.new_value,
            'ip_address': self.ip_address,
            'user_agent': self.user_agent,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None,
            'success': self.success,
            'error_message': self.error_message,
        }


def get_client_ip() -> str:
    """
    Extract client IP address from request, handling proxies.
    Respects X-Forwarded-For header for load-balanced environments.
    """
    if request.environ.get('HTTP_X_FORWARDED_FOR'):
        # X-Forwarded-For header (load balancer, proxy)
        return request.environ.get('HTTP_X_FORWARDED_FOR').split(',')[0].strip()
    return request.environ.get('REMOTE_ADDR', 'UNKNOWN')


def get_user_id() -> Optional[int]:
    """
    Extract user ID from JWT token or session.
    Returns None if no user is authenticated.
    """
    try:
        from flask_jwt_extended import get_jwt_identity
        return get_jwt_identity()
    except:
        return None


def create_audit_log(
    action: str,
    target_type: Optional[str] = None,
    target_id: Optional[int] = None,
    target_name: Optional[str] = None,
    description: Optional[str] = None,
    old_value: Optional[Any] = None,
    new_value: Optional[Any] = None,
    success: bool = True,
    error_message: Optional[str] = None,
) -> AuditLog:
    """
    Create and save an audit log entry.
    
    Args:
        action: Action type (e.g., 'UPLOAD_FILE', 'TOGGLE_ACTIVE', 'SEND_EMAIL')
        target_type: Resource type affected ('batch', 'investment', 'withdrawal')
        target_id: ID of the affected resource
        target_name: Human-readable name (batch_name, investor_name)
        description: Additional context about the action
        old_value: Previous state (will be JSON serialized)
        new_value: New state (will be JSON serialized)
        success: Whether the action succeeded
        error_message: Error details if success=False
    
    Returns:
        AuditLog: The created audit log entry
    """
    log = AuditLog(
        user_id=get_user_id(),
        action=action,
        target_type=target_type,
        target_id=target_id,
        target_name=target_name,
        description=description,
        old_value=json.dumps(old_value) if old_value is not None else None,
        new_value=json.dumps(new_value) if new_value is not None else None,
        ip_address=get_client_ip(),
        user_agent=request.headers.get('User-Agent', 'UNKNOWN'),
        timestamp=datetime.utcnow(),
        success=success,
        error_message=error_message,
    )
    
    try:
        db.session.add(log)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        print(f"Failed to create audit log: {str(e)}")
    
    return log


def audit_log(
    action: str,
    target_type: Optional[str] = None,
    target_id_param: Optional[str] = None,
    target_name_param: Optional[str] = None,
) -> Callable:
    """
    Decorator to automatically log function calls.
    
    Args:
        action: Action type (e.g., 'UPLOAD_FILE', 'TOGGLE_ACTIVE')
        target_type: Resource type affected ('batch', 'investment', 'withdrawal')
        target_id_param: Parameter name containing target_id (e.g., 'batch_id')
        target_name_param: Parameter name or dict key containing target_name
    
    Example:
        @audit_log('TOGGLE_ACTIVE', target_type='batch', target_id_param='batch_id')
        def toggle_batch_active(batch_id):
            ...
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        def wrapper(*args, **kwargs) -> Any:
            target_id = None
            target_name = None
            old_value = None
            new_value = None
            success = True
            error_message = None
            
            # Extract target_id from function arguments
            if target_id_param:
                target_id = kwargs.get(target_id_param)
                if target_id is None and args:
                    # Try to get from positional args using function signature
                    import inspect
                    sig = inspect.signature(func)
                    params = list(sig.parameters.keys())
                    if target_id_param in params:
                        idx = params.index(target_id_param)
                        if idx < len(args):
                            target_id = args[idx]
            
            # Extract target_name if provided
            if target_name_param:
                target_name = kwargs.get(target_name_param)
                if target_name is None and target_type == 'batch' and target_id:
                    # Auto-fetch batch name
                    try:
                        from app.Batch.model import Batch
                        batch = Batch.query.get(target_id)
                        target_name = batch.batch_name if batch else None
                    except:
                        pass
            
            # Execute the function
            try:
                result = func(*args, **kwargs)
                success = True
            except Exception as e:
                success = False
                error_message = str(e)
                raise
            
            # Create audit log entry
            create_audit_log(
                action=action,
                target_type=target_type,
                target_id=target_id,
                target_name=target_name,
                old_value=old_value,
                new_value=new_value,
                success=success,
                error_message=error_message,
            )
            
            return result
        
        return wrapper
    return decorator


def audit_log_email(
    recipient_email: str,
    email_type: str,
    batch_id: Optional[int] = None,
    investor_id: Optional[int] = None,
    subject: str = None,
    status: bool = True,
    error: Optional[str] = None,
) -> None:
    """
    Log email notification events.
    
    Args:
        recipient_email: Email address that received the notification
        email_type: Type of email ('DEPOSIT', 'TRANSFER', 'ACTIVE', 'WITHDRAWAL')
        batch_id: Associated batch ID
        investor_id: Associated investor ID
        subject: Email subject line
        status: Whether email was sent successfully
        error: Error message if email failed
    """
    create_audit_log(
        action='SEND_EMAIL',
        target_type='batch' if batch_id else 'investment',
        target_id=batch_id or investor_id,
        description=f'{email_type} notification to {recipient_email}',
        new_value={'email_type': email_type, 'subject': subject, 'recipient': recipient_email},
        success=status,
        error_message=error,
    )


def audit_log_file_upload(
    filename: str,
    batch_id: int,
    row_count: int,
    status: bool = True,
    error: Optional[str] = None,
) -> None:
    """
    Log Excel file upload events.
    
    Args:
        filename: Name of uploaded file
        batch_id: Associated batch ID
        row_count: Number of rows processed
        status: Whether upload was successful
        error: Error message if upload failed
    """
    create_audit_log(
        action='UPLOAD_FILE',
        target_type='batch',
        target_id=batch_id,
        description=f'Uploaded {filename} with {row_count} rows',
        new_value={'filename': filename, 'row_count': row_count},
        success=status,
        error_message=error,
    )


def audit_log_toggle(
    batch_id: int,
    field_name: str,
    old_state: bool,
    new_state: bool,
    error: Optional[str] = None,
) -> None:
    """
    Log batch field toggle events.
    
    Args:
        batch_id: Batch ID
        field_name: Field being toggled (e.g., 'is_active', 'is_transferred')
        old_state: Previous state
        new_state: New state
        error: Error message if toggle failed
    """
    create_audit_log(
        action=f'TOGGLE_{field_name.upper()}',
        target_type='batch',
        target_id=batch_id,
        description=f'Toggled {field_name} from {old_state} to {new_state}',
        old_value={field_name: old_state},
        new_value={field_name: new_state},
        success=error is None,
        error_message=error,
    )
