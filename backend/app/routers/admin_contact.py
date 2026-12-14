from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import require_admin
from app.db.database import get_db
from app.models.contact import ContactMessage
from app.models.contact_reply import ContactReply
from app.models.user import User
from app.schemas.contact import ContactMessageOut, ContactReplyCreate, ContactReplyOut
from app.services.email_service import send_email


router = APIRouter(prefix="/admin", tags=["Admin Contact"])


@router.get("/contact-messages", response_model=list[ContactMessageOut])
def get_all_contact_messages(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    return db.query(ContactMessage).order_by(ContactMessage.created_at.desc()).all()


@router.get("/contact-messages/{message_id}", response_model=ContactMessageOut)
def get_contact_message(
    message_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    contact_message = db.query(ContactMessage).filter(
        ContactMessage.id == message_id
    ).first()
    if not contact_message:
        raise HTTPException(status_code=404, detail="Contact message not found")
    return contact_message


@router.post(
    "/contact-messages/{message_id}/reply",
    response_model=ContactReplyOut,
    status_code=201,
)
def reply_to_contact_message(
    message_id: int,
    reply_data: ContactReplyCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    contact_message = db.query(ContactMessage).filter(
        ContactMessage.id == message_id
    ).first()
    if not contact_message:
        raise HTTPException(status_code=404, detail="Contact message not found")

    new_reply = ContactReply(
        contact_message_id=contact_message.id,
        admin_id=current_user.id,
        reply_message=reply_data.reply_message,
    )
    contact_message.status = "replied"
    db.add(new_reply)
    db.commit()
    db.refresh(new_reply)

    background_tasks.add_task(
        send_email,
        contact_message.email,
        contact_message.subject,
        reply_data.reply_message,
    )
    return new_reply
