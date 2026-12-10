import secrets
from datetime import datetime, timedelta, timezone

from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    HTTPException,
    Request,
    Response,
    status,
)
from sqlalchemy.orm import Session

from app.schemas.user import (
    ForgotPasswordRequest,
    PasswordReset,
    PasswordResetOTPVerify,
    UserLogin,
    UserOut,
    UserProfileUpdate,
    UserRegister,
)
from app.models.user import User
from app.models.refresh_session import RefreshSession
from app.models.password_reset_otp import PasswordResetOTP
from app.db.database import get_db
from app.core.security import hash_password, verify_password
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_refresh_token,
)
from app.core.config import settings
from app.core.dependencies import get_current_user
from app.services.email_service import send_email


router = APIRouter(prefix="/auth", tags=["Auth"])
REFRESH_COOKIE_NAME = "nexora_refresh_token"




def _cookie_is_secure() -> bool:
    return settings.FRONTEND_URL.startswith("https://")


def _set_refresh_cookie(response: Response, token: str, max_age: int | None) -> None:
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=token,
        max_age=max_age,
        httponly=True,
        secure=_cookie_is_secure(),
        samesite="lax",
        path="/auth",
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        httponly=True,
        secure=_cookie_is_secure(),
        samesite="lax",
        path="/auth",
    )


def _as_utc(value: datetime) -> datetime:
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


# ---------------- REGISTER API ----------------

@router.post("/register", response_model=dict)
def register(data: UserRegister, db: Session = Depends(get_db)):

    # Check email already exists
    existing_user = db.query(User).filter(
        User.email == data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    # Create new user
    new_user = User(
        name=data.name,
        email=data.email,
        phone_number=data.phone_number,
        password=hash_password(data.password)
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "Registration successful",
        "user": UserOut.model_validate(new_user)
    }


# ---------------- LOGIN API ----------------

@router.post("/login")
def login(
    data: UserLogin,
    response: Response,
    db: Session = Depends(get_db),
):

    # Search user by email
    user = db.query(User).filter(
        User.email == data.email
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Check password
    if not verify_password(data.password, user.password):
        raise HTTPException(
            status_code=401,
            detail="Invalid password"
        )

    if data.expected_role is not None and user.role != data.expected_role:
        raise HTTPException(
            status_code=403,
            detail=f"This account cannot sign in as {data.expected_role}"
        )

    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role
    })

    now = datetime.now(timezone.utc)
    refresh_token = create_refresh_token()
    refresh_expires_at = now + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    db.add(
        RefreshSession(
            user_id=user.id,
            token_hash=hash_refresh_token(refresh_token),
            expires_at=refresh_expires_at,
            remember_me=data.remember_me,
        )
    )
    db.commit()

    _set_refresh_cookie(
        response,
        refresh_token,
        settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
        if data.remember_me
        else None,
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": UserOut.model_validate(user),
    }


@router.post("/refresh")
def refresh_access_token(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    refresh_token = request.cookies.get(REFRESH_COOKIE_NAME)
    if not refresh_token:
        raise HTTPException(status_code=401, detail="Refresh session is missing")

    current_session = (
        db.query(RefreshSession)
        .filter(RefreshSession.token_hash == hash_refresh_token(refresh_token))
        .with_for_update()
        .first()
    )
    now = datetime.now(timezone.utc)

    if (
        current_session is None
        or current_session.revoked_at is not None
        or _as_utc(current_session.expires_at) <= now
    ):
        raise HTTPException(status_code=401, detail="Refresh session is invalid or expired")

    user = db.query(User).filter(User.id == current_session.user_id).first()
    if user is None:
        current_session.revoked_at = now
        db.commit()
        raise HTTPException(status_code=401, detail="User not found")

    refresh_expires_at = _as_utc(current_session.expires_at)
    remember_me = current_session.remember_me
    current_session.revoked_at = now

    rotated_token = create_refresh_token()
    db.add(
        RefreshSession(
            user_id=user.id,
            token_hash=hash_refresh_token(rotated_token),
            expires_at=refresh_expires_at,
            remember_me=remember_me,
        )
    )
    db.commit()

    remaining_seconds = max(0, int((refresh_expires_at - now).total_seconds()))
    _set_refresh_cookie(
        response,
        rotated_token,
        remaining_seconds if remember_me else None,
    )

    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role,
    })
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "remember_me": remember_me,
    }


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    refresh_token = request.cookies.get(REFRESH_COOKIE_NAME)
    if refresh_token:
        refresh_session = (
            db.query(RefreshSession)
            .filter(RefreshSession.token_hash == hash_refresh_token(refresh_token))
            .first()
        )
        if refresh_session is not None and refresh_session.revoked_at is None:
            refresh_session.revoked_at = datetime.now(timezone.utc)
            db.commit()

    _clear_refresh_cookie(response)
    return {"message": "Logged out"}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "phone_number": current_user.phone_number,
        "role": current_user.role,
    }



