from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_refresh_token,
    verify_password,
)
from app.db.database import get_db
from app.models.refresh_session import RefreshSession
from app.models.user import User
from app.schemas.user import UserLogin


router = APIRouter(prefix="/admin", tags=["Admin Auth"])

REFRESH_COOKIE_NAME = "nexora_refresh_token"


@router.post("/login")
def admin_login(
    data: UserLogin,
    response: Response,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.email == data.email).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not verify_password(data.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admins can access this login",
        )

    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role,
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

    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=(
            settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
            if data.remember_me
            else None
        ),
        httponly=True,
        secure=settings.FRONTEND_URL.startswith("https://"),
        samesite="lax",
        path="/auth",
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
        },
    }
