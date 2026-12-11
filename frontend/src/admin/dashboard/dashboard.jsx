import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    CircleAlert,
    Package,
    Tags,
    Layers3,
    ShoppingBag,
    RotateCcw,
    Truck,
    Clock3,
    ChevronDown,
    ArrowRight,
} from "lucide-react";

import { useAuth } from "../../context/auth_context";
import AppIcon from "../../components/AppIcon";
import AdminNavbar from "../navbar/navbar";
import "./dashboard.css";

const inventoryItems = [
    {
        label: "Total Products",
        key: "total_products",
        icon: Package,
        caption: "Products in your catalog",
        link: "/admin/products",
        linkText: "View products",
    },
    {
        label: "Total Categories",
        key: "total_categories",
        icon: Tags,
        caption: "Main product categories",
        link: "/admin/categories/add",
        linkText: "View categories",
    },
    {
        label: "Total Subcategories",
        key: "total_subcategories",
        icon: Layers3,
        caption: "Categories under main categories",
        link: "/admin/categories/add",
        linkText: "Manage categories",
    },
];

const orderSections = [
    {
        key: "cancelled",
        title: "Cancelled Orders",
        description: "Orders cancelled by customers or admin",
        icon: CircleAlert,
        color: "cancelled",
    },
    {
        key: "pending",
        title: "Pending Orders",
        description: "Orders waiting for confirmation",
        icon: Clock3,
        color: "pending",
    },
    {
        key: "returned",
        title: "Returned Orders",
        description: "Orders marked as returned",
        icon: RotateCcw,
        color: "returned",
    },
    {
        key: "delivered",
        title: "Delivered Orders",
        description: "Successfully delivered orders",
        icon: Truck,
        color: "delivered",
    },
];

const chartDefinitions = [
    {
        key: "all",
        title: "Total Orders",
        description: "All orders received by your store",
        color: "#6f4e37",
        icon: ShoppingBag,
    },
    {
        key: "returned",
        title: "Return Orders",
        description: "Orders currently marked as returned",
        color: "#8c82bd",
        icon: RotateCcw,
    },
    {
        key: "delivered",
        title: "Delivered Orders",
        description: "Orders successfully delivered",
        color: "#54857b",
        icon: Truck,
    },
    {
        key: "pending",
        title: "Pending Orders",
        description: "Orders waiting for confirmation",
        color: "#c18a50",
        icon: Clock3,
    },
];

