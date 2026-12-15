import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Truck, X } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { formatPrice } from "../storefront/catalog_utils";
import { CustomerLayout, AccountLinks, RequestError, formatStatus } from "./AccountShared";


function OrdersPage() {
    const { customerApiRequest } = useAuth();
    const [orders, setOrders] = useState([]);
    const [paymentHistory, setPaymentHistory] = useState([]);
    const [paymentHistoryError, setPaymentHistoryError] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isCancelling, setIsCancelling] = useState(null);

    const loadOrders = useCallback(async () => {
        try {
            setOrders(await customerApiRequest("/order/my-orders"));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load your orders.");
        } finally {
            setIsLoading(false);
        }

        try {
            setPaymentHistory(await customerApiRequest("/order/payment-history"));
            setPaymentHistoryError("");
        } catch (requestError) {
            setPaymentHistoryError(requestError instanceof Error
                ? requestError.message
                : "Unable to load payment history.");
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadOrders();
    }, [loadOrders]);

    function retryOrders() {
        setIsLoading(true);
        setError("");
        setPaymentHistoryError("");
        loadOrders();
    }

    const paidAmount = paymentHistory
        .filter((payment) => payment.payment_status === "paid")
        .reduce((total, payment) => total + Number(payment.total_amount), 0);

    async function cancelOrder(order) {
        if (!window.confirm(`Cancel order ${order.order_number}?`)) {
            return;
        }
        setIsCancelling(order.id);
        setError("");
        try {
            await customerApiRequest(`/order/${order.id}/cancel`, { method: "POST" });
            await loadOrders();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to cancel this order.");
        } finally {
            setIsCancelling(null);
        }
    }

    return (
        <CustomerLayout title="My orders">
            <AccountLinks />
            <RequestError message={error} onRetry={retryOrders} />
            {paymentHistoryError && (
                <p className="customer-account-error" role="alert">{paymentHistoryError}</p>
            )}
            {paymentHistory.length > 0 && (
                <section className="customer-account-panel customer-payment-history-summary">
                    <h2>Payment history</h2>
                    <div>
                        <span>{paymentHistory.length} order payments</span>
                        <strong>{formatPrice(paidAmount)} paid</strong>
                    </div>
                </section>
            )}
            {isLoading ? (
                <p className="customer-account-state" role="status">Loading orders...</p>
            ) : orders.length ? (
                <div className="customer-order-list">
                    {orders.map((order) => (
                        <article className="customer-account-panel customer-order-card" key={order.id}>
                            <div className="customer-order-card-heading">
                                <div>
                                    <span>Order {order.order_number}</span>
                                    <small>{new Date(order.created_at).toLocaleDateString()}</small>
                                </div>
                                <span className="customer-status-pill">{formatStatus(order.order_status)}</span>
                            </div>
                            <div className="customer-order-card-summary">
                                <span>{order.items.length} item{order.items.length === 1 ? "" : "s"}</span>
                                <strong>{formatPrice(order.total_amount)}</strong>
                                <span>Payment: {formatStatus(order.payment_status)}</span>
                            </div>
                            <div className="customer-inline-actions">
                                <Link to={`/account/orders/${order.id}`} className="icon-text">
                                    <AppIcon icon={Truck} size={14} /> View details & track
                                </Link>
                                {["pending", "confirmed"].includes(order.order_status) && (
                                    <button
                                        type="button"
                                        disabled={isCancelling === order.id}
                                        onClick={() => cancelOrder(order)}
                                    >
                                        <AppIcon icon={X} size={14} />
                                        {isCancelling === order.id ? "Cancelling..." : "Cancel order"}
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            ) : error ? null : (
                <div className="customer-account-state">
                    <h2>No orders yet</h2>
                    <p>Your orders will appear here after checkout.</p>
                    <Link to="/products" className="icon-text">
                        Browse products <AppIcon icon={ArrowRight} size={14} className="icon-arrow" />
                    </Link>
                </div>
            )}
        </CustomerLayout>
    );
}

export default OrdersPage;
