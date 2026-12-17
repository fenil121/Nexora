
from pydantic import BaseModel, EmailStr, Field


# 1. Verify current password
class EmailChangePasswordVerify(BaseModel):
    password: str = Field(
        min_length=1,
        max_length=255
    )


# 2. Verify OTP sent to registered email
class EmailChangeOTPVerify(BaseModel):
    otp: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )


# 3. Submit new email + old email verification token
class NewEmailChangeRequest(BaseModel):
    new_email: EmailStr

    verification_token: str = Field(
        min_length=1,
        max_length=255
    )


# 4. Verify OTP sent to new email
class NewEmailOTPVerify(BaseModel):
    otp: str = Field(
        min_length=6,
        max_length=6,
        pattern=r"^\d{6}$"
    )
