"""Notification payload structure."""

from dataclasses import dataclass


@dataclass
class NotificationPayload:
    idea_title: str
    new_status: str
    comment: str | None = None
