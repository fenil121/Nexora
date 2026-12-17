
from datetime import datetime, timedelta, timezone
import secrets
import hashlib

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.user import User
from app.models.email_change_otp import EmailChangeOTP
from app.models.email_change_verification import EmailChangeVerification

from app.core.dependencies import get_current_user
from app.core.security import verify_password, hash_password

from app.schemas.settings import (
    EmailChangePasswordVerify,
    EmailChangeOTPVerify,
    NewEmailChangeRequest,
    NewEmailOTPVerify
)

from app.services.email_service import send_email


router = APIRouter(
    prefix="/settings",
    tags=["Settings"]
)


# Common helper: Check customer role
def check_customer(current_user: User):
    if current_user.role != "customer":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only customers can change email."
        )


# Common helper: Create temporary verification token
def create_email_verification(
    db: Session,
    user_id: int,
    method: str,
    now: datetime
):
    # Generate secure random token
    verification_token = secrets.token_urlsafe(32)

    # Store only token hash in database
    token_hash = hashlib.sha256(
        verification_token.encode()
    ).hexdigest()

    # Invalidate previous unused verification tokens
    db.query(EmailChangeVerification).filter(
        EmailChangeVerification.user_id == user_id,
        EmailChangeVerification.is_used == False
    ).update(
        {"is_used": True},
        synchronize_session=False
    )

    # Save new verification record
    verification_record = EmailChangeVerification(
        user_id=user_id,
        token_hash=token_hash,
        method=method,
        expires_at=now + timedelta(minutes=5),
        is_used=False
    )

    db.add(verification_record)

    return verification_token


# API 1: Verify current password
@router.post("/email/verify-password")
def verify_current_password(
    data: EmailChangePasswordVerify,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_customer(current_user)

    # Verify current password
    if not verify_password(data.password, current_user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect current password."
        )

    now = datetime.now(timezone.utc)

    try:
        # Generate and save verification token
        verification_token = create_email_verification(
            db=db,
            user_id=current_user.id,
            method="password",
            now=now
        )

        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to verify password. Please try again."
        )

    return {
        "message": "Current password verified successfully.",
        "verified": True,
        "verification_token": verification_token,
        "expires_in": 300
    }


# API 2: Send OTP to current registered email
@router.post("/email/send-otp")
def send_current_email_otp(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_customer(current_user)

    now = datetime.now(timezone.utc)

    # Find latest old email OTP request
    latest_otp = db.query(EmailChangeOTP).filter(
        EmailChangeOTP.user_id == current_user.id,
        EmailChangeOTP.purpose == "old_email_auth"
    ).order_by(
        EmailChangeOTP.created_at.desc()
    ).first()

    # Apply 60 seconds resend cooldown
    if latest_otp:
        created_at = latest_otp.created_at

        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)

        elapsed_seconds = (now - created_at).total_seconds()

        if elapsed_seconds < 60:
            remaining_seconds = max(
                1,
                int(60 - elapsed_seconds)
            )

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Please wait {remaining_seconds} seconds before requesting another OTP."
            )

    # Generate six-digit OTP
    otp = str(secrets.randbelow(900000) + 100000)

    # Invalidate previous unused old email OTPs
    db.query(EmailChangeOTP).filter(
        EmailChangeOTP.user_id == current_user.id,
        EmailChangeOTP.purpose == "old_email_auth",
        EmailChangeOTP.is_used == False
    ).update(
        {"is_used": True},
        synchronize_session=False
    )

    otp_record = EmailChangeOTP(
        user_id=current_user.id,
        otp_hash=hash_password(otp),
        purpose="old_email_auth",
        expires_at=now + timedelta(minutes=5),
        attempts=0,
        is_used=False
    )

    try:
        db.add(otp_record)
        db.flush()

        # Send OTP to registered email
        send_email(
            to_email=current_user.email,
            subject="Nexora - Email Change Verification",
            body=(
                f"Hello {current_user.name},\n\n"
                f"Your email change verification OTP is: {otp}\n\n"
                "This OTP is valid for 5 minutes.\n"
                "Do not share this OTP with anyone.\n\n"
                "If you did not request this, please ignore this email.\n\n"
                "Regards,\nNexora Team"
            )
        )

        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to send verification OTP. Please try again."
        )

    return {
        "message": "OTP sent successfully to your registered email.",
        "email": current_user.email,
        "expires_in": 300,
        "resend_after": 60
    }


# API 3: Verify OTP sent to current registered email
@router.post("/email/verify-otp")
def verify_current_email_otp(
    data: EmailChangeOTPVerify,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_customer(current_user)

    now = datetime.now(timezone.utc)

    # Find latest unused old email OTP
    otp_record = db.query(EmailChangeOTP).filter(
        EmailChangeOTP.user_id == current_user.id,
        EmailChangeOTP.purpose == "old_email_auth",
        EmailChangeOTP.is_used == False
    ).order_by(
        EmailChangeOTP.created_at.desc()
    ).with_for_update().first()

    if not otp_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active OTP found. Please request a new OTP."
        )

    # Check maximum attempts
    if otp_record.attempts >= 5:
        otp_record.is_used = True
        db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum OTP attempts exceeded. Please request a new OTP."
        )

    # Check OTP expiry
    expires_at = otp_record.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if now > expires_at:
        otp_record.is_used = True
        db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request a new OTP."
        )

    # Verify submitted OTP
    if not verify_password(data.otp, otp_record.otp_hash):
        otp_record.attempts += 1

        if otp_record.attempts >= 5:
            otp_record.is_used = True

        db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP."
        )

    try:
        # Mark old email OTP as used
        otp_record.is_used = True
        otp_record.verified_at = now

        # Generate verification token after successful OTP
        verification_token = create_email_verification(
            db=db,
            user_id=current_user.id,
            method="otp",
            now=now
        )

        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to verify OTP. Please try again."
        )

    return {
        "message": "Current email OTP verified successfully.",
        "verified": True,
        "verification_token": verification_token,
        "expires_in": 300
    }


