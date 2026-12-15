
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field
from typing import Literal

# Order place karva mate input
class OrderCreate(BaseModel):
    address_id: int = Field(gt=0)
    payment_method: str = Field(
        default="cod",
        pattern="^(cod|online)$"
    )


    # Buy Now mate optional fields
    buy_now_product_id: int | None = Field(default=None, gt=0)
    quantity: int = Field(default=1, gt=0)


# Order ni andar darek product ni details
class OrderItemOut(BaseModel):
    id: int
    product_id: int | None
    product_name: str
    sku: str | None
    image_url: str | None
    quantity: int
    unit_price: Decimal
    item_total: Decimal

    model_config = ConfigDict(from_attributes=True)


# Complete order response
class OrderOut(BaseModel):
    id: int
    order_number: str

    order_status: str
    payment_method: str
    payment_status: str

    # Price details
    subtotal: Decimal
    shipping_charge: Decimal
    cod_handling_charge: Decimal
    discount: Decimal
    total_amount: Decimal

    # Delivery address snapshot
    full_name: str
    phone_number: str
    house_number: str
    street: str
    landmark: str | None
    city: str
    state: str
    pincode: str
    country: str

    created_at: datetime

    # Purchased products
    items: list[OrderItemOut]

    model_config = ConfigDict(from_attributes=True)




class OrderStatusUpdate(BaseModel):
    order_status: Literal[
        "confirmed",
        "processing",
        "shipped",
        "out_for_delivery",
        "delivered",
        "returned"
    ]


