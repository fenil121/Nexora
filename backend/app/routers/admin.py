
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, BackgroundTasks, HTTPException, Depends, Response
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
from app.models.contact import ContactMessage
from app.schemas.contact import ContactMessageOut, ContactReplyCreate, ContactReplyOut
from app.models.contact_reply import ContactReply
from app.services.email_service import send_email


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
    total_categories = db.query(Category).filter(Category.parent_id.is_(None)).count()
    total_subcategories = (
    db.query(Category)
    .filter(Category.parent_id.isnot(None))
    .count()
)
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
            "total_subcategories": total_subcategories,
            "total_products": total_products,
        }
    }


@router.get(
    "/contact-messages",
    response_model=list[ContactMessageOut]
)
def get_all_contact_messages(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    messages = (
        db.query(ContactMessage)
        .order_by(ContactMessage.created_at.desc())
        .all()
    )

    return messages



@router.get(
    "/contact-messages/{message_id}",
    response_model=ContactMessageOut
)
def get_contact_message(
    message_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    contact_message = (
        db.query(ContactMessage)
        .filter(ContactMessage.id == message_id)
        .first()
    )

    if not contact_message:
        raise HTTPException(
            status_code=404,
            detail="Contact message not found"
        )

    return contact_message



@router.post(
    "/contact-messages/{message_id}/reply",
    response_model=ContactReplyOut,
    status_code=201
)
def reply_to_contact_message(
    message_id: int,
    reply_data: ContactReplyCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    # Find contact message
    contact_message = (
        db.query(ContactMessage)
        .filter(ContactMessage.id == message_id)
        .first()
    )

    if not contact_message:
        raise HTTPException(
            status_code=404,
            detail="Contact message not found"
        )

    # Save admin reply in database
    new_reply = ContactReply(
        contact_message_id=contact_message.id,
        admin_id=current_user.id,
        reply_message=reply_data.reply_message
    )

    contact_message.status = "replied"
    db.add(new_reply)
    db.commit()
    db.refresh(new_reply)

    # Send exactly the message written by admin
    background_tasks.add_task(
        send_email,
        contact_message.email,
        contact_message.subject,
        reply_data.reply_message
    )

    return new_reply
