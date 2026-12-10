from html import escape

from app.services.email_service import send_email


def send_order_confirmation_email(order, customer_email: str):

    # 1. Generate order items HTML
    items_html = ""

    for item in order.items:

        product_name = escape(str(item.product_name))

        image_html = ""

        if item.image_url and item.image_url.startswith(
            ("http://", "https://")
        ):
            image_url = escape(item.image_url, quote=True)

            image_html = f"""
                <img
                    src="{image_url}"
                    alt="{product_name}"
                    width="65"
                    height="65"
                    style="
                        object-fit: contain;
                        border-radius: 8px;
                    "
                />
            """

        items_html += f"""
            <tr>
                <td style="padding: 15px; border-bottom: 1px solid #eeeeee;">
                    {image_html}
                </td>

                <td style="padding: 15px; border-bottom: 1px solid #eeeeee;">
                    <strong>{product_name}</strong>
                    <br>
                    <span style="color: #777777;">
                        SKU: {escape(str(item.sku or "N/A"))}
                    </span>
                </td>

                <td style="padding: 15px; text-align: center; border-bottom: 1px solid #eeeeee;">
                    {item.quantity}
                </td>

                <td style="padding: 15px; text-align: right; border-bottom: 1px solid #eeeeee;">
                    ₹{item.unit_price:,.2f}
                </td>

                <td style="padding: 15px; text-align: right; border-bottom: 1px solid #eeeeee;">
                    ₹{item.item_total:,.2f}
                </td>
            </tr>
        """

    # 2. Delivery address
    address = f"""
        {escape(str(order.full_name))}<br>
        {escape(str(order.house_number))},
        {escape(str(order.street))}<br>
        {escape(str(order.landmark or ""))}<br>
        {escape(str(order.city))},
        {escape(str(order.state))} -
        {escape(str(order.pincode))}<br>
        {escape(str(order.country))}<br>
        Phone: {escape(str(order.phone_number))}
    """

    # 3. HTML email
    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>

    <body style="
        margin: 0;
        padding: 20px;
        background-color: #f5f5f5;
        font-family: Arial, sans-serif;
    ">

        <div style="
            max-width: 750px;
            margin: auto;
            background-color: #ffffff;
            border-radius: 12px;
            overflow: hidden;
        ">

            <div style="
                background-color: #49352f;
                color: white;
                padding: 30px;
                text-align: center;
            ">
                <h1 style="margin: 0;">NEXORA</h1>
                <p style="margin-bottom: 0;">
                    Order Confirmation
                </p>
            </div>

            <div style="padding: 30px;">

                <h2 style="color: #333333;">
                    Thank you for your order!
                </h2>

                <p style="color: #666666;">
                    Your order has been successfully placed.
                    We will notify you when your order is shipped.
                </p>

                <div style="
                    background-color: #f7f4f2;
                    padding: 18px;
                    border-radius: 8px;
                    margin: 25px 0;
                ">
                    <p>
                        <strong>Order Number:</strong>
                        {escape(str(order.order_number))}
                    </p>

                    <p>
                        <strong>Order Status:</strong>
                        {escape(str(order.order_status).upper())}
                    </p>

                    <p>
                        <strong>Payment Method:</strong>
                        Cash on Delivery
                    </p>

                    <p>
                        <strong>Payment Status:</strong>
                        {escape(str(order.payment_status).upper())}
                    </p>
                </div>

                <h3 style="color: #49352f;">
                    Order Items
                </h3>

                <table style="
                    width: 100%;
                    border-collapse: collapse;
                    font-size: 13px;
                ">

                    <thead>
                        <tr style="
                            background-color: #f7f4f2;
                            text-align: left;
                        ">
                            <th style="padding: 12px;">Image</th>
                            <th style="padding: 12px;">Product</th>
                            <th style="padding: 12px;">Qty</th>
                            <th style="padding: 12px; text-align: right;">Price</th>
                            <th style="padding: 12px; text-align: right;">Total</th>
                        </tr>
                    </thead>

                    <tbody>
                        {items_html}
                    </tbody>

                </table>

                <h3 style="color: #49352f; margin-top: 30px;">
                    Price Summary
                </h3>

                <table style="width: 100%;">

                    <tr>
                        <td style="padding: 8px;">Subtotal</td>
                        <td style="padding: 8px; text-align: right;">
                            ₹{order.subtotal:,.2f}
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 8px;">Shipping Charge</td>
                        <td style="padding: 8px; text-align: right;">
                            ₹{order.shipping_charge:,.2f}
                        </td>
                    </tr>

                    <tr>
                        <td style="padding: 8px;">Discount</td>
                        <td style="padding: 8px; text-align: right;">
                            - ₹{order.discount:,.2f}
                        </td>
                    </tr>

                    <tr>
                        <td style="
                            padding: 15px 8px;
                            border-top: 2px solid #49352f;
                            font-size: 18px;
                        ">
                            <strong>Grand Total</strong>
                        </td>

                        <td style="
                            padding: 15px 8px;
                            border-top: 2px solid #49352f;
                            text-align: right;
                            font-size: 18px;
                            color: #49352f;
                        ">
                            <strong>₹{order.total_amount:,.2f}</strong>
                        </td>
                    </tr>

                </table>

                <h3 style="color: #49352f; margin-top: 30px;">
                    Delivery Address
                </h3>

                <div style="
                    background-color: #f7f4f2;
                    padding: 18px;
                    border-radius: 8px;
                    line-height: 1.8;
                    color: #555555;
                ">
                    {address}
                </div>

                <p style="
                    margin-top: 30px;
                    color: #777777;
                    text-align: center;
                ">
                    Thank you for shopping with Nexora!
                </p>

            </div>

            <div style="
                background-color: #49352f;
                color: white;
                padding: 18px;
                text-align: center;
                font-size: 12px;
            ">
                © Nexora. All rights reserved.
            </div>

        </div>

    </body>
    </html>
    """

    # 4. Plain text fallback
    plain_body = f"""
Thank you for shopping with Nexora!

Your order has been successfully placed.

Order Number: {order.order_number}
Order Status: {order.order_status}
Payment Method: Cash on Delivery
Payment Status: {order.payment_status}

Subtotal: ₹{order.subtotal}
Shipping: ₹{order.shipping_charge}
Discount: ₹{order.discount}
Grand Total: ₹{order.total_amount}

Thank you for choosing Nexora!
    """

    # 5. Send email
    send_email(
        to_email=customer_email,
        subject=f"Nexora - Order Confirmation ({order.order_number})",
        body=plain_body,
        html_body=html_body
    )