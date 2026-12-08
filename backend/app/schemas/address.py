
from pydantic import BaseModel, ConfigDict, Field


class AddressCreate(BaseModel):

    full_name: str = Field(min_length=2, max_length=150)

    phone_number: str = Field(
        min_length=10,
        max_length=15,
        pattern=r"^\+?[0-9]{10,15}$"
    )

    house_number: str = Field(min_length=1, max_length=100)

    street: str = Field(min_length=2, max_length=200)

    landmark: str | None = Field(default=None, max_length=200)

    city: str = Field(min_length=2, max_length=100)

    state: str = Field(min_length=2, max_length=100)

    pincode: str = Field(
        min_length=6,
        max_length=10,
        pattern=r"^[0-9]{6,10}$"
    )

    country: str = Field(default="India", max_length=100)

    is_default: bool = False


class AddressUpdate(BaseModel):

    full_name: str | None = Field(default=None, min_length=2, max_length=150)

    phone_number: str | None = Field(
        default=None,
        min_length=10,
        max_length=15,
        pattern=r"^\+?[0-9]{10,15}$"
    )

    house_number: str | None = Field(default=None, min_length=1, max_length=100)

    street: str | None = Field(default=None, min_length=2, max_length=200)

    landmark: str | None = Field(default=None, max_length=200)

    city: str | None = Field(default=None, min_length=2, max_length=100)

    state: str | None = Field(default=None, min_length=2, max_length=100)

    pincode: str | None = Field(
        default=None,
        min_length=6,
        max_length=10,
        pattern=r"^[0-9]{6,10}$"
    )

    country: str | None = Field(default=None, max_length=100)

    is_default: bool | None = None


class AddressOut(BaseModel):

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    full_name: str
    phone_number: str
    house_number: str
    street: str
    landmark: str | None
    city: str
    state: str
    pincode: str
    country: str
    is_default: bool
