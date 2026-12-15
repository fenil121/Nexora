import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { MapPin, PackageCheck, Plus } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { formatPrice } from "../storefront/catalog_utils";
import { notifyCartUpdated } from "../../services/cart_events";
import { CustomerLayout, AccountLinks, RequestError } from "./AccountShared";


function CheckoutPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { customerApiRequest } = useAuth();
    const buyNowProductId = Number(searchParams.get("buyNow")) || null;
    const requestedQuantity = Math.max(1, Number(searchParams.get("quantity")) || 1);
    const [checkout, setCheckout] = useState(null);
    const [addresses, setAddresses] = useState([]);
    const [addressId, setAddressId] = useState("");
    const [paymentMethod, setPaymentMethod] = useState("cod");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const loadCheckout = useCallback(async () => {
        try {
            const [summary, addressResults] = await Promise.all([
                buyNowProductId
                    ? customerApiRequest("/checkout/buy-now", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            product_id: buyNowProductId,
                            quantity: requestedQuantity,
                            payment_method: paymentMethod,
                        }),
                    })
                    : customerApiRequest("/checkout/cart", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ payment_method: paymentMethod }),
                    }),
                customerApiRequest("/address/"),
            ]);
            setCheckout(summary);
            setAddresses(addressResults);
            setAddressId((current) => (
                addressResults.some((address) => String(address.id) === current)
                    ? current
                    : String(addressResults.find((address) => address.is_default)?.id || addressResults[0]?.id || "")
            ));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to prepare checkout.");
        } finally {
            setIsLoading(false);
        }
    }, [buyNowProductId, customerApiRequest, paymentMethod, requestedQuantity]);

    useEffect(() => {
        loadCheckout();
    }, [loadCheckout]);

    function retryCheckout() {
        setIsLoading(true);
        setError("");
        loadCheckout();
    }

    async function placeOrder(event) {
        event.preventDefault();
        if (!addressId) {
            setError("Select a delivery address before placing your order.");
            return;
        }

        setError("");
        setIsSubmitting(true);
        try {
            const order = await customerApiRequest("/order/place", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    address_id: Number(addressId),
                    payment_method: paymentMethod,
                    ...(buyNowProductId
                        ? { buy_now_product_id: buyNowProductId, quantity: requestedQuantity }
                        : {}),
                }),
            });
            notifyCartUpdated();
            if (paymentMethod === "online") {
                try {
                    await customerApiRequest(`/order/${order.id}/payment`, { method: "POST" });
                } catch (paymentError) {
                    navigate(`/account/orders/${order.id}`, {
                        replace: true,
                        state: {
                            paymentError: paymentError instanceof Error
                                ? paymentError.message
                                : "Online payment could not be completed.",
                        },
                    });
                    return;
                }
            }
            navigate(`/account/orders/${order.id}`, {
                replace: true,
                state: {
                    orderPlaced: true,
                    onlinePaymentCompleted: paymentMethod === "online",
                },
            });
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to place your order.");
        } finally {
            setIsSubmitting(false);
        }
    }

    const checkoutItems = buyNowProductId && checkout
        ? [{
            product_id: checkout.product_id,
            product_name: checkout.product_name,
            image_url: checkout.image_url,
            quantity: requestedQuantity,
            unit_price: checkout.unit_price,
            item_total: Number(checkout.unit_price) * requestedQuantity,
        }]
        : checkout?.items || [];
    const total = Number(
        paymentMethod === "online"
            ? checkout?.online_total_amount ?? checkout?.total_amount ?? 0
            : checkout?.cod_total_amount ?? checkout?.total_amount ?? 0,
    );
    const handlingCharge = paymentMethod === "online"
        ? Number(checkout?.online_handling_charge ?? 0)
        : Number(checkout?.cod_handling_charge ?? 0);

    return (
        <CustomerLayout title="Checkout">
            <AccountLinks />
            <RequestError message={error} onRetry={retryCheckout} />
            {isLoading ? (
                <p className="customer-account-state" role="status">Preparing checkout...</p>
            ) : !checkoutItems.length && error ? null : !checkoutItems.length ? (
                <div className="customer-account-state">
                    <h2>Nothing to check out</h2>
                    <p>Add products to your cart before continuing.</p>
                    <Link to="/products">Browse products</Link>
                </div>
            ) : (
                <form className="customer-checkout-grid" onSubmit={placeOrder}>
                    <section className="customer-account-panel">
                        <div className="customer-panel-heading">
                            <h2>Delivery address</h2>
                            <Link to="/account/addresses" className="icon-text">
                                <AppIcon icon={MapPin} size={14} /> Manage addresses
                            </Link>
                        </div>
                        {addresses.length ? (
                            <div className="customer-address-options">
                                {addresses.map((address) => (
                                    <label className="customer-address-option" key={address.id}>
                                        <input
                                            type="radio"
                                            name="address"
                                            value={address.id}
                                            checked={addressId === String(address.id)}
                                            onChange={() => setAddressId(String(address.id))}
                                        />
                                        <span>
                                            <strong>{address.full_name}{address.is_default ? " · Default" : ""}</strong>
                                            <span>{address.house_number}, {address.street}{address.landmark ? `, ${address.landmark}` : ""}</span>
                                            <span>{address.city}, {address.state} {address.pincode}</span>
                                            <span>{address.phone_number}</span>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <div className="customer-account-state">
                                <p>Add an address to continue.</p>
                                <Link to="/account/addresses" className="icon-text">
                                    <AppIcon icon={Plus} size={14} /> Add delivery address
                                </Link>
                            </div>
                        )}
                        <div className="customer-payment-note">
                            <span>Payment method</span>
                            <div className="customer-address-options">
                                <label className="customer-address-option">
                                    <input
                                        type="radio"
                                        name="payment_method"
                                        value="cod"
                                        checked={paymentMethod === "cod"}
                                        onChange={() => {
                                            setIsLoading(true);
                                            setError("");
                                            setPaymentMethod("cod");
                                        }}
                                    />
                                    <span><strong>Cash on Delivery</strong></span>
                                </label>
                                <label className="customer-address-option">
                                    <input
                                        type="radio"
                                        name="payment_method"
                                        value="online"
                                        checked={paymentMethod === "online"}
                                        onChange={() => {
                                            setIsLoading(true);
                                            setError("");
                                            setPaymentMethod("online");
                                        }}
                                    />
                                    <span>
                                        <strong>Online payment</strong>
                                        <span>Payment is simulated; no money will be charged.</span>
                                    </span>
                                </label>
                            </div>
                        </div>
                    </section>
                    <aside className="customer-account-panel customer-order-summary">
                        <h2>Order summary</h2>
                        {checkoutItems.map((item) => (
                            <div className="customer-checkout-item" key={item.product_id}>
                                <span>{item.product_name} × {item.quantity}</span>
                                <strong>{formatPrice(item.item_total)}</strong>
                            </div>
                        ))}
                        <div><span>Shipping</span><strong>{formatPrice(Number(checkout.shipping_charge))}</strong></div>
                        {handlingCharge > 0 && (
                            <div>
                                <span>{paymentMethod === "cod" ? "Cash on Delivery fee" : "Payment handling fee"}</span>
                                <strong>{formatPrice(handlingCharge)}</strong>
                            </div>
                        )}
                        <div className="customer-summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
                        <button type="submit" className="icon-text" disabled={!addresses.length || isSubmitting}>
                            <AppIcon icon={PackageCheck} size={15} />
                            {isSubmitting
                                ? paymentMethod === "online" ? "Processing online payment..." : "Placing order..."
                                : paymentMethod === "online" ? "Place order & pay" : "Place order"}
                        </button>
                    </aside>
                </form>
            )}
        </CustomerLayout>
    );
}

export default CheckoutPage;
