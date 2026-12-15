
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)

from app.db.database import get_db
from app.models.order import Order
from app.models.user import User

from app.core.dependencies import get_current_user, require_admin


router = APIRouter(tags=["Receipts"])


# Common function to generate PDF receipt
def generate_receipt_pdf(order: Order, customer: User):

    buffer = BytesIO()

    pdf = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=35,
        leftMargin=35,
        topMargin=35,
        bottomMargin=35
    )

    styles = getSampleStyleSheet()
    elements = []

    # Heading
    elements.append(
        Paragraph("NEXORA", styles["Title"])
    )

    elements.append(
        Paragraph("PAYMENT RECEIPT", styles["Heading2"])
    )

    elements.append(Spacer(1, 20))

    # Order and customer information
    details = [
        ["Receipt Number", f"NX-PAY-{order.order_number}"],
        ["Order Number", str(order.order_number)],
        ["Customer Name", order.full_name or "N/A"],
        ["Customer Email", customer.email or "N/A"],
        ["Phone Number", order.phone_number or "N/A"],
        ["Payment Method", order.payment_method.upper()],
        ["Payment Status", order.payment_status.upper()],
    ]

    details_table = Table(
        details,
        colWidths=[150, 350]
    )

    details_table.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("BACKGROUND", (0, 0), (0, -1), colors.lightgrey),
        ("PADDING", (0, 0), (-1, -1), 8),
    ]))

    elements.append(details_table)
    elements.append(Spacer(1, 20))

    # Product details
    elements.append(
        Paragraph("Product Details", styles["Heading2"])
    )

    product_data = [
        ["Product", "SKU", "Qty", "Unit Price", "Total"]
    ]

    for item in order.items:
        product_data.append([
            item.product_name or "N/A",
            item.sku or "N/A",
            str(item.quantity),
            f"Rs. {item.unit_price}",
            f"Rs. {item.item_total}"
        ])

    product_table = Table(
        product_data,
        colWidths=[145, 75, 40, 90, 90]
    )

    product_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("PADDING", (0, 0), (-1, -1), 7),
    ]))

    elements.append(product_table)
    elements.append(Spacer(1, 20))

    # Amount details
    amount_data = [
        ["Subtotal", f"Rs. {order.subtotal}"],
        ["Shipping Charge", f"Rs. {order.shipping_charge}"],
        ["COD Handling Charge", f"Rs. {order.cod_handling_charge}"],
        ["Discount", f"Rs. {order.discount}"],
        ["Total Paid", f"Rs. {order.total_amount}"],
    ]

    amount_table = Table(
        amount_data,
        colWidths=[300, 150]
    )

    amount_table.setStyle(TableStyle([
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("BACKGROUND", (0, -1), (-1, -1), colors.lightgrey),
        ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
        ("PADDING", (0, 0), (-1, -1), 8),
    ]))

    elements.append(amount_table)
    elements.append(Spacer(1, 25))

    elements.append(
        Paragraph(
            "Thank you for shopping with Nexora!",
            styles["Normal"]
        )
    )

    pdf.build(elements)

    buffer.seek(0)

    return buffer


# Admin: Download any paid order receipt
@router.get("/admin/payments/{order_id}/receipt/pdf")
def admin_download_receipt(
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

    customer = (
        db.query(User)
        .filter(User.id == order.user_id)
        .first()
    )

    if not customer:
        raise HTTPException(
            status_code=404,
            detail="Customer not found"
        )

    buffer = generate_receipt_pdf(order, customer)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition":
                f'attachment; filename="Nexora_Receipt_{order.order_number}.pdf"'
        }
    )


# Customer: Download only own paid order receipt
@router.get("/my-orders/{order_id}/receipt/pdf")
def customer_download_receipt(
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

    if order.payment_status != "paid":
        raise HTTPException(
            status_code=400,
            detail="Payment is not completed yet"
        )

    buffer = generate_receipt_pdf(order, current_user)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition":
                f'attachment; filename="Nexora_Receipt_{order.order_number}.pdf"'
        }
    )