# ---------------- EDIT PROFILE API ----------------

@router.put("/profile")
def update_profile(
    data: UserProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    current_user.name = data.name
    if "phone_number" in data.model_fields_set:
        current_user.phone_number = data.phone_number

    db.commit()
    db.refresh(current_user)

    return {
        "message": "Profile updated successfully",
        "user": UserOut.model_validate(current_user),
    }



# ---------------- FORGOT PASSWORD AND OTP APIs ----------------

@router.post("/forgot-password", status_code=status.HTTP_202_ACCEPTED)
def forgot_password(
    data: ForgotPasswordRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.email == data.email
    ).first()

    if user:
        now = datetime.now(timezone.utc)
        recent_otp = (
            db.query(PasswordResetOTP)
            .filter(
                PasswordResetOTP.user_id == user.id,
                PasswordResetOTP.created_at >= now - timedelta(seconds=60),
            )
            .first()
        )

        if recent_otp is None:
            otp = f"{secrets.randbelow(1_000_000):06d}"
            db.query(PasswordResetOTP).filter(
                PasswordResetOTP.user_id == user.id,
                PasswordResetOTP.is_used.is_(False),
            ).update(
                {"is_used": True},
                synchronize_session=False,
            )
            db.add(
                PasswordResetOTP(
                    user_id=user.id,
                    otp_hash=hash_password(otp),
                    expires_at=now + timedelta(minutes=5),
                    attempts=0,
                    is_used=False,
                )
            )
            db.commit()
            background_tasks.add_task(
                send_email,
                to_email=user.email,
                subject="Nexora - Password Reset OTP",
                body=f"Your Nexora password reset code is {otp}. It expires in 5 minutes.",
            )

    return {
        "message": "If that email is registered, a password reset code will be sent shortly."
    }


def _validate_password_reset_otp(
    data: PasswordResetOTPVerify,
    db: Session,
) -> PasswordResetOTP:
    user = db.query(User).filter(User.email == data.email).first()
    if user is None:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP.")

    otp_record = (
        db.query(PasswordResetOTP)
        .filter(
            PasswordResetOTP.user_id == user.id,
            PasswordResetOTP.is_used.is_(False),
        )
        .order_by(PasswordResetOTP.created_at.desc())
        .with_for_update()
        .first()
    )
    if otp_record is None:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP.")

    if otp_record.attempts >= 5:
        raise HTTPException(status_code=429, detail="Too many OTP attempts. Request a new code.")

    if _as_utc(otp_record.expires_at) <= datetime.now(timezone.utc):
        otp_record.is_used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid or expired OTP.")

    if not verify_password(data.otp, otp_record.otp_hash):
        otp_record.attempts += 1
        if otp_record.attempts >= 5:
            otp_record.is_used = True
        db.commit()
        raise HTTPException(status_code=400, detail="Invalid or expired OTP.")

    return otp_record


@router.post("/verify-otp")
def verify_otp(
    data: PasswordResetOTPVerify,
    db: Session = Depends(get_db),
):
    _validate_password_reset_otp(data, db)
    db.commit()
    return {
        "message": "OTP verified successfully."
    }


@router.post("/reset-password")
def reset_password(
    data: PasswordReset,
    db: Session = Depends(get_db),
):
    otp_data = PasswordResetOTPVerify(email=data.email, otp=data.otp)
    otp_record = _validate_password_reset_otp(otp_data, db)
    user = db.query(User).filter(User.id == otp_record.user_id).first()
    if user is None:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP.")

    user.password = hash_password(data.new_password)
    otp_record.is_used = True
    now = datetime.now(timezone.utc)
    db.query(RefreshSession).filter(
        RefreshSession.user_id == user.id,
        RefreshSession.revoked_at.is_(None),
    ).update(
        {"revoked_at": now},
        synchronize_session=False,
    )
    db.commit()
    return {
        "message": "Password reset successfully."
    }