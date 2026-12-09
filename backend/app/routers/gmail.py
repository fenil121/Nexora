
from fastapi import APIRouter, HTTPException, Query

from app.services.email_service import send_email


router = APIRouter(prefix="/gmail", tags=["Gmail"])


@router.post("/test-email")
def test_email(email: str = Query(...)):

    try:
        send_email(
            to_email=email,
            subject="Nexora Email Test",
            body="Congratulations! Nexora email service is working successfully."
        )

        return {
            "message": "Test email sent successfully"
        }

    except RuntimeError:
        raise HTTPException(
            status_code=500,
            detail="Email sending failed. Please check email configuration."
        )
