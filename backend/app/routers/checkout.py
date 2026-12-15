from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.product import Product
from app.models.cart import Cart
from app.schemas.cart import BuyNowRequest
from app.schemas.cart import CartCheckoutRequest

router = APIRouter(
    prefix="/checkout",
    tags=["Checkout"]
)

def calculate_checkout_total(subtotal: Decimal, shipping_charge: Decimal):
    """
    COD ane Online payment mate alag total calculate kare chhe.
    """

    cod_handling_charge = settings.COD_HANDLING_CHARGE
    online_handling_charge = Decimal("0.00")

    cod_total = (
        subtotal
        + shipping_charge
        + cod_handling_charge
    )

    online_total = (
        subtotal
        + shipping_charge
        + online_handling_charge
    )

    return {
        "cod_handling_charge": cod_handling_charge,
        "online_handling_charge": online_handling_charge,
        "cod_total_amount": cod_total,
        "online_total_amount": online_total,
    }



# @router.post("/buy-now")
# def buy_now(
#     data: BuyNowRequest,
#     current_user: User = Depends(get_current_user),
#     db: Session = Depends(get_db),
# ):
#     product = db.query(Product).filter(
#         Product.id == data.product_id
#     ).first()

#     if not product:
#         raise HTTPException(
#             status_code=404,
#             detail="Product not found."
#         )

#     if not product.is_active:
#         raise HTTPException(
#             status_code=400,
#             detail="This product is not available."
#         )

#     if product.stock < data.quantity:

        
#         raise HTTPException(
#             status_code=400,
#             detail="Insufficient stock."
#         )

#     subtotal = product.selling_price * data.quantity
#     shipping_charge = settings.SHIPPING_CHARGE
#     cod_handling_charge = settings.COD_HANDLING_CHARGE

#     return {
#         "message": "Buy Now checkout details fetched successfully.",
#         "product_id": product.id,
#         "product_name": product.name,
#         "image_url": product.image_url,
#         "quantity": data.quantity,
#         "unit_price": product.selling_price,
#         "subtotal": subtotal,
#         "shipping_charge": shipping_charge,
#         "total_amount": subtotal + shipping_charge,
#         "cod_handling_charge": cod_handling_charge,
        
#     }



# @router.post("/cart")
# def checkout_cart(
#     current_user: User = Depends(get_current_user),
#     db: Session = Depends(get_db),
# ):
#     # 1. Logged-in user nu cart find karo
#     cart = db.query(Cart).filter(
#         Cart.user_id == current_user.id
#     ).first()

#     if not cart:
#         raise HTTPException(
#             status_code=404,
#             detail="Cart not found."
#         )

#     # 2. Cart empty chhe ke nahi check karo
#     if not cart.items:
#         raise HTTPException(
#             status_code=400,
#             detail="Your cart is empty."
#         )

#     checkout_items = []
#     subtotal = Decimal("0.00")

#     # 3. Cart na darek product ni details fetch karo
#     for item in cart.items:

#         product = item.product

#         # 4. Product active chhe ke nahi
#         if not product.is_active:
#             raise HTTPException(
#                 status_code=400,
#                 detail=f"{product.name} is not available."
#             )

#         # 5. Stock check
#         if product.stock < item.quantity:
#             raise HTTPException(
#                 status_code=400,
#                 detail=f"Insufficient stock for {product.name}."
#             )

#         # 6. Product nu total calculate karo
#         unit_price = product.selling_price
#         item_total = unit_price * item.quantity

#         subtotal += item_total

#         # 7. Checkout item details
#         checkout_items.append({
#             "product_id": product.id,
#             "product_name": product.name,
#             "image_url": product.image_url,
#             "quantity": item.quantity,
#             "unit_price": unit_price,
#             "item_total": item_total
#         })

#     # 8. Checkout summary return karo
#     shipping_charge = settings.SHIPPING_CHARGE

#     return {
#         "message": "Checkout details fetched successfully.",
#         "user_id": current_user.id,
#         "customer_name": current_user.name,
#         "phone_number": current_user.phone_number,
#         "items": checkout_items,
#         "total_items": len(checkout_items),
#         "subtotal": subtotal,
#         "shipping_charge": shipping_charge,
#         "total_amount": subtotal + shipping_charge,
#     }




# BUY NOW CHECKOUT
@router.post("/buy-now")
def buy_now(
    data: BuyNowRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product = db.query(Product).filter(
        Product.id == data.product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Product not found."
        )

    if not product.is_active:
        raise HTTPException(
            status_code=400,
            detail="This product is not available."
        )

    if data.quantity <= 0:
        raise HTTPException(
            status_code=400,
            detail="Quantity must be greater than zero."
        )

    if product.stock < data.quantity:
        raise HTTPException(
            status_code=400,
            detail="Insufficient stock."
        )

    subtotal = Decimal(str(product.selling_price)) * data.quantity
    shipping_charge = Decimal(str(settings.SHIPPING_CHARGE))

    payment_totals = calculate_checkout_total(
        subtotal,
        shipping_charge
    )

    return {
        "message": "Buy Now checkout details fetched successfully.",
        "product_id": product.id,
        "product_name": product.name,
        "image_url": product.image_url,
        "quantity": data.quantity,
        "unit_price": product.selling_price,
        "subtotal": subtotal,
        "shipping_charge": shipping_charge,

        # COD payment details
        "cod_handling_charge": payment_totals["cod_handling_charge"],
        "cod_total_amount": payment_totals["cod_total_amount"],

        # Online payment details
        "online_handling_charge": payment_totals["online_handling_charge"],
        "online_total_amount": payment_totals["online_total_amount"],
    }


# CART CHECKOUT
@router.post("/cart")
def checkout_cart(
    data: CartCheckoutRequest,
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

    if not cart.items:
        raise HTTPException(
            status_code=400,
            detail="Your cart is empty."
        )

    checkout_items = []
    subtotal = Decimal("0.00")

    for item in cart.items:

        product = item.product

        if not product.is_active:
            raise HTTPException(
                status_code=400,
                detail=f"{product.name} is not available."
            )

        if product.stock < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {product.name}."
            )

        unit_price = Decimal(str(product.selling_price))
        item_total = unit_price * item.quantity

        subtotal += item_total

        checkout_items.append({
            "product_id": product.id,
            "product_name": product.name,
            "image_url": product.image_url,
            "quantity": item.quantity,
            "unit_price": unit_price,
            "item_total": item_total
        })

    shipping_charge = Decimal(str(settings.SHIPPING_CHARGE))

    payment_totals = calculate_checkout_total(
        subtotal,
        shipping_charge
    )

    return {
        "message": "Checkout details fetched successfully.",
        "user_id": current_user.id,
        "customer_name": current_user.name,
        "phone_number": current_user.phone_number,
        "items": checkout_items,
        "total_items": len(checkout_items),
        "subtotal": subtotal,
        "shipping_charge": shipping_charge,

        # COD payment details
        "cod_handling_charge": payment_totals["cod_handling_charge"],
        "cod_total_amount": payment_totals["cod_total_amount"],

        # Online payment details
        "online_handling_charge": payment_totals["online_handling_charge"],
        "online_total_amount": payment_totals["online_total_amount"],
    }