from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    field_validator,
    model_validator,
)

class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone_number: str = Field(min_length=7, max_length=20)
    password: str = Field(min_length=3, max_length=72)
    confirm_password: str = Field(min_length=3, max_length=72)
    terms_accepted: bool

    @model_validator(mode="after")
    def validate_registration(self) -> "UserRegister":
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")

        if not self.terms_accepted:
            raise ValueError("Terms and Conditions must be accepted")

        return self


class UserLogin(BaseModel):
    email: EmailStr
    password: str
    remember_me: bool = False
    expected_role: Literal["customer", "admin"] | None = None


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    phone_number: str | None
    role: str





class UserProfileUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    phone_number: str | None = Field(default=None, min_length=7, max_length=20)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if not value:
            raise ValueError("Name cannot be empty")

        return value

    @field_validator("phone_number")
    @classmethod
    def normalize_phone_number(cls, value):
        if value is None:
            return None

        value = value.strip()
        return value or None


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class PasswordResetOTPVerify(BaseModel):
    email: EmailStr
    otp: str = Field(pattern=r"^\d{6}$")


class PasswordReset(BaseModel):
    email: EmailStr

    otp: str = Field(pattern=r"^\d{6}$")
    new_password: str = Field(min_length=8, max_length=72)