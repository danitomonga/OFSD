"""
Email Service for Investor Notifications

This module handles automated email notifications to investors based on batch progress stages.
"""

from flask import current_app, render_template
from flask_mail import Mail, Message
import logging
from datetime import datetime
import smtplib

logger = logging.getLogger(__name__)

mail = Mail()

class EmailService:
    """Service for sending automated investor emails"""

    @staticmethod
    def init_app(app):
        """Initialize Flask-Mail with the app"""
        mail.init_app(app)

    @staticmethod
    def send_deposit_confirmation(investor_email, investor_name, batch_name, amount, date_deposited):
        """
        Send email when investor deposit is successfully recorded (Stage 1)

        Args:
            investor_email: Investor's email address
            investor_name: Investor's name
            batch_name: Name of the batch
            amount: Amount deposited
            date_deposited: Date of deposit
        """
        try:
            subject = f"Deposit Confirmation - {batch_name}"

            body = f"""
Dear {investor_name},

Your deposit has been successfully recorded in our system.

Batch: {batch_name}
Amount Deposited: ${amount:,.2f}
Date Recorded: {date_deposited.strftime('%Y-%m-%d') if isinstance(date_deposited, datetime) else date_deposited}

Your funds are now being processed for offshore transfer. You will receive a notification once the transfer is complete.

Thank you for your investment.

Best regards,
AIB-AXYS Africa Investment Team
info@aib-axysafrica.com
"""

            msg = Message(
                subject=subject,
                recipients=[investor_email],
                body=body,
                sender=current_app.config['MAIL_DEFAULT_SENDER']
            )

            try:
                mail.send(msg)
                logger.info(f"Deposit confirmation email sent to {investor_email}")
                print(f"Email sent to {investor_email}")
                return True
            except smtplib.SMTPException as smtp_e:
                smtp_code = getattr(smtp_e, 'smtp_code', None)
                smtp_error = getattr(smtp_e, 'smtp_error', None)
                logger.error(f"SMTP failure to {investor_email}: code={smtp_code} error={smtp_error} exception={smtp_e}")
                print(f"SMTP failure on deposit email to {investor_email}: code={smtp_code} error={smtp_error}")
                return False
            except Exception as e:
                logger.error(f"Failed to send deposit confirmation email to {investor_email}: {str(e)}")
                print(f"Error sending deposit confirmation email to {investor_email}: {e}")
                return False

        except Exception as e:
            logger.error(f"Unexpected error in send_deposit_confirmation: {e}")
            print(f"Unexpected error in send_deposit_confirmation: {e}")
            return False

    @staticmethod
    def send_transfer_notification(investor_email, investor_name, batch_name, amount):
        """
        Send email when funds are transferred offshore (Stage 2)

        Args:
            investor_email: Investor's email address
            investor_name: Investor's name
            batch_name: Name of the batch
            amount: Amount transferred
        """
        try:
            subject = f"Funds Transferred: {batch_name}"

            body = f"""
Dear {investor_name},

Your funds have been successfully transferred to the offshore fund.

Batch: {batch_name}
Amount Transferred: ${amount:,.2f}

Your investment is now awaiting final deployment confirmation. You will receive a notification once deployment is complete and your investment becomes active.

Thank you for your patience.

Best regards,
AIB-AXYS Africa Investment Team
info@aib-axysafrica.com
"""

            msg = Message(
                subject=subject,
                recipients=[investor_email],
                body=body,
                sender=current_app.config['MAIL_DEFAULT_SENDER']
            )

            try:
                mail.send(msg)
                logger.info(f"Transfer notification email sent to {investor_email}")
                print(f"Email sent to {investor_email}")
                return True
            except smtplib.SMTPException as smtp_e:
                smtp_code = getattr(smtp_e, 'smtp_code', None)
                smtp_error = getattr(smtp_e, 'smtp_error', None)
                logger.error(f"SMTP failure to {investor_email}: code={smtp_code} error={smtp_error} exception={smtp_e}")
                print(f"SMTP failure on transfer email to {investor_email}: code={smtp_code} error={smtp_error}")
                return False
            except Exception as e:
                logger.error(f"Failed to send transfer notification email to {investor_email}: {str(e)}")
                print(f"Error sending transfer email to {investor_email}: {e}")
                return False

        except Exception as e:
            logger.error(f"Unexpected error in send_transfer_notification: {e}")
            print(f"Unexpected error in send_transfer_notification: {e}")
            return False

    @staticmethod
    def send_deployment_active_notification(investor_email, investor_name, batch_name, date_deployed):
        """
        Send email when deployment is confirmed and investment becomes active (Stage 3 & 4)

        Args:
            investor_email: Investor's email address
            investor_name: Investor's name
            batch_name: Name of the batch
            date_deployed: Date of deployment (start of financial calculations)
        """
        try:
            subject = f"Investment Active: Funds Deployed"

            body = f"""
Dear {investor_name},

Your investment is now active as of the deployment date.

Batch: {batch_name}
Deployment Date: {date_deployed.strftime('%Y-%m-%d') if isinstance(date_deployed, datetime) else date_deployed}

All future financial calculations and performance tracking will begin from this deployment date.

You can now track your investment performance through your investor portal.

Thank you for choosing AIB-AXYS Africa.

Best regards,
AIB-AXYS Africa Investment Team
info@aib-axysafrica.com
"""

            msg = Message(
                subject=subject,
                recipients=[investor_email],
                body=body,
                sender=current_app.config['MAIL_DEFAULT_SENDER']
            )

            try:
                mail.send(msg)
                logger.info(f"Deployment active notification email sent to {investor_email}")
                print(f"Email sent to {investor_email}")
                return True
            except smtplib.SMTPException as smtp_e:
                smtp_code = getattr(smtp_e, 'smtp_code', None)
                smtp_error = getattr(smtp_e, 'smtp_error', None)
                logger.error(f"SMTP failure to {investor_email}: code={smtp_code} error={smtp_error} exception={smtp_e}")
                print(f"SMTP failure on deployment email to {investor_email}: code={smtp_code} error={smtp_error}")
                return False
            except Exception as e:
                logger.error(f"Failed to send deployment active notification email to {investor_email}: {str(e)}")
                print(f"Error sending deployment email to {investor_email}: {e}")
                return False

        except Exception as e:
            logger.error(f"Unexpected error in send_deployment_active_notification: {e}")
            print(f"Unexpected error in send_deployment_active_notification: {e}")
            return False

    @staticmethod    
    def send_active_deployed_notification(investor_email, investor_name, batch_name, date_deployed):
        """
        Send unified "Investment Active & Deployed" email when deployment is confirmed.
        """
        try:
            subject = f"Investment Active & Deployed - {batch_name}"
            body = f"""
Dear {investor_name},

Your investment is now deployed and active as of {date_deployed.strftime('%Y-%m-%d') if isinstance(date_deployed, datetime) else date_deployed}.

Batch: {batch_name}

Thank you for trusting AIB-AXYS Africa. You can monitor returns in your investor portal.

Best regards,
AIB-AXYS Africa Investment Team
info@aib-axysafrica.com
"""
            msg = Message(
                subject=subject,
                recipients=[investor_email],
                body=body,
                sender=current_app.config['MAIL_DEFAULT_SENDER']
            )
            try:
                mail.send(msg)
                logger.info(f"Active-and-deployed notification email sent to {investor_email}")
                return True
            except smtplib.SMTPException as smtp_e:
                smtp_code = getattr(smtp_e, 'smtp_code', None)
                smtp_error = getattr(smtp_e, 'smtp_error', None)
                logger.error(f"SMTP failure to {investor_email}: code={smtp_code} error={smtp_error} exception={smtp_e}")
                return False
            except Exception as e:
                logger.error(f"Failed to send active/deployed email to {investor_email}: {str(e)}")
                return False
        except Exception as e:
            logger.error(f"Unexpected error in send_active_deployed_notification: {e}")
            return False

    @staticmethod
    def send_deactivation_notification(investor_email, investor_name, batch_name):
        """
        Send a maintenance or deactivation notice when a batch is set inactive.
        """
        try:
            subject = f"Portfolio Deactivated - {batch_name}"
            body = f"""
Dear {investor_name},

Your batch "{batch_name}" has been switched to Deactivated status for maintenance.
We will inform you when it is reactivated.

Best regards,
AIB-AXYS Africa Investment Team
info@aib-axysafrica.com
"""
            msg = Message(
                subject=subject,
                recipients=[investor_email],
                body=body,
                sender=current_app.config['MAIL_DEFAULT_SENDER']
            )
            mail.send(msg)
            logger.info(f"Deactivation notice email sent to {investor_email}")
            return True
        except Exception as e:
            logger.error(f"Failed to send deactivation email to {investor_email}: {e}")
            return False

    @staticmethod    
    def send_batch_stage_emails(batch, stage, investments_data=None):
        """
        Send emails to all investors in a batch for a specific stage

        Args:
            batch: Batch model instance
            stage: Stage number (1, 2, or 3)
            investments_data: List of investment data (for stage 1)
        """
        sent = 0
        failed = 0

        if stage == 1 and investments_data:
            # Stage 1: Deposit confirmation - send to each investor
            for inv_data in investments_data:
                if EmailService.send_deposit_confirmation(
                    investor_email=inv_data['investor_email'],
                    investor_name=inv_data['investor_name'],
                    batch_name=batch.batch_name,
                    amount=inv_data['amount_deposited'],
                    date_deposited=inv_data['date_deposited']
                ):
                    sent += 1
                else:
                    failed += 1

        elif stage == 2:
            # Stage 2: Transfer notification - send to all investors in batch
            investments = batch.investments
            for investment in investments:
                if EmailService.send_transfer_notification(
                    investor_email=investment.investor_email,
                    investor_name=investment.investor_name,
                    batch_name=batch.batch_name
                ):
                    sent += 1
                else:
                    failed += 1

        elif stage == 3:
            # Stage 3 (unified with stage 4): Deployed + Active
            investments = batch.investments
            for investment in investments:
                if EmailService.send_active_deployed_notification(
                    investor_email=investment.investor_email,
                    investor_name=investment.investor_name,
                    batch_name=batch.batch_name,
                    date_deployed=batch.date_deployed
                ):
                    sent += 1
                else:
                    failed += 1

        elif stage == 4:
            # Stage 4: Active - send final active status email to all investors
            investments = batch.investments
            for investment in investments:
                if EmailService.send_active_status_notification(
                    investor_email=investment.investor_email,
                    investor_name=investment.investor_name,
                    batch_name=batch.batch_name
                ):
                    sent += 1
                else:
                    failed += 1

        return {'sent': sent, 'failed': failed}

    @staticmethod
    def send_transfer_confirmation(batch_id):
        """Send stage-2 transfer confirmation to investors (by batch)."""
        from app.Batch.model import Batch
        from app.database.database import db

        session = db.session
        batch = session.query(Batch).filter(Batch.id == batch_id).first()
        if not batch:
            logger.warning(f"Batch {batch_id} not found for transfer confirmation")
            return {'sent': 0, 'failed': 0}

        sent = 0
        failed = 0

        for inv in batch.investments:
            fund_name = inv.fund_name or (inv.fund.name if inv.fund is not None else 'Offshore Fund')
            amount = float(inv.amount_deposited or 0.0)

            try:
                html_body = render_template(
                    'transfer_confirmed.html',
                    investor_name=inv.investor_name,
                    batch_name=batch.batch_name,
                    amount=amount,
                    fund_name=fund_name
                )

                msg = Message(
                    subject=f"Funds Transferred: {batch.batch_name}",
                    recipients=[inv.investor_email],
                    sender=current_app.config['MAIL_DEFAULT_SENDER'],
                    html=html_body
                )

                mail.send(msg)
                sent += 1
            except Exception as e:
                failed += 1
                logger.error(f"Transfer confirmation email failed for {inv.investor_email}: {e}")

        logger.info(f"send_transfer_confirmation finished for batch {batch_id}: sent={sent}, failed={failed}")
        return {'sent': sent, 'failed': failed}

    @staticmethod
    def send_bulk_investor_email(batch_id, template, session=None):
        """
        Send bulk emails to all investors in a batch using template names
        
        Args:
            batch_id: ID of the batch
            template: Template name ('transferred', 'deployed', 'active_status')
            session: Database session (optional)
        
        Returns:
            dict: {'sent': count, 'failed': count}
        """
        from app.database.database import db
        from app.Batch.model import Batch
        
        if session is None:
            session = db.session
            
        try:
            batch = session.query(Batch).filter(Batch.id == batch_id).first()
            if not batch:
                logger.error(f"Batch {batch_id} not found for bulk email")
                return {'sent': 0, 'failed': 1}
                
            sent = 0
            failed = 0
            
            investments = batch.investments
            
            for investment in investments:
                success = False
                
                if template == 'transferred':
                    success = EmailService.send_transfer_notification(
                        investor_email=investment.investor_email,
                        investor_name=investment.investor_name,
                        batch_name=batch.batch_name,
                        amount=investment.amount_deposited
                    )
                elif template == 'deployed':
                    success = EmailService.send_deployment_active_notification(
                        investor_email=investment.investor_email,
                        investor_name=investment.investor_name,
                        batch_name=batch.batch_name,
                        date_deployed=batch.date_deployed
                    )
                elif template == 'active_status':
                    success = EmailService.send_active_status_notification(
                        investor_email=investment.investor_email,
                        investor_name=investment.investor_name,
                        batch_name=batch.batch_name
                    )
                else:
                    logger.error(f"Unknown email template: {template}")
                    failed += 1
                    continue
                    
                if success:
                    sent += 1
                else:
                    failed += 1
                    
            logger.info(f"Bulk email for template '{template}' sent to batch {batch_id}: {sent} sent, {failed} failed")
            return {'sent': sent, 'failed': failed}
            
        except Exception as e:
            logger.error(f"Error sending bulk investor emails for batch {batch_id}: {str(e)}")
            return {'sent': 0, 'failed': len(investments) if 'investments' in locals() else 1}