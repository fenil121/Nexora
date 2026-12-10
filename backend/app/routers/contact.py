
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.contact import ContactMessage

from app.schemas.contact import ContactSubmit, ContactMessageOut


router = APIRouter(
    prefix="/contact",
    tags=["Contact"]
)


@router.post(
    "/submit",
    response_model=ContactMessageOut,
    status_code=status.HTTP_201_CREATED
)
def submit_contact_message(
    contact_data: ContactSubmit,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    new_message = ContactMessage(
        user_id=current_user.id,
        name=current_user.name,
        email=current_user.email,
        subject=contact_data.subject,
        message=contact_data.message
    )

    db.add(new_message)
    db.commit()
    db.refresh(new_message)

    return new_message
