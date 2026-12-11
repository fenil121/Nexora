import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ListFilter, RefreshCw, Search } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
import "./orders.css";

const nextOrderStatuses = {
    pending: ["confirmed"],
    confirmed: ["processing"],
    processing: ["shipped"],
    shipped: ["out_for_delivery"],
    out_for_delivery: ["delivered"],
    delivered: ["returned"],
};

function formatStatus(status = "") {
    return status
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function formatPrice(value) {
    const price = Number(value);
    if (!Number.isFinite(price)) {
        return "—";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(price);
}

function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function AdminOrderAccess({ children }) {
    const navigate = useNavigate();
    const { isLoading, status, user } = useAuth();

    useEffect(() => {
        if (isLoading) {
            return;
        }
        if (status === "unauthenticated") {
            navigate("/admin/login", { replace: true });
        } else if (status === "authenticated" && user?.role !== "admin") {
            navigate("/", { replace: true });
        }
    }, [isLoading, navigate, status, user]);

    if (isLoading || (status === "authenticated" && user?.role !== "admin")) {
        return <main className="admin-orders-state" role="status">Checking administrator access...</main>;
    }
    if (status !== "authenticated") {
        return (
            <main className="admin-orders-state">
                <h1>Orders unavailable</h1>
                <p>Sign in as an administrator to manage orders.</p>
                <Link to="/admin/login">Admin sign in</Link>
            </main>
        );
    }
    return children;
}

function AdminOrdersPage() {
    return (
        <AdminOrderAccess>
            <AdminOrdersContent />
        </AdminOrderAccess>
    );
}

function AdminOrdersContent() {
    const { adminApiRequest } = useAuth();
    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState("");
    const [orderStatus, setOrderStatus] = useState("");
    const [paymentStatus, setPaymentStatus] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);

    const loadOrders = useCallback(async () => {
        try {
            setOrders(await adminApiRequest("/admin/orders/"));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load orders.");
        } finally {
            setIsLoading(false);
        }
    }, [adminApiRequest]);

    useEffect(() => {
        loadOrders();
    }, [loadOrders, reloadKey]);

    const orderStatuses = useMemo(
        () => [...new Set(orders.map((order) => order.order_status))].sort(),
        [orders],
    );
    const paymentStatuses = useMemo(
        () => [...new Set(orders.map((order) => order.payment_status))].sort(),
        [orders],
    );
    const filteredOrders = useMemo(() => {
        const query = search.trim().toLowerCase();
        return orders.filter((order) => {
            const matchesSearch = !query || [
                order.order_number,
                order.full_name,
                order.phone_number,
                order.city,
                order.pincode,
            ].some((value) => value?.toLowerCase().includes(query));
            return matchesSearch
                && (!orderStatus || order.order_status === orderStatus)
                && (!paymentStatus || order.payment_status === paymentStatus);
        });
    }, [orders, orderStatus, paymentStatus, search]);

    return (
        <div className="admin-orders-page">
            <AdminNavbar />
            <main className="admin-orders-content">
                <div className="admin-orders-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Orders</strong>
                </div>
                <header className="admin-orders-heading">
                    <div>
                        <span>STORE OPERATIONS</span>
                        <h1>Orders</h1>
                        <p>Review orders and update their fulfilment status.</p>
                    </div>
                    <strong>{isLoading ? "—" : orders.length} total</strong>
                </header>

                {error && (
                    <div className="admin-orders-error" role="alert">
                        <p>{error}</p>
                        <button
                            type="button"
                            className="icon-text"
                            onClick={() => {
                                setIsLoading(true);
                                setError("");
                                setReloadKey((key) => key + 1);
                            }}
                        >
                            <AppIcon icon={RefreshCw} size={14} /> Try again
                        </button>
                    </div>
                )}

                <section className="admin-orders-panel">
                    <div className="admin-orders-filters">
                        <label>
                            <span className="icon-field-label">
                                <AppIcon icon={Search} size={14} /> Search orders
                            </span>
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Order number, customer or phone"
                            />
                        </label>
                        <label>
                            <span className="icon-field-label">
                                <AppIcon icon={ListFilter} size={14} /> Order status
                            </span>
                            <select value={orderStatus} onChange={(event) => setOrderStatus(event.target.value)}>
                                <option value="">All statuses</option>
                                {orderStatuses.map((value) => (
                                    <option key={value} value={value}>{formatStatus(value)}</option>
                                ))}
                            </select>
                        </label>
                        <label>
                            <span className="icon-field-label">
                                <AppIcon icon={ListFilter} size={14} /> Payment status
                            </span>
                            <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}>
                                <option value="">All payment statuses</option>
                                {paymentStatuses.map((value) => (
                                    <option key={value} value={value}>{formatStatus(value)}</option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {isLoading ? (
                        <p className="admin-orders-state" role="status">Loading orders...</p>
                    ) : error ? null : !filteredOrders.length ? (
                        <p className="admin-orders-state">
                            {orders.length ? "No orders match these filters." : "No orders have been placed yet."}
                        </p>
                    ) : (
                        <div className="admin-orders-table-wrap">
                            <table className="admin-orders-table">
                                <thead>
                                    <tr>
                                        <th>Order</th>
                                        <th>Customer</th>
                                        <th>Date</th>
                                        <th>Total</th>
                                        <th>Order status</th>
                                        <th>Payment</th>
                                        <th>Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredOrders.map((order) => (
                                        <tr key={order.id}>
                                            <td><strong>{order.order_number}</strong></td>
                                            <td>{order.full_name}<small>{order.phone_number}</small></td>
                                            <td>{formatDate(order.created_at)}</td>
                                            <td>{formatPrice(order.total_amount)}</td>
                                            <td><span className="admin-order-status">{formatStatus(order.order_status)}</span></td>
                                            <td>
                                                <span>{formatStatus(order.payment_status)}</span>
                                                <small>{formatStatus(order.payment_method)}</small>
                                            </td>
                                            <td>
                                                <Link to={`/admin/orders/${order.id}`} className="icon-text">
                                                    Manage <AppIcon icon={ArrowRight} size={13} className="icon-arrow" />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}

function AdminOrderDetailsPage() {
    return (
        <AdminOrderAccess>
            <AdminOrderDetailsContent />
        </AdminOrderAccess>
    );
}

function AdminOrderDetailsContent() {
    const { orderId } = useParams();
    const { adminApiRequest } = useAuth();
    const [order, setOrder] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const loadOrder = useCallback(async () => {
        try {
            setOrder(await adminApiRequest(`/admin/orders/${orderId}`));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load this order.");
        } finally {
            setIsLoading(false);
        }
    }, [adminApiRequest, orderId]);

    useEffect(() => {
        loadOrder();
    }, [loadOrder]);

    function retryOrder() {
        setIsLoading(true);
        setError("");
        loadOrder();
    }

    async function updateStatus(nextStatus) {
        setIsSaving(true);
        setError("");
        setMessage("");
        try {
            const updated = await adminApiRequest(`/admin/orders/${order.id}/status`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ order_status: nextStatus }),
            });
            setOrder(updated);
            setMessage(`Order status updated to ${formatStatus(updated.order_status)}.`);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to update order status.");
        } finally {
            setIsSaving(false);
        }
    }

    const allowedStatuses = order ? nextOrderStatuses[order.order_status] || [] : [];

    return (
        <div className="admin-orders-page">
            <AdminNavbar />
            <main className="admin-orders-content">
                <div className="admin-orders-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <Link to="/admin/orders">Orders</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Details</strong>
                </div>
                {error && (
                    <div className="admin-orders-error" role="alert">
                        <p>{error}</p>
                        <button type="button" className="icon-text" onClick={retryOrder}>
                            <AppIcon icon={RefreshCw} size={14} /> Try again
                        </button>
                    </div>
                )}
                {message && <p className="admin-orders-success" role="status">{message}</p>}
                {isLoading ? (
                    <p className="admin-orders-state" role="status">Loading order...</p>
                ) : order ? (
                    <>
                        <header className="admin-orders-heading">
                            <div>
                                <span>ORDER DETAILS</span>
                                <h1>{order.order_number}</h1>
                                <p>Placed {formatDate(order.created_at)}</p>
                            </div>
                            <Link className="admin-order-back-link icon-text" to="/admin/orders">
                                <AppIcon icon={ArrowLeft} size={14} /> Back to orders
                            </Link>
                        </header>
                        <div className="admin-order-detail-grid">
                            <section className="admin-orders-panel">
                                <div className="admin-order-section-heading">
                                    <h2>Items</h2>
                                    <span>{order.items.length} item{order.items.length === 1 ? "" : "s"}</span>
                                </div>
                                <div className="admin-order-items">
                                    {order.items.map((item) => (
                                        <article key={item.id}>
                                            {item.image_url ? <img src={item.image_url} alt="" /> : <div className="admin-order-image-placeholder">NEXORA</div>}
                                            <div>
                                                <strong>{item.product_name}</strong>
                                                <small>SKU: {item.sku || "—"} · Qty {item.quantity}</small>
                                            </div>
                                            <strong>{formatPrice(item.item_total)}</strong>
                                        </article>
                                    ))}
                                </div>
                                <div className="admin-order-totals">
                                    <div><span>Subtotal</span><strong>{formatPrice(order.subtotal)}</strong></div>
                                    <div><span>Shipping</span><strong>{formatPrice(order.shipping_charge)}</strong></div>
                                    <div><span>Discount</span><strong>{formatPrice(order.discount)}</strong></div>
                                    <div><span>Total</span><strong>{formatPrice(order.total_amount)}</strong></div>
                                </div>
                            </section>
                            <aside className="admin-orders-panel admin-order-side-panel">
                                <section>
                                    <h2>Customer & delivery</h2>
                                    <strong>{order.full_name}</strong>
                                    <p>{order.phone_number}</p>
                                    <p>{order.house_number}, {order.street}{order.landmark ? `, ${order.landmark}` : ""}</p>
                                    <p>{order.city}, {order.state} {order.pincode}</p>
                                    <p>{order.country}</p>
                                </section>
                                <section>
                                    <h2>Order status</h2>
                                    <span className="admin-order-status">{formatStatus(order.order_status)}</span>
                                    {allowedStatuses.length ? (
                                        <label className="admin-order-status-control">
                                            <span>Move to next status</span>
                                            <select
                                                value=""
                                                disabled={isSaving}
                                                onChange={(event) => {
                                                    if (event.target.value) {
                                                        updateStatus(event.target.value);
                                                    }
                                                }}
                                            >
                                                <option value="">Select status</option>
                                                {allowedStatuses.map((value) => (
                                                    <option key={value} value={value}>{formatStatus(value)}</option>
                                                ))}
                                            </select>
                                        </label>
                                    ) : (
                                        <p className="admin-order-muted">No further status transition is available through the current API.</p>
                                    )}
                                </section>
                                <section>
                                    <h2>Payment</h2>
                                    <p><strong>{formatStatus(order.payment_status)}</strong></p>
                                    <p>{formatStatus(order.payment_method)}</p>
                                    <p className="admin-order-muted">Payment status is read-only until a backend update API is available.</p>
                                </section>
                            </aside>
                        </div>
                    </>
                ) : null}
            </main>
        </div>
    );
}

export { AdminOrderDetailsPage, AdminOrdersPage };
