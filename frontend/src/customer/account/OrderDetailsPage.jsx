import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { formatPrice } from "../storefront/catalog_utils";
import { downloadFile } from "../../services/download_file";
import { CustomerLayout, AccountLinks, RequestError, formatStatus } from "./AccountShared";


function OrderDetailsPage() {
    const { orderId } = useParams();
    const location = useLocation();
    const { customerApiRequest } = useAuth();
    const [order, setOrder] = useState(null);
    const [tracking, setTracking] = useState(null);
    const [error, setError] = useState(() => location.state?.paymentError || "");
    const [paymentNotice, setPaymentNotice] = useState(() => (
        location.state?.onlinePaymentCompleted ? "Payment completed. No money was charged." : ""
    ));
    const [isLoading, setIsLoading] = useState(true);
    const [isPaying, setIsPaying] = useState(false);
    const [isDownloadingReceipt, setIsDownloadingReceipt] = useState(false);

    const loadOrder = useCallback(async () => {
        try {
            const [orders, trackingResult] = await Promise.all([
                customerApiRequest("/order/my-orders"),
                customerApiRequest(`/order/${orderId}/track`),
            ]);
            const foundOrder = orders.find((item) => item.id === Number(orderId));
            if (!foundOrder) {
                throw new Error("Order not found.");
            }
            setOrder(foundOrder);
            setTracking(trackingResult);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load this order.");
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest, orderId]);

    useEffect(() => {
        loadOrder();
    }, [loadOrder]);

    function retryOrder() {
        setIsLoading(true);
        setError("");
        loadOrder();
    }

    async function completeOnlinePayment() {
        setIsPaying(true);
        setError("");
        try {
            await customerApiRequest(`/order/${orderId}/payment`, { method: "POST" });
            setPaymentNotice("Payment completed. No money was charged.");
            await loadOrder();
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Unable to complete the payment.");
        } finally {
            setIsPaying(false);
        }
    }

    async function downloadReceipt() {
        setIsDownloadingReceipt(true);
        setError("");
        try {
            const receipt = await customerApiRequest(
                `/my-orders/${orderId}/receipt/pdf`,
                { responseType: "blob" },
            );
            downloadFile(receipt, `Nexora_Receipt_${order.order_number}.pdf`);
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Unable to download this receipt.");
        } finally {
            setIsDownloadingReceipt(false);
        }
    }

    return (
        <CustomerLayout title="Order details">
            <AccountLinks />
            <RequestError message={error} onRetry={retryOrder} />
            {isLoading ? (
                <p className="customer-account-state" role="status">Loading order...</p>
            ) : order ? (
                <div className="customer-order-detail-grid">
                    <section className="customer-account-panel">
                        <div className="customer-panel-heading">
                            <h2>{order.order_number}</h2>
                            <span className="customer-status-pill">{formatStatus(tracking?.order_status)}</span>
                        </div>
                        <p className="customer-account-note">
                            Placed {new Date(order.created_at).toLocaleString()}
                        </p>
                        <div className="customer-order-items">
                            {order.items.map((item) => (
                                <article key={item.id}>
                                    {item.image_url ? <img src={item.image_url} alt="" /> : <div className="customer-cart-placeholder">NEXORA</div>}
                                    <div>
                                        <strong>{item.product_name}</strong>
                                        <span>Qty {item.quantity} · {formatPrice(item.unit_price)} each</span>
                                    </div>
                                    <strong>{formatPrice(item.item_total)}</strong>
                                </article>
                            ))}
                        </div>
                        <div className="customer-payment-note">
                            <strong>Payment: {formatStatus(tracking?.payment_status)}</strong>
                            <p>{formatStatus(order.payment_method)}</p>
                            {order.payment_method === "online" && (
                                <p>Payment is simulated; no money will be charged.</p>
                            )}
                        </div>
                        {paymentNotice && <p className="customer-account-success" role="status">{paymentNotice}</p>}
                        {order.payment_method === "online" && tracking?.payment_status === "pending" && (
                            <div className="customer-inline-actions">
                                <button
                                    type="button"
                                    disabled={isPaying}
                                    onClick={completeOnlinePayment}
                                >
                                    {isPaying ? "Processing payment..." : "Retry payment"}
                                </button>
                            </div>
                        )}
                        {tracking?.payment_status === "paid" && (
                            <div className="customer-inline-actions">
                                <button
                                    type="button"
                                    disabled={isDownloadingReceipt}
                                    onClick={downloadReceipt}
                                >
                                    {isDownloadingReceipt ? "Preparing receipt..." : "Download receipt"}
                                </button>
                            </div>
                        )}
                    </section>
                    <aside className="customer-account-panel customer-order-summary">
                        <h2>Delivery</h2>
                        <p><strong>{order.full_name}</strong></p>
                        <p>{order.house_number}, {order.street}{order.landmark ? `, ${order.landmark}` : ""}</p>
                        <p>{order.city}, {order.state} {order.pincode}, {order.country}</p>
                        <p>{order.phone_number}</p>
                        <div className="customer-summary-total">
                            <span>Order total</span>
                            <strong>{formatPrice(order.total_amount)}</strong>
                        </div>
                        <Link className="customer-primary-link icon-text" to="/account/orders">
                            <AppIcon icon={ArrowLeft} size={14} /> Back to my orders
                        </Link>
                    </aside>
                </div>
            ) : null}
        </CustomerLayout>
    );
}

export default OrderDetailsPage;
