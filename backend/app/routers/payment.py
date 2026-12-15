from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.core.dependencies import require_admin
from app.db.database import get_db
from app.models.user import User
from app.models.order import Order
from sqlalchemy import func
from datetime import date, timedelta
from fastapi import HTTPException
router = APIRouter(prefix="/admin", tags=["Admin Payments"])


@router.get("/payments")
def get_all_payments(
    payment_method: str | None = Query(
        default=None,
        pattern="^(cod|online)$"
    ),
    payment_status: str | None = Query(
        default=None,
        pattern="^(pending|paid)$"
    ),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Order)

    # COD athva Online filter
    if payment_method:
        query = query.filter(
            Order.payment_method == payment_method
        )

    # Paid athva Pending filter
    if payment_status:
        query = query.filter(
            Order.payment_status == payment_status
        )

    payments = (
        query
        .order_by(Order.created_at.desc())
        .all()
    )

    return [
        {
            "order_id": order.id,
            "order_number": order.order_number,
            "customer_id": order.user_id,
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


@router.get("/payment-summary")
def get_payment_summary(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    sort_by: str = Query(
        default="latest",
        pattern="^(latest|oldest|highest|lowest)$"
    ),
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Order)

    # Date filter
    if start_date:
        query = query.filter(
            Order.created_at >= start_date
        )

    if end_date:
        query = query.filter(
            Order.created_at < end_date + timedelta(days=1)
        )

    if sort_by == "latest":
        query = query.order_by(Order.created_at.desc())

    elif sort_by == "oldest":
        query = query.order_by(Order.created_at.asc())

    elif sort_by == "highest":
        query = query.order_by(Order.total_amount.desc())

    elif sort_by == "lowest":
        query = query.order_by(Order.total_amount.asc())

    summary_query = query.order_by(None)
    total_orders = summary_query.count()

    paid_orders = summary_query.filter(
        Order.payment_status == "paid"
    ).count()

    pending_orders = summary_query.filter(
        Order.payment_status == "pending"
    ).count()

    total_paid_amount = summary_query.with_entities(
        func.coalesce(func.sum(Order.total_amount), 0)
    ).filter(
        Order.payment_status == "paid"
    ).scalar()

    cod_paid_amount = summary_query.with_entities(
        func.coalesce(func.sum(Order.total_amount), 0)
    ).filter(
        Order.payment_method == "cod",
        Order.payment_status == "paid"
    ).scalar()

    online_paid_amount = summary_query.with_entities(
        func.coalesce(func.sum(Order.total_amount), 0)
    ).filter(
        Order.payment_method == "online",
        Order.payment_status == "paid"
    ).scalar()

    pending_amount = summary_query.with_entities(
        func.coalesce(func.sum(Order.total_amount), 0)
    ).filter(
        Order.payment_status == "pending"
    ).scalar()

    return {
        "start_date": start_date,
        "end_date": end_date,
        "total_orders": total_orders,
        "paid_orders": paid_orders,
        "pending_orders": pending_orders,
        "total_paid_amount": total_paid_amount,
        "cod_paid_amount": cod_paid_amount,
        "online_paid_amount": online_paid_amount,
        "pending_amount": pending_amount,
        "sort_by": sort_by
    }


@router.get("/payments/{order_id}")
def get_payment_details(
    order_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    order = (
        db.query(Order)
        .filter(Order.id == order_id)
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Payment order not found"
        )

    return {
        "order_id": order.id,
        "order_number": order.order_number,
        "customer_id": order.user_id,
        "payment_method": order.payment_method,
        "payment_status": order.payment_status,
        "order_status": order.order_status,
        "subtotal": order.subtotal,
        "shipping_charge": order.shipping_charge,
        "cod_handling_charge": order.cod_handling_charge,
        "discount": order.discount,
        "total_amount": order.total_amount,
        "created_at": order.created_at,
        "updated_at": order.updated_at
    }



@router.get("/payments/{order_id}/receipt")
def get_payment_receipt(
    order_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    order = (
        db.query(Order)
        .filter(Order.id == order_id)
        .first()
    )

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    if order.payment_status != "paid":
        raise HTTPException(
            status_code=400,
            detail="Payment is not completed yet"
        )

    # Customer details
    customer = (
        db.query(User)
        .filter(User.id == order.user_id)
        .first()
    )

    # Product details from OrderItem snapshot
    items = [
        {
            "product_id": item.product_id,
            "product_name": item.product_name,
            "sku": item.sku,
            "image_url": item.image_url,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
            "item_total": item.item_total
        }
        for item in order.items
    ]

    return {
        "receipt_number": f"NX-PAY-{order.order_number}",

        "customer": {
            "customer_id": order.user_id,
            "name": order.full_name,
            "email": customer.email if customer else None,
            "phone": order.phone_number
        },

        "order": {
            "order_number": order.order_number,
            "order_status": order.order_status,
            "created_at": order.created_at
        },

        "payment": {
            "payment_method": order.payment_method,
            "payment_status": order.payment_status,
            "payment_date": order.updated_at
        },

        "products": items,

        "amount_details": {
            "subtotal": order.subtotal,
            "shipping_charge": order.shipping_charge,
            "cod_handling_charge": order.cod_handling_charge,
            "discount": order.discount,
            "total_paid": order.total_amount
        }
    }
