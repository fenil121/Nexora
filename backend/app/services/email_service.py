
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
            settings.EMAIL_PORT,
            timeout=20
        ) as server:

            # SMTP server sathe initial handshake
            server.ehlo()

            # Secure TLS connection establish kare
            server.starttls()

            # TLS pachhi fari handshake kare
            server.ehlo()

            # Gmail App Password thi login kare
            server.login(
                settings.EMAIL_USERNAME.strip(),
                settings.EMAIL_PASSWORD.strip().replace(" ", "")
            )

            # Email send kare
            server.send_message(message)

    except Exception as e:
        raise RuntimeError(
            f"Email sending failed: {type(e).__name__}: {str(e)}"
        ) from e