# API 4: Send OTP to new email
@router.post("/email/send-new-email-otp")
def send_new_email_otp(
    data: NewEmailChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_customer(current_user)

    now = datetime.now(timezone.utc)

    # Normalize new email
    new_email = str(data.new_email).strip().lower()

    # Prevent using current email
    if new_email == current_user.email.strip().lower():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New email must be different from your current email."
        )

    # Hash verification token received from frontend
    token_hash = hashlib.sha256(
        data.verification_token.encode()
    ).hexdigest()

    # Find customer's unused verification record
    verification = db.query(EmailChangeVerification).filter(
        EmailChangeVerification.user_id == current_user.id,
        EmailChangeVerification.token_hash == token_hash,
        EmailChangeVerification.is_used == False
    ).with_for_update().first()

    if not verification:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or already used verification token."
        )

    # Check token expiry
    expires_at = verification.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if now > expires_at:
        verification.is_used = True
        db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification token has expired. Please verify again."
        )

    # Check whether new email is already registered
    existing_user = db.query(User).filter(
        func.lower(User.email) == new_email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email is already registered."
        )

    # Check resend cooldown for this new email
    latest_otp = db.query(EmailChangeOTP).filter(
        EmailChangeOTP.user_id == current_user.id,
        EmailChangeOTP.purpose == "new_email_verify",
        EmailChangeOTP.new_email == new_email
    ).order_by(
        EmailChangeOTP.created_at.desc()
    ).first()

    if latest_otp:
        created_at = latest_otp.created_at

        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)

        elapsed_seconds = (now - created_at).total_seconds()

        if elapsed_seconds < 60:
            remaining_seconds = max(
                1,
                int(60 - elapsed_seconds)
            )

            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Please wait {remaining_seconds} seconds before requesting another OTP."
            )

    # Generate six-digit new email OTP
    otp = str(secrets.randbelow(900000) + 100000)

    # Invalidate previous unused new email OTPs
    db.query(EmailChangeOTP).filter(
        EmailChangeOTP.user_id == current_user.id,
        EmailChangeOTP.purpose == "new_email_verify",
        EmailChangeOTP.is_used == False
    ).update(
        {"is_used": True},
        synchronize_session=False
    )

    otp_record = EmailChangeOTP(
        user_id=current_user.id,
        otp_hash=hash_password(otp),
        purpose="new_email_verify",
        new_email=new_email,
        expires_at=now + timedelta(minutes=5),
        attempts=0,
        is_used=False
    )

    try:
        db.add(otp_record)
        db.flush()

        # Send OTP to new email
        send_email(
            to_email=new_email,
            subject="Nexora - New Email Verification",
            body=(
                f"Hello {current_user.name},\n\n"
                f"Your new email verification OTP is: {otp}\n\n"
                "This OTP is valid for 5 minutes.\n"
                "Do not share this OTP with anyone.\n\n"
                "Regards,\nNexora Team"
            )
        )

        # Consume old email verification token
        verification.is_used = True

        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to send verification OTP. Please try again."
        )

    return {
        "message": "OTP sent successfully to your new email.",
        "email": new_email,
        "expires_in": 300,
        "resend_after": 60
    }


# API 5: Verify new email OTP and update customer email
@router.post("/email/verify-new-email-otp")
def verify_new_email_otp(
    data: NewEmailOTPVerify,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    check_customer(current_user)

    now = datetime.now(timezone.utc)

    # Find latest unused new email OTP
    otp_record = db.query(EmailChangeOTP).filter(
        EmailChangeOTP.user_id == current_user.id,
        EmailChangeOTP.purpose == "new_email_verify",
        EmailChangeOTP.is_used == False
    ).order_by(
        EmailChangeOTP.created_at.desc()
    ).with_for_update().first()

    if not otp_record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active OTP found. Please request a new OTP."
        )

    # Check maximum attempts
    if otp_record.attempts >= 5:
        otp_record.is_used = True
        db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Maximum OTP attempts exceeded. Please request a new OTP."
        )

    # Check OTP expiry
    expires_at = otp_record.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if now > expires_at:
        otp_record.is_used = True
        db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request a new OTP."
        )

    # Verify submitted OTP
    if not verify_password(data.otp, otp_record.otp_hash):
        otp_record.attempts += 1

        if otp_record.attempts >= 5:
            otp_record.is_used = True

        db.commit()

        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid OTP."
        )

    # Get new email stored with OTP
    new_email = otp_record.new_email

    if not new_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New email information not found."
        )

    # Check email uniqueness again before final update
    existing_user = db.query(User).filter(
        func.lower(User.email) == new_email.lower(),
        User.id != current_user.id
    ).first()

    if existing_user:
        otp_record.is_used = True
        db.commit()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email is already registered."
        )

    try:
        # Update customer email only after successful OTP verification
        current_user.email = new_email
        otp_record.is_used = True
        otp_record.verified_at = now

        db.commit()

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to update email. Please try again."
        )

    return {
        "message": "Email address changed successfully.",
        "email": new_email,
        "verified": True
    }
