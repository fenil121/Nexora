import logging
from datetime import datetime, timezone
from decimal import Decimal
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.core.dependencies import get_current_user

from app.models.user import User
from app.models.product import Product
from app.models.address import Address
from app.models.cart import Cart
from app.models.order import Order
from app.models.order_item import OrderItem
from fastapi import BackgroundTasks
from app.schemas.order import OrderCreate, OrderOut
from app.core.config import settings

from app.services.order_email_service import (
    send_order_confirmation_email
)


router = APIRouter(prefix="/order", tags=["Orders"])

logger = logging.getLogger(__name__)


@router.post(
    "/place",
    response_model=OrderOut,
    status_code=status.HTTP_201_CREATED
)
def place_order(
    data: OrderCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    try:
        # 1. Verify customer address
        address = db.query(Address).filter(
            Address.id == data.address_id,
            Address.user_id == current_user.id
        ).first()

        if not address:
            raise HTTPException(
                status_code=404,
                detail="Delivery address not found."
            )

        # 2. Check payment method
        payment_method = data.payment_method.lower()

        if payment_method == "cod":
            cod_handling_charge = Decimal("25.00")

        elif payment_method == "online":
            cod_handling_charge = Decimal("0.00")

        else:
            raise HTTPException(
                status_code=400,
                detail="Invalid payment method."
            )

        # 3. Get products from Buy Now or Cart
        cart = None

        if data.buy_now_product_id is not None:

            product = db.query(Product).filter(
                Product.id == data.buy_now_product_id
            ).with_for_update().first()

            if not product:
                raise HTTPException(
                    status_code=404,
                    detail="Product not found."
                )

            order_products = [(product, data.quantity)]

        else:

            cart = db.query(Cart).filter(
                Cart.user_id == current_user.id
            ).first()

            if not cart or not cart.items:
                raise HTTPException(
                    status_code=400,
                    detail="Your cart is empty."
                )

            order_products = []

            for cart_item in cart.items:

                product = db.query(Product).filter(
                    Product.id == cart_item.product_id
                ).with_for_update().first()

                if not product:
                    raise HTTPException(
                        status_code=404,
                        detail="A product in your cart was not found."
                    )

                order_products.append(
                    (product, cart_item.quantity)
                )

        # 4. Validate products and calculate subtotal
        subtotal = Decimal("0.00")

        for product, quantity in order_products:

            if not product.is_active:
                raise HTTPException(
                    status_code=400,
                    detail=f"{product.name} is not available."
                )

            if product.stock < quantity:
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock for {product.name}."
                )

            subtotal += product.selling_price * quantity

        shipping_charge = Decimal(str(settings.SHIPPING_CHARGE))
        discount = Decimal("0.00")

        total_amount = (
            subtotal
            + shipping_charge
            + cod_handling_charge
            - discount
        )

        # 5. Generate unique order number
        order_number = (
            f"NEX-{datetime.now(timezone.utc).strftime('%Y%m%d')}-"
            f"{uuid4().hex[:8].upper()}"
        )

        # 6. Create Order
        order = Order(
            order_number=order_number,
            user_id=current_user.id,
            address_id=address.id,

            order_status="pending",
            payment_method=payment_method,
            payment_status="pending",

            subtotal=subtotal,
            shipping_charge=shipping_charge,
            cod_handling_charge=cod_handling_charge,
            discount=discount,
            total_amount=total_amount,

            # Address snapshot
            full_name=address.full_name,
            phone_number=address.phone_number,
            house_number=address.house_number,
            street=address.street,
            landmark=address.landmark,
            city=address.city,
            state=address.state,
            pincode=address.pincode,
            country=address.country
        )

        db.add(order)
        db.flush()

        # 7. Create Order Items and reduce stock
        for product, quantity in order_products:

            item_total = (
                product.selling_price * quantity
            )

            order_item = OrderItem(
                order_id=order.id,
                product_id=product.id,

                product_name=product.name,
                sku=product.sku,
                image_url=product.image_url,

                quantity=quantity,
                unit_price=product.selling_price,
                item_total=item_total
            )

            db.add(order_item)

            product.stock -= quantity

        # 8. Clear cart only for Cart Checkout
        if cart is not None:
            db.delete(cart)

        # 9. Save order in database
        db.commit()
        db.refresh(order)

        # 10. Send order confirmation email
        # Email failure should not cancel the placed order
        try:

            background_tasks.add_task(
                send_order_confirmation_email,
                order=order,
                customer_email=current_user.email
            )

        except Exception:

            logger.exception(
                "Order confirmation email failed for order %s",
                order.order_number
            )

        return order

    except Exception:
        db.rollback()
        raise


@router.get("/my-orders", response_model=list[OrderOut])
def get_my_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    orders = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )

    return orders



@router.post("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # 1. Find customer's order
        order = (
            db.query(Order)
            .filter(
                Order.id == order_id,
                Order.user_id == current_user.id
            )
            .with_for_update()
            .first()
        )

        if not order:
            raise HTTPException(
                status_code=404,
                detail="Order not found."
            )

        # 2. Check whether order can be cancelled
        if order.order_status not in ["pending", "confirmed"]:
            raise HTTPException(
                status_code=400,
                detail="This order cannot be cancelled."
            )

        # 3. Restore product stock
        for item in order.items:
            if item.product_id is not None:
                product = (
                    db.query(Product)
                    .filter(Product.id == item.product_id)
                    .with_for_update()
                    .first()
                )

                if product:
                    product.stock += item.quantity

        # 4. Update order status
        order.order_status = "cancelled"

        # 5. Save changes
        db.commit()

        return {
            "message": "Order cancelled successfully.",
            "order_id": order.id,
            "order_number": order.order_number,
            "order_status": order.order_status
        }

    except Exception:
        db.rollback()
        raise


@router.get("/{order_id}/track")
def track_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order = (
        db.query(Order)
        .filter(
            Order.id == order_id,
            Order.user_id == current_user.id
        )
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found."
        )

    return {
        "order_id": order.id,
        "order_number": order.order_number,
        "order_status": order.order_status,
        "payment_status": order.payment_status,
        "created_at": order.created_at
    }


@router.post("/{order_id}/payment")
def online_payment(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    order = (
        db.query(Order)
        .filter(
            Order.id == order_id,
            Order.user_id == current_user.id
        )
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    if order.payment_method != "online":
        raise HTTPException(
            status_code=400,
            detail="This order is not an online payment order"
        )

    if order.payment_status == "paid":
        raise HTTPException(
            status_code=400,
            detail="Payment already completed"
        )

    if order.order_status == "cancelled":
        raise HTTPException(
            status_code=400,
            detail="Cancelled order cannot be paid"
        )

    # Demo payment only - no real money is deducted
    order.payment_status = "paid"

    db.commit()
    db.refresh(order)

    return {
        "message": "Payment successful",
        "order_id": order.id,
        "payment_status": order.payment_status
    }

@router.get("/payment-history")
def get_payment_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    payments = (
        db.query(Order)
        .filter(Order.user_id == current_user.id)
        .order_by(Order.created_at.desc())
        .all()
    )

    return [
        {
            "order_id": order.id,
            "order_number": order.order_number,
            "payment_method": order.payment_method,
            "payment_status": order.payment_status,
            "subtotal": order.subtotal,
            "shipping_charge": order.shipping_charge,
            "cod_handling_charge": order.cod_handling_charge,
            "total_amount": order.total_amount,
            "created_at": order.created_at
        }
        for order in payments
    ]
