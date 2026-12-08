
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    brand: str | None = Field(default=None, max_length=100)
    sku: str = Field(min_length=2, max_length=100)

    price: Decimal = Field(gt=0)
    selling_price: Decimal = Field(gt=0)
    stock: int = Field(ge=0)

    category_id: int = Field(gt=0)
    image_url: str | None = None

    specifications: dict = Field(default_factory=dict)

    is_active: bool = True
    is_featured: bool = False


class ProductOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    brand: str | None
    sku: str
    price: Decimal
    selling_price: Decimal
    stock: int
    category_id: int
    image_url: str | None
    specifications: dict
    is_active: bool
    is_featured: bool



class ProductUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    description: str | None = None
    brand: str | None = Field(default=None, max_length=100)
    sku: str = Field(min_length=2, max_length=100)

    price: Decimal = Field(gt=0)
    selling_price: Decimal = Field(gt=0)
    stock: int = Field(ge=0)

    category_id: int = Field(gt=0)
    image_url: str | None = None

    specifications: dict = Field(default_factory=dict)

    is_active: bool = True
    is_featured: bool = False
