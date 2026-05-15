"""Notification service: insert Notification record + enqueue email via BackgroundTasks."""

import json
import logging
import smtplib
from email.message import EmailMessage

from fastapi import BackgroundTasks
from sqlalchemy.orm import Session

from app.config import settings
from app.models.idea import Idea
from app.models.notification import Notification
from app.models.user import User

logger = logging.getLogger(__name__)


def _send_email(to_address: str, subject: str, body: str) -> None:
    """Send email via SMTP; silently log errors so failures don't break the response."""
    try:
        if not settings.smtp_host:
            logger.debug("SMTP not configured — skipping email to %s", to_address)
            return
        msg = EmailMessage()
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from
        msg["To"] = to_address
        msg.set_content(body)
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=5) as s:
            s.sendmail(settings.smtp_from, to_address, msg.as_string())
    except OSError:
        logger.warning(
            "Could not connect to SMTP server %s:%s",
            settings.smtp_host,
            settings.smtp_port,
        )
    except Exception:
        logger.exception("Failed to send notification email to %s", to_address)


def dispatch(
    idea: Idea,
    new_status: str,
    submitter: User,
    db: Session,
    background_tasks: BackgroundTasks,
    comment: str | None = None,
) -> None:
    """Insert Notification row + enqueue email as background task."""
    payload = {
        "idea_title": idea.title,
        "new_status": new_status,
    }
    if comment and new_status in {"accepted", "rejected"}:
        payload["comment"] = comment

    notification = Notification(
        recipient_id=submitter.id,
        idea_id=idea.id,
        notification_type=f"status_changed_to_{new_status}",
        payload=json.dumps(payload),
        is_read=False,
    )
    db.add(notification)
    db.commit()

    subject = f"Your idea '{idea.title}' status changed to {new_status}"
    body_parts = [f"Your idea '{idea.title}' has been updated.\n\nNew status: {new_status}"]
    if comment:
        body_parts.append(f"\nEvaluator comment:\n{comment}")

    background_tasks.add_task(_send_email, submitter.email, subject, "\n".join(body_parts))
