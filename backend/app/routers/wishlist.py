
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.wishlist import Wishlist
from app.models.product import Product
from app.schemas.wishlist import WishlistCreate, WishlistOut
from app.core.dependencies import get_current_user

router = APIRouter(
    prefix="/wishlist",
    tags=["Wishlist"]
)


@router.post("/",response_model=WishlistOut,status_code=status.HTTP_201_CREATED)
def add_to_wishlist(
    data: WishlistCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Check product exists
    product = db.query(Product).filter(
        Product.id == data.product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found"
        )

    # Check product already exists in user's wishlist
    existing_item = db.query(Wishlist).filter(
        Wishlist.user_id == current_user.id,
        Wishlist.product_id == data.product_id
    ).first()

    if existing_item:
        raise HTTPException(
            status_code=400,
            detail="Product already exists in wishlist"
        )

    # Create wishlist item
    wishlist_item = Wishlist(
        user_id=current_user.id,
        product_id=data.product_id
    )

    db.add(wishlist_item)
    db.commit()
    db.refresh(wishlist_item)

    return wishlist_item



@router.get("/",response_model=list[WishlistOut])
def get_wishlist(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Logged-in user ni wishlist products melvo
    wishlist_items = db.query(Wishlist).filter(
        Wishlist.user_id == current_user.id
    ).order_by(
        Wishlist.created_at.desc()
    ).all()

    return wishlist_items


@router.delete("/{wishlist_id}")
def remove_from_wishlist(
    wishlist_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    # Current user ni wishlist item find karo
    wishlist_item = db.query(Wishlist).filter(
        Wishlist.id == wishlist_id,
        Wishlist.user_id == current_user.id
    ).first()

    if not wishlist_item:
        raise HTTPException(
            status_code=404,
            detail="Wishlist item not found"
        )

    # Wishlist mathi product remove karo
    db.delete(wishlist_item)
    db.commit()

    return {
        "message": "Product removed from wishlist successfully"
    }
