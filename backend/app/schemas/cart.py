
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class CartItemCreate(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(default=1, ge=1)


class CartItemUpdate(BaseModel):
    quantity: int = Field(ge=1)


class CartProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    price: Decimal
    selling_price: Decimal | None
    image_url: str | None


class CartItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    cart_id: int
    product_id: int
    quantity: int
    product: CartProductOut


class CartOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    items: list[CartItemOut] = Field(default_factory=list)
    subtotal: Decimal
    shipping_charge: Decimal
    total_amount: Decimal


class BuyNowRequest(BaseModel):
    product_id: int = Field(gt=0)
    quantity: int = Field(default=1, ge=1)
    payment_method: str = Field(
        default="cod",
        pattern="^(cod|online)$"
    )

class CartCheckoutRequest(BaseModel):
    payment_method: str = Field(
        default="cod",
        pattern="^(cod|online)$"
    )    