from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.cart import Cart
from app.models.cart_item import CartItem
from app.models.product import Product

from app.schemas.cart import CartItemCreate, CartOut ,CartItemUpdate


router = APIRouter(
    prefix="/cart",
    tags=["Cart"]
)


def cart_response(cart: Cart):
    subtotal = sum(
        (
            (
                item.product.selling_price
                if item.product.selling_price is not None
                else item.product.price
            )
            * item.quantity
            for item in cart.items
        ),
        Decimal("0.00"),
    )
    shipping_charge = (
        settings.SHIPPING_CHARGE if cart.items else Decimal("0.00")
    )

    return {
        "id": cart.id,
        "user_id": cart.user_id,
        "items": cart.items,
        "subtotal": subtotal,
        "shipping_charge": shipping_charge,
        "total_amount": subtotal + shipping_charge,
    }


@router.post("/add",response_model=CartOut,status_code=status.HTTP_201_CREATED)
def add_to_cart(
    data: CartItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # 1. Product check
    product = db.query(Product).filter(
        Product.id == data.product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    # 2. Active product check
    if not product.is_active:
        raise HTTPException(
            status_code=400,
            detail="This product is not available."
        )

    # 3. Stock check
    if product.stock < data.quantity:
        raise HTTPException(
            status_code=400,
            detail="Insufficient stock."
        )

    # 4. Find customer's cart
    cart = db.query(Cart).filter(
        Cart.user_id == current_user.id
    ).first()

    # 5. Create cart if not exists
    if not cart:
        cart = Cart(user_id=current_user.id)
        db.add(cart)
        db.flush()

    # 6. Check whether product already exists in cart
    cart_item = db.query(CartItem).filter(
        CartItem.cart_id == cart.id,
        CartItem.product_id == product.id
    ).first()

    if cart_item:
        new_quantity = cart_item.quantity + data.quantity

        if new_quantity > product.stock:
            raise HTTPException(
                status_code=400,
                detail="Requested quantity exceeds available stock."
            )

        cart_item.quantity = new_quantity

    else:
        cart_item = CartItem(
            cart_id=cart.id,
            product_id=product.id,
            quantity=data.quantity
        )
        db.add(cart_item)

    db.commit()
    db.refresh(cart)

    return cart_response(cart)


@router.get("/", response_model=CartOut)
def get_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = db.query(Cart).filter(
        Cart.user_id == current_user.id
    ).first()

    if not cart:
        raise HTTPException(
            status_code=404,
            detail="Cart not found."
        )

    return cart_response(cart)

@router.put("/update/{item_id}")
def update_cart_quantity(
    item_id: int,
    data: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # 1. Find cart item belonging to current customer
    cart_item = (
        db.query(CartItem)
        .join(Cart)
        .filter(
            CartItem.id == item_id,
            Cart.user_id == current_user.id
        )
        .first()
    )

    if not cart_item:
        raise HTTPException(
            status_code=404,
            detail="Cart item not found."
        )

    # 2. Check available stock
    if data.quantity > cart_item.product.stock:
        raise HTTPException(
            status_code=400,
            detail="Requested quantity exceeds available stock."
        )

    # 3. Update quantity
    cart_item.quantity = data.quantity

    # 4. Save changes
    db.commit()
    db.refresh(cart_item)

    return {
        "message": "Cart quantity updated successfully.",
        "item_id": cart_item.id,
        "product_id": cart_item.product_id,
        "quantity": cart_item.quantity
    }


@router.delete("/delete", status_code=status.HTTP_200_OK)
def delete_cart(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cart = db.query(Cart).filter(
        Cart.user_id == current_user.id
    ).first()

    if not cart:
        raise HTTPException(
            status_code=404,
            detail="Cart not found."
        )

    db.delete(cart)
    db.commit()

    return {
        "message": "Cart deleted successfully."
    }