function formatCurrency(value) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(value) || 0);
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatStatus(value) {
    return String(value || "")
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function getLocalDateKey(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return null;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getChartSeries(orders, filterKey) {
    const counts = new Map();

    orders.forEach((order) => {
        const status = String(order.order_status || "").toLowerCase();

        if (filterKey !== "all" && status !== filterKey) {
            return;
        }

        const date = getLocalDateKey(order.created_at);
        if (!date) return;

        counts.set(date, (counts.get(date) || 0) + 1);
    });

    const dates = [...counts.keys()].sort();

    return {
        dates,
        values: dates.map((date) => counts.get(date)),
        total: dates.reduce((sum, date) => sum + counts.get(date), 0),
    };
}

function OrdersChart({ definition, orders, loading, error }) {
    const data = useMemo(
        () => getChartSeries(orders, definition.key),
        [orders, definition.key],
    );

    const width = 560;
    const height = 210;
    const padding = { top: 18, right: 18, bottom: 38, left: 35 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;
    const maxValue = Math.max(...data.values, 1);

    const x = (index) => (
        data.values.length <= 1
            ? padding.left + plotWidth / 2
            : padding.left + (index / (data.values.length - 1)) * plotWidth
    );

    const y = (value) => (
        padding.top + plotHeight - (value / maxValue) * plotHeight
    );

    const points = data.values
        .map((value, index) => `${x(index)},${y(value)}`)
        .join(" ");

    const labelStep = Math.max(1, Math.ceil(data.dates.length / 6));

    return (
        <article className={`admin-overview-chart chart-${definition.key}`}>
            <div className="admin-overview-chart-heading">
                <div className="admin-chart-title-group">
                    <span className="admin-chart-icon">
                        <AppIcon icon={definition.icon} size={18} />
                    </span>
                    <div>
                        <h2>{definition.title}</h2>
                        <p>{definition.description}</p>
                    </div>
                </div>

                <strong className="admin-chart-total">
                    {loading || error ? "—" : data.total}
                </strong>
            </div>

            {loading ? (
                <div className="admin-chart-message">Loading chart...</div>
            ) : error ? (
                <div className="admin-chart-message">Chart data unavailable.</div>
            ) : data.dates.length === 0 ? (
                <div className="admin-chart-message">
                    No {definition.title.toLowerCase()} data available yet.
                </div>
            ) : (
                <div className="admin-chart-scroll">
                    <svg
                        className="admin-overview-svg"
                        viewBox={`0 0 ${width} ${height}`}
                        role="img"
                        aria-label={`${definition.title} by order creation date`}
                    >
                        {[0, Math.ceil(maxValue / 2), maxValue]
                            .filter((value, index, array) => array.indexOf(value) === index)
                            .map((tick) => (
                                <g key={tick}>
                                    <line
                                        x1={padding.left}
                                        x2={width - padding.right}
                                        y1={y(tick)}
                                        y2={y(tick)}
                                        className="admin-chart-gridline"
                                    />
                                    <text
                                        x={padding.left - 9}
                                        y={y(tick) + 4}
                                        textAnchor="end"
                                        className="admin-chart-axis-label"
                                    >
                                        {tick}
                                    </text>
                                </g>
                            ))}

                        <line
                            x1={padding.left}
                            x2={width - padding.right}
                            y1={height - padding.bottom}
                            y2={height - padding.bottom}
                            className="admin-chart-axis"
                        />

                        <polyline
                            points={points}
                            fill="none"
                            stroke={definition.color}
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        />

                        {data.values.map((value, index) => (
                            <circle
                                key={data.dates[index]}
                                cx={x(index)}
                                cy={y(value)}
                                r="4"
                                fill={definition.color}
                            >
                                <title>
                                    {`${data.dates[index]}: ${value} orders`}
                                </title>
                            </circle>
                        ))}

                        {data.dates.map((date, index) => (
                            index === 0 ||
                            index === data.dates.length - 1 ||
                            index % labelStep === 0
                        ) && (
                            <text
                                key={date}
                                x={x(index)}
                                y={height - 12}
                                textAnchor={
                                    index === 0
                                        ? "start"
                                        : index === data.dates.length - 1
                                            ? "end"
                                            : "middle"
                                }
                                className="admin-chart-axis-label"
                            >
                                {new Date(`${date}T00:00:00`).toLocaleDateString(
                                    "en-IN",
                                    { day: "numeric", month: "short" },
                                )}
                            </text>
                        ))}
                    </svg>
                </div>
            )}

            <div className="admin-chart-footer">
                <span
                    className="admin-chart-dot"
                    style={{ backgroundColor: definition.color }}
                />
                Orders grouped by creation date
            </div>
        </article>
    );
}

function OrderSection({ section, orders }) {
    const [isOpen, setIsOpen] = useState(false);

    const sectionOrders = useMemo(
        () => orders.filter(
            (order) =>
                String(order.order_status || "").toLowerCase() === section.key,
        ),
        [orders, section.key],
    );

    const totalAmount = sectionOrders.reduce(
        (sum, order) => sum + (Number(order.total_amount) || 0),
        0,
    );

    return (
        <section className={`admin-order-section order-${section.color}`}>
            <button
                type="button"
                className="admin-order-section-toggle"
                onClick={() => setIsOpen((current) => !current)}
                aria-expanded={isOpen}
            >
                <span className="admin-order-section-icon">
                    <AppIcon icon={section.icon} size={20} />
                </span>

                <span className="admin-order-section-info">
                    <strong>{section.title}</strong>
                    <small>{section.description}</small>
                </span>

                <span className="admin-order-section-stats">
                    <strong>{sectionOrders.length}</strong>
                    <small>{formatCurrency(totalAmount)}</small>
                </span>

                <span className={`admin-order-chevron ${isOpen ? "is-open" : ""}`}>
                    <AppIcon icon={ChevronDown} size={19} />
                </span>
            </button>

            {isOpen && (
                <div className="admin-order-section-content">
                    {sectionOrders.length === 0 ? (
                        <p className="admin-order-empty">
                            No {section.key} orders found.
                        </p>
                    ) : (
                        <div className="admin-order-table-wrap">
                            <table className="admin-order-table">
                                <thead>
                                    <tr>
                                        <th>Order Number</th>
                                        <th>Customer</th>
                                        <th>Order Date</th>
                                        <th>Amount</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sectionOrders.map((order) => (
                                        <tr key={order.id}>
                                            <td>
                                                <strong>{order.order_number || `#${order.id}`}</strong>
                                            </td>
                                            <td>{order.full_name || order.user?.name || "Customer"}</td>
                                            <td>{formatDate(order.created_at)}</td>
                                            <td className="admin-order-amount">
                                                {formatCurrency(order.total_amount)}
                                            </td>
                                            <td>
                                                <span className={`admin-order-status-pill status-${section.color}`}>
                                                    {formatStatus(order.order_status)}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}

function AdminDashboard() {
    const navigate = useNavigate();

    const {
        authError,
        adminApiRequest,
        isLoading,
        loadAdminDashboard,
        status,
        user,
    } = useAuth();

    const [dashboardData, setDashboardData] = useState(null);
    const [orders, setOrders] = useState([]);
    const [contactMessages, setContactMessages] = useState([]);
    const [dashboardError, setDashboardError] = useState("");
    const [contactMessagesError, setContactMessagesError] = useState("");
    const [isDashboardLoading, setIsDashboardLoading] = useState(true);
    const [isContactMessagesLoading, setIsContactMessagesLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (isLoading) return;

        if (status === "unauthenticated") {
            navigate("/admin/login", { replace: true });
        } else if (status === "authenticated" && user?.role !== "admin") {
            navigate("/", { replace: true });
        }
    }, [isLoading, navigate, status, user]);

    useEffect(() => {
        if (status !== "authenticated" || user?.role !== "admin") {
            return undefined;
        }

        let isCurrentRequest = true;

        Promise.all([
            loadAdminDashboard(),
            adminApiRequest("/admin/orders/"),
        ])
            .then(([result, orderResults]) => {
                if (!isCurrentRequest) return;

                setDashboardData(result);
                setOrders(Array.isArray(orderResults) ? orderResults : []);
            })
            .catch((error) => {
                if (!isCurrentRequest) return;

                setDashboardError(
                    error instanceof Error
                        ? error.message
                        : "Unable to load overview data.",
                );
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setIsDashboardLoading(false);
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [adminApiRequest, loadAdminDashboard, reloadKey, status, user?.role]);

    useEffect(() => {
        if (status !== "authenticated" || user?.role !== "admin") {
            return undefined;
        }

        let isCurrentRequest = true;
        adminApiRequest("/admin/contact-messages")
            .then((result) => {
                if (!Array.isArray(result)) {
                    throw new Error("The API returned an invalid contact message list.");
                }
                if (isCurrentRequest) {
                    setContactMessages(result);
                }
            })
            .catch((error) => {
                if (isCurrentRequest) {
                    setContactMessagesError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load contact messages.",
                    );
                }
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setIsContactMessagesLoading(false);
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [adminApiRequest, reloadKey, status, user?.role]);

    const orderSummary = useMemo(() => {
        return orderSections.reduce((summary, section) => {
            const matchingOrders = orders.filter(
                (order) =>
                    String(order.order_status || "").toLowerCase() === section.key,
            );

            summary[section.key] = {
                count: matchingOrders.length,
                amount: matchingOrders.reduce(
                    (sum, order) => sum + (Number(order.total_amount) || 0),
                    0,
                ),
            };

            return summary;
        }, {});
    }, [orders]);

    function refreshDashboard() {
        setIsDashboardLoading(true);
        setDashboardError("");
        setIsContactMessagesLoading(true);
        setContactMessagesError("");
        setReloadKey((key) => key + 1);
    }

    if (isLoading || (status === "authenticated" && user?.role !== "admin")) {
        return (
            <main className="admin-dashboard-loading" role="status">
                <span className="admin-loading-indicator" />
                Checking administrator access...
            </main>
        );
    }

    if (status !== "authenticated") {
        return (
            <main className="admin-dashboard-unavailable">
                <h1>Dashboard unavailable</h1>
                <p>{authError || "Unable to verify administrator access."}</p>
                <Link to="/admin/login">Return to admin sign in</Link>
            </main>
        );
    }

    return (
        <div className="admin-dashboard">
            <AdminNavbar />

            <main className="admin-dashboard-main">
                <div className="admin-dashboard-content">
                    <section className="admin-dashboard-heading">
                        <div>
                            <span className="admin-dashboard-eyebrow">
                                NEXORA ADMINISTRATION
                            </span>
                            <h1>Store Overview</h1>
                            <p>
                                Monitor your inventory, orders and store performance.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="admin-refresh-button"
                            onClick={refreshDashboard}
                            disabled={isDashboardLoading || isContactMessagesLoading}
                        >
                            Refresh overview
                        </button>
                    </section>

                    {dashboardError && (
                        <section
                            className="admin-analytics-notice admin-analytics-error"
                            role="alert"
                        >
                            <AppIcon icon={CircleAlert} size={20} />
                            <div>
                                <strong>Could not load overview data</strong>
                                <p>{dashboardError}</p>
                                <button
                                    type="button"
                                    className="admin-retry-button"
                                    onClick={refreshDashboard}
                                >
                                    Try again
                                </button>
                            </div>
                        </section>
                    )}

                    <section className="admin-overview-section">
                        <div className="admin-section-heading">
                            <div>
                                <span className="admin-section-eyebrow">INVENTORY</span>
                                <h2>Product Overview</h2>
                            </div>
                        </div>

                        <div className="admin-inventory-grid">
                            {inventoryItems.map((item) => (
                                <article className="admin-inventory-card" key={item.key}>
                                    <div className="admin-inventory-card-top">
                                        <span>{item.label}</span>
                                        <span className="admin-inventory-icon">
                                            <AppIcon icon={item.icon} size={19} />
                                        </span>
                                    </div>

                                    <strong className="admin-inventory-value">
                                        {isDashboardLoading
                                            ? "—"
                                            : dashboardData?.statistics?.[item.key] ?? "—"}
                                    </strong>

                                    <span className="admin-inventory-caption">
                                        {item.caption}
                                    </span>

                                    <Link to={item.link} className="admin-inventory-link">
                                        {item.linkText}
                                        <AppIcon icon={ArrowRight} size={14} />
                                    </Link>
                                </article>
                            ))}
                        </div>
                    </section>

                    <section className="admin-overview-section">
                        <div className="admin-section-heading">
                            <div>
                                <span className="admin-section-eyebrow">CUSTOMER SUPPORT</span>
                                <h2>Recent Contact Messages</h2>
                                <p>Latest inquiries submitted by your customers.</p>
                            </div>
                            <Link
                                to="/admin/contact-messages"
                                className="admin-message-view-all"
                            >
                                View all messages
                                <AppIcon icon={ArrowRight} size={14} />
                            </Link>
                        </div>

                        <div className="admin-message-list-card">
                            {isContactMessagesLoading ? (
                                <p className="admin-message-list-state" role="status">
                                    Loading contact messages...
                                </p>
                            ) : contactMessagesError ? (
                                <div className="admin-message-list-error" role="alert">
                                    <p>{contactMessagesError}</p>
                                    <button
                                        type="button"
                                        className="admin-retry-button"
                                        onClick={refreshDashboard}
                                    >
                                        Try again
                                    </button>
                                </div>
                            ) : contactMessages.length === 0 ? (
                                <p className="admin-message-list-state">
                                    No contact messages have been received yet.
                                </p>
                            ) : (
                                <div className="admin-message-table-wrap">
                                    <table className="admin-message-table">
                                        <thead>
                                            <tr>
                                                <th>Customer</th>
                                                <th>Subject</th>
                                                <th>Received</th>
                                                <th>Status</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {contactMessages.slice(0, 5).map((message) => {
                                                const messageStatus = String(message.status || "new").toLowerCase();
                                                return (
                                                    <tr key={message.id}>
                                                        <td>
                                                            <strong>{message.name}</strong>
                                                            <small>{message.email}</small>
                                                        </td>
                                                        <td>{message.subject}</td>
                                                        <td>{formatDate(message.created_at)}</td>
                                                        <td>
                                                            <span className={`admin-message-status ${messageStatus === "replied" ? "is-replied" : "is-new"}`}>
                                                                {formatStatus(messageStatus)}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <Link to={`/admin/contact-messages/${message.id}`}>
                                                                View
                                                            </Link>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="admin-overview-section">
                        <div className="admin-section-heading">
                            <div>
                                <span className="admin-section-eyebrow">ANALYTICS</span>
                                <h2>Order Performance</h2>
                                <p>Daily order trends based on order creation date.</p>
                            </div>
                        </div>

                        <div className="admin-overview-chart-grid">
                            {chartDefinitions.map((definition) => (
                                <OrdersChart
                                    key={definition.key}
                                    definition={definition}
                                    orders={orders}
                                    loading={isDashboardLoading}
                                    error={Boolean(dashboardError)}
                                />
                            ))}
                        </div>
                    </section>

                    <section className="admin-overview-section admin-order-overview">
                        <div className="admin-section-heading">
                            <div>
                                <span className="admin-section-eyebrow">ORDER MANAGEMENT</span>
                                <h2>Orders by Status</h2>
                                <p>
                                    Expand any status to see its orders and total order value.
                                </p>
                            </div>
                        </div>

                        <div className="admin-order-summary-grid">
                            {orderSections.map((section) => (
                                <article
                                    className={`admin-order-summary-card summary-${section.color}`}
                                    key={section.key}
                                >
                                    <span>{section.title}</span>
                                    <strong>
                                        {isDashboardLoading
                                            ? "—"
                                            : orderSummary[section.key]?.count ?? 0}
                                    </strong>
                                    <small>
                                        {isDashboardLoading
                                            ? "Loading amount..."
                                            : formatCurrency(orderSummary[section.key]?.amount ?? 0)}
                                    </small>
                                </article>
                            ))}
                        </div>

                        <div className="admin-order-sections">
                            {orderSections.map((section) => (
                                <OrderSection
                                    key={section.key}
                                    section={section}
                                    orders={orders}
                                />
                            ))}
                        </div>

                        {isDashboardLoading && (
                            <p className="admin-orders-loading">
                                Loading order information...
                            </p>
                        )}
                    </section>

                    <footer className="admin-dashboard-footer">
                        © 2026 Nexora Admin
                    </footer>
                </div>
            </main>
        </div>
    );
}

export default AdminDashboard;