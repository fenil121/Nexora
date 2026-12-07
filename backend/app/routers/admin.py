
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, HTTPException, Depends, Response
from sqlalchemy.orm import Session

from app.schemas.user import UserLogin
from app.models.user import User
from app.models.refresh_session import RefreshSession
from app.db.database import get_db

from app.core.security import (
    verify_password,
    create_access_token,
    create_refresh_token,
    hash_refresh_token,
)
from app.core.config import settings
from app.models.category import Category
from app.models.product import Product
from app.core.dependencies import require_admin

router = APIRouter(prefix="/admin", tags=["Admin"])

REFRESH_COOKIE_NAME = "nexora_refresh_token"


@router.post("/login")
def admin_login(
    data: UserLogin,
    response: Response,
    db: Session = Depends(get_db),
):

    # Find admin by email
    user = db.query(User).filter(
        User.email == data.email
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Verify password
    if not verify_password(data.password, user.password):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    # Check admin role
    if user.role != "admin":
        raise HTTPException(
            status_code=403,
            detail="Only admins can access this login"
        )

    # Generate access token
    access_token = create_access_token({
        "sub": str(user.id),
        "role": user.role
    })

    # Generate refresh token
    now = datetime.now(timezone.utc)
    refresh_token = create_refresh_token()

    refresh_expires_at = now + timedelta(
        days=settings.REFRESH_TOKEN_EXPIRE_DAYS
    )

    # Save hashed refresh token in database
    db.add(
        RefreshSession(
            user_id=user.id,
            token_hash=hash_refresh_token(refresh_token),
            expires_at=refresh_expires_at,
            remember_me=data.remember_me,
        )
    )

    db.commit()

    # Set HTTP-only refresh cookie
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=(
            settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
            if data.remember_me else None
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
        }
    }



@router.get("/dashboard")
def admin_dashboard(
    current_admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    # Total customers count
    total_customers = db.query(User).filter(
        User.role == "customer"
    ).count()

    # Total admins count
    total_admins = db.query(User).filter(
        User.role == "admin"
    ).count()

    # Total categories count
    total_categories = db.query(Category).count()

    # Total products count
    total_products = db.query(Product).count()

    return {
        "message": "Admin dashboard data fetched successfully",
        "admin": {
            "id": current_admin.id,
            "name": current_admin.name,
            "email": current_admin.email,
        },
        "statistics": {
            "total_customers": total_customers,
            "total_admins": total_admins,
            "total_categories": total_categories,
            "total_products": total_products,
        }
    }
