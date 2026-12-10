
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


# Customer submits a contact message
class ContactSubmit(BaseModel):
    subject: str = Field(
        min_length=3,
        max_length=200
    )

    message: str = Field(
        min_length=10,
        max_length=5000
    )


# Admin creates a reply
class ContactReplyCreate(BaseModel):
    reply_message: str = Field(
        min_length=1,
        max_length=5000
    )


# Reply response
class ContactReplyOut(BaseModel):
    id: int
    admin_id: int | None
    reply_message: str
    sent_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Contact message response
class ContactMessageOut(BaseModel):
    id: int
    user_id: int
    name: str
    email: str
    subject: str
    message: str
    status: str
    created_at: datetime
    replies: list[ContactReplyOut] = []

    model_config = ConfigDict(from_attributes=True)
