"""Email delivery provider abstraction supporting console, SMTP, and AWS SES."""

from abc import ABC, abstractmethod

from django.conf import settings
from django.core.mail import EmailMultiAlternatives


class EmailProvider(ABC):
    """Abstract interface for email delivery (dependency inversion)."""

    @abstractmethod
    def send_email(
        self,
        *,
        to_email: str,
        subject: str,
        body_text: str,
        body_html: str | None = None,
    ) -> None:
        raise NotImplementedError


class DjangoEmailProvider(EmailProvider):
    """Email provider backed by Django's configured EMAIL_BACKEND (console/SMTP/SES)."""

    def send_email(
        self,
        *,
        to_email: str,
        subject: str,
        body_text: str,
        body_html: str | None = None,
    ) -> None:
        msg = EmailMultiAlternatives(
            subject=subject,
            body=body_text,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[to_email],
        )
        if body_html:
            msg.attach_alternative(body_html, "text/html")
        msg.send(fail_silently=False)


def get_email_provider() -> EmailProvider:
    return DjangoEmailProvider()
