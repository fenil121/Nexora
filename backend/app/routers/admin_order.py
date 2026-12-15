
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from app.db.database import get_db
from app.core.dependencies import require_admin

from app.models.user import User
from app.models.order import Order

from app.schemas.order import OrderOut

from app.schemas.order import OrderOut, OrderStatusUpdate

router = APIRouter(
    prefix="/admin/orders",
    tags=["Admin Orders"]
)


@router.get("/", response_model=list[OrderOut])
def get_all_orders(
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    orders = (
        db.query(Order)
        .order_by(Order.created_at.desc())
        .all()
    )

    return orders



@router.put("/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int,
    data: OrderStatusUpdate,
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
            detail="Order not found."
        )

    # Current order status pramane next status validate karo
    allowed_transitions = {
        "pending": ["confirmed"],
        "confirmed": ["processing"],
        "processing": ["shipped"],
        "shipped": ["out_for_delivery"],
        "out_for_delivery": ["delivered"],
        "delivered": ["returned"],
    }

    allowed_statuses = allowed_transitions.get(
        order.order_status, []
    )

    if data.order_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot change order status from {order.order_status} to {data.order_status}."
        )

    order.order_status = data.order_status

# COD order delivered thay tyare payment paid karo
    if (
        order.order_status == "delivered"
        and order.payment_method == "cod"
    ):
        order.payment_status = "paid"

    db.commit()
    db.refresh(order)

    return order


@router.get("/filter", response_model=list[OrderOut])
def filter_orders(
    order_status: str | None = None,
    payment_status: str | None = None,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    query = db.query(Order)

    # Order status pramane filter
    if order_status:
        query = query.filter(
            Order.order_status == order_status
        )

    # Payment status pramane filter
    if payment_status:
        query = query.filter(
            Order.payment_status == payment_status
        )

    orders = query.order_by(
        Order.created_at.desc()
    ).all()

    return orders

@router.get("/paginated", response_model=list[OrderOut])
def get_paginated_orders(
    page: int = 1,
    limit: int = 10,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    # Page ane limit valid che ke nahi te check karo
    if page < 1 or limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Invalid page or limit."
        )

    # Ketla records skip karvana te calculate karo
    skip = (page - 1) * limit

    orders = (
        db.query(Order)
        .order_by(Order.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    return orders

@router.get("/search", response_model=list[OrderOut])
def search_orders(
    search: str,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    orders = (
        db.query(Order)
        .join(User, Order.user_id == User.id)
        .filter(
            (Order.order_number.ilike(f"%{search}%")) |
            (User.email.ilike(f"%{search}%"))
        )
        .order_by(Order.created_at.desc())
        .all()
    )

    return orders


@router.get("/{order_id}", response_model=OrderOut)
def get_admin_order_details(
    order_id: int,
    admin: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    order = db.query(Order).filter(
        Order.id == order_id
    ).first()

    if not order:
        raise HTTPException(
            status_code=404,
            detail="Order not found."
        )

    return order