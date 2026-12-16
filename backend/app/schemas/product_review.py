from decimal import Decimal
from datetime import datetime

from pydantic import BaseModel, Field, ConfigDict


class ProductReviewCreate(BaseModel):
    rating: Decimal = Field(
        ge=1,
        le=5
    )

    review: str | None = None


class ProductReviewResponse(BaseModel):
    id: int
    user_id: int
    product_id: int
    rating: Decimal
    review: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProductReviewPermissionResponse(BaseModel):
    can_review: bool
    has_reviewed: bool
    message: str

class ProductReviewPublicResponse(BaseModel):
    id: int
    customer_name: str
    rating: Decimal
    review: str | None
    created_at: datetime

class ProductRatingSummaryResponse(BaseModel):
    product_id: int
    average_rating: Decimal | None
    total_reviews: int