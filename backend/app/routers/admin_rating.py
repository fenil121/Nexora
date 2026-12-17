
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.database import get_db
from app.core.dependencies import require_admin
from app.models.product_review import ProductReview
from app.models.user import User
from app.models.product import Product

from fastapi import HTTPException
from sqlalchemy import desc
router = APIRouter(
    prefix="/admin/reviews",
    tags=["Admin Reviews"]
)


@router.get("/products")
def get_products_rating_summary(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    results = (
        db.query(
            Product.id.label("product_id"),
            Product.name.label("product_name"),
            Product.image_url.label("image_url"),
            func.avg(ProductReview.rating).label("average_rating"),
            func.count(ProductReview.id).label("total_reviews")
        )
        .outerjoin(
            ProductReview,
            ProductReview.product_id == Product.id
        )
        .group_by(
            Product.id,
            Product.name,
            Product.image_url
        )
        .order_by(func.count(ProductReview.id).desc())
        .all()
    )

    return [
        {
            "product_id": item.product_id,
            "product_name": item.product_name,
            "image_url": item.image_url,
            "average_rating": round(float(item.average_rating), 2)
            if item.average_rating is not None else 0,
            "total_reviews": item.total_reviews
        }
        for item in results
    ]



@router.get("/products/{product_id}")
def get_admin_product_reviews(
    product_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):
    # Check whether product exists
    product = db.query(Product).filter(
        Product.id == product_id
    ).first()

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    # Get all reviews with customer details
    reviews = (
        db.query(
            ProductReview.id.label("review_id"),
            User.name.label("customer_name"),
            ProductReview.rating,
            ProductReview.review,
            ProductReview.created_at
        )
        .join(
            User,
            User.id == ProductReview.user_id
        )
        .filter(
            ProductReview.product_id == product_id
        )
        .order_by(
            desc(ProductReview.created_at)
        )
        .all()
    )

    return {
        "product_id": product.id,
        "product_name": product.name,
        "total_reviews": len(reviews),
        "reviews": [
            {
                "review_id": item.review_id,
                "customer_name": item.customer_name,
                "rating": item.rating,
                "review": item.review,
                "created_at": item.created_at
            }
            for item in reviews
        ]
    }
