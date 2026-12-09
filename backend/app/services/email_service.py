
import smtplib

from email.message import EmailMessage

from app.core.config import settings


def send_email(to_email: str, subject: str, body: str):

    message = EmailMessage()

    message["Subject"] = subject
    message["From"] = settings.EMAIL_FROM
    message["To"] = to_email

    message.set_content(body)

    try:
        with smtplib.SMTP(
            settings.EMAIL_HOST,
            settings.EMAIL_PORT
        ) as server:

            server.starttls()

            server.login(
                settings.EMAIL_USERNAME,
                settings.EMAIL_PASSWORD
            )

            server.send_message(message)

    except Exception as e:
        raise RuntimeError(f"Email sending failed: {str(e)}")



import smtplib

from email.message import EmailMessage

from app.core.config import settings


def send_email(
    to_email: str,
    subject: str,
    body: str,
    html_body: str | None = None
):
    message = EmailMessage()

    message["Subject"] = subject
    message["From"] = settings.EMAIL_FROM
    message["To"] = to_email

    message.set_content(body)

    if html_body:
        message.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(
            settings.EMAIL_HOST,
            settings.EMAIL_PORT
        ) as server:

            server.starttls()

            server.login(
                settings.EMAIL_USERNAME,
                settings.EMAIL_PASSWORD
            )

            server.send_message(message)

    except Exception as e:
        raise RuntimeError(
            f"Email sending failed: {str(e)}"
        )
