from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.product_review import ProductReview
from app.models.product import Product
from app.models.user import User
from app.schemas.product_review import (
    ProductReviewCreate,
    ProductReviewPublicResponse,
    ProductReviewResponse,
    ProductReviewPermissionResponse,
    ProductRatingSummaryResponse
)
from app.core.dependencies import get_current_user
from app.models.order import Order
from app.models.order_item import OrderItem

router = APIRouter(
    prefix="/reviews",
    tags=["Product Reviews"]
)


@router.post( "/{product_id}",response_model=ProductReviewResponse,status_code=status.HTTP_201_CREATED)
def create_product_review(
    product_id: int,
    review_data: ProductReviewCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only customer can add review
    if current_user.role != "customer":
        raise HTTPException(
            status_code=403,
            detail="Only customers can add product reviews"
        )

    # Check whether product exists and is active
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.is_active == True
    ).first()

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

# Check whether customer has purchased and received this product
    purchased_product = (
        db.query(OrderItem)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(
            Order.user_id == current_user.id,
            OrderItem.product_id == product_id,
            Order.order_status == "delivered"
        )
        .first()
    )

    if purchased_product is None:
        raise HTTPException(
            status_code=403,
            detail="You can review only products you have purchased and received"
        )

    # Check whether user has already reviewed this product
    existing_review = db.query(ProductReview).filter(
        ProductReview.user_id == current_user.id,
        ProductReview.product_id == product_id
    ).first()

    if existing_review:
        raise HTTPException(
            status_code=400,
            detail="You have already reviewed this product"
        )

    # Create new review
    new_review = ProductReview(
        user_id=current_user.id,
        product_id=product_id,
        rating=review_data.rating,
        review=review_data.review
    )

    db.add(new_review)
    db.commit()
    db.refresh(new_review)

    return new_review


@router.get("/permission/{product_id}",response_model=ProductReviewPermissionResponse)
def check_review_permission(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only customer can review
    if current_user.role != "customer":
        raise HTTPException(
            status_code=403,
            detail="Only customers can review products"
        )

    # Check product exists
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.is_active == True
    ).first()

    if product is None:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    # Check delivered purchase
    purchased_product = (
        db.query(OrderItem)
        .join(Order, Order.id == OrderItem.order_id)
        .filter(
            Order.user_id == current_user.id,
            OrderItem.product_id == product_id,
            Order.order_status == "delivered"
        )
        .first()
    )

    if purchased_product is None:
        return {
            "can_review": False,
            "has_reviewed": False,
            "message": "Purchase and receive this product before reviewing"
        }

    # Check existing review
    existing_review = db.query(ProductReview).filter(
        ProductReview.user_id == current_user.id,
        ProductReview.product_id == product_id
    ).first()

    if existing_review:
        return {
            "can_review": False,
            "has_reviewed": True,
            "message": "You have already reviewed this product"
        }

    return {
        "can_review": True,
        "has_reviewed": False,
        "message": "You can review this product"
    }



@router.delete("/{review_id}")
def delete_product_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Only customer can delete review
    if current_user.role != "customer":
        raise HTTPException(
            status_code=403,
            detail="Only customers can delete reviews"
        )

    # Find review belonging to logged-in customer
    review = db.query(ProductReview).filter(
        ProductReview.id == review_id,
        ProductReview.user_id == current_user.id
    ).first()

    if review is None:
        raise HTTPException(
            status_code=404,
            detail="Review not found"
        )

    # Delete review
    db.delete(review)
    db.commit()

    return {
        "message": "Product review deleted successfully"
    }


@router.get( "/{product_id}",response_model=list[ProductReviewPublicResponse])
def get_product_reviews(
    product_id: int,
    db: Session = Depends(get_db)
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

    # Get all reviews with customer names
    reviews = (
        db.query(
            ProductReview.id,
            User.name.label("customer_name"),
            ProductReview.rating,
            ProductReview.review,
            ProductReview.created_at
        )
        .join(User, User.id == ProductReview.user_id)
        .filter(ProductReview.product_id == product_id)
        .order_by(desc(ProductReview.created_at))
        .all()
    )

    return reviews


@router.get(
    "/summary/{product_id}",
    response_model=ProductRatingSummaryResponse
)
def get_product_rating_summary(
    product_id: int,
    db: Session = Depends(get_db)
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

    # Calculate average rating and total reviews
    summary = db.query(
        func.avg(ProductReview.rating).label("average_rating"),
        func.count(ProductReview.id).label("total_reviews")
    ).filter(
        ProductReview.product_id == product_id
    ).first()

    return {
        "product_id": product_id,
        "average_rating": summary.average_rating,
        "total_reviews": summary.total_reviews
    }


@router.get(
    "/my-review/{product_id}",
    response_model=ProductReviewResponse | None
)
def get_my_product_review(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != "customer":
        raise HTTPException(
            status_code=403,
            detail="Only customers can access their reviews"
        )

    review = db.query(ProductReview).filter(
        ProductReview.product_id == product_id,
        ProductReview.user_id == current_user.id
    ).first()

    return review