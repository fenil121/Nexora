import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
import "./dashboard.css";

const overviewItems = [
    { label: "Total customers", key: "total_customers", icon: "♙" },
    { label: "Total admins", key: "total_admins", icon: "♙" },
    { label: "Incoming payment total", key: "incoming_payment_total", icon: "₹" },
    { label: "Total products", key: "total_products", icon: "▣" },
];

const chartColors = ["#6f4e37", "#8c82bd", "#54857b", "#c18a50", "#667fa0", "#aa5e5e", "#829653"];

function getStatusSeries(orders, field) {
    const countsByDate = new Map();
    const statusSet = new Set();
    orders.forEach((order) => {
        const createdAt = new Date(order.created_at);
        if (Number.isNaN(createdAt.getTime())) {
            throw new Error("An order has an invalid creation date, so the status trend cannot be plotted.");
        }

        const date = createdAt.toISOString().slice(0, 10);
        const status = order[field] || "unknown";
        if (!countsByDate.has(date)) {
            countsByDate.set(date, new Map());
        }
        const dailyCounts = countsByDate.get(date);
        dailyCounts.set(status, (dailyCounts.get(status) || 0) + 1);
        statusSet.add(status);
    });

    const dates = [...countsByDate.keys()].sort();
    const statuses = [...statusSet].sort();
    const series = statuses.map((status, index) => ({
        status,
        color: chartColors[index % chartColors.length],
        values: dates.map((date) => countsByDate.get(date).get(status) || 0),
    }));

    return { dates, series };
}

function getDailySalesSeries(orders) {
    const totalsByDate = new Map();
    orders.forEach((order) => {
        if (["cancelled", "returned"].includes(order.order_status?.toLowerCase())) {
            return;
        }

        const createdAt = new Date(order.created_at);
        const amount = Number(order.total_amount);
        if (Number.isNaN(createdAt.getTime()) || !Number.isFinite(amount)) {
            throw new Error("An order has invalid date or amount data, so daily sales cannot be plotted.");
        }

        const date = createdAt.toISOString().slice(0, 10);
        totalsByDate.set(date, (totalsByDate.get(date) || 0) + amount);
    });

    const dates = [...totalsByDate.keys()].sort();
    const values = dates.map((date) => totalsByDate.get(date));
    return {
        dates,
        series: dates.length
            ? [{ status: "Sales", color: "#8c82bd", values }]
            : [],
        total: values.reduce((sum, amount) => sum + amount, 0),
    };
}

function formatStatus(status) {
    return status
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function formatCurrency(value, compact = false) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        ...(compact
            ? { notation: "compact", maximumFractionDigits: 1 }
            : { maximumFractionDigits: 2 }),
    }).format(value);
}

function getIncomingPaymentTotal(orders) {
    let total = 0;
    for (const order of orders) {
        if (order.payment_status?.toLowerCase() !== "paid") {
            continue;
        }

        const amount = Number(order.total_amount);
        if (!Number.isFinite(amount)) {
            return { total: null, error: "A paid order has an invalid amount." };
        }
        total += amount;
        if (!Number.isFinite(total)) {
            return { total: null, error: "Paid order amounts exceed the supported total." };
        }
    }
    return { total, error: "" };
}

function formatChartDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
    });
}

function StatusChart({ title, description, orders, field, variant, isLoading, error, mode = "status" }) {
    let chartData = { dates: [], series: [], total: orders.length };
    let chartError = "";
    try {
        chartData = mode === "sales"
            ? getDailySalesSeries(orders)
            : { ...getStatusSeries(orders, field), total: orders.length };
    } catch (dataError) {
        chartError = dataError instanceof Error ? dataError.message : "Unable to plot status trends.";
    }

    const { dates, series, total } = chartData;
    const maxCount = Math.max(...series.flatMap(({ values }) => values), 1);
    const chartWidth = Math.max(520, dates.length * 72 + 76);
    const chartHeight = 250;
    const chartPadding = { top: 18, right: 18, bottom: 42, left: 36 };
    const plotWidth = chartWidth - chartPadding.left - chartPadding.right;
    const plotHeight = chartHeight - chartPadding.top - chartPadding.bottom;
    const xPosition = (index) => dates.length === 1
        ? chartPadding.left + plotWidth / 2
        : chartPadding.left + (index / (dates.length - 1)) * plotWidth;
    const yPosition = (value) => (
        chartPadding.top + plotHeight - (value / maxCount) * plotHeight
    );
    const yTicks = [...new Set([0, Math.round(maxCount / 2), maxCount])];
    const labelStep = Math.max(1, Math.ceil(dates.length / 7));
    const dateLabels = dates
        .map((date, index) => ({ date, index }))
        .filter(({ index }) => (
            index === 0 || index === dates.length - 1 || index % labelStep === 0
        ));
    const hasError = Boolean(error || chartError);

    return (
        <article className={`admin-status-chart admin-status-chart-${variant}`}>
            <header className="admin-status-chart-heading">
                <div>
                    <h2>{title}</h2>
                    <p>{description}</p>
                </div>
                <strong>{isLoading || hasError ? "—" : mode === "sales" ? formatCurrency(total) : total}</strong>
            </header>

            {isLoading ? (
                <p className="admin-status-chart-empty" role="status">
                    Loading {mode === "sales" ? "sales" : "status"} data...
                </p>
            ) : hasError ? (
                <p className="admin-status-chart-empty" role="alert">
                    {chartError || `${mode === "sales" ? "Sales" : "Status"} data could not be loaded.`}
                </p>
            ) : dates.length ? (
                <>
                    <div className="admin-line-chart-scroll">
                        <svg
                            className="admin-line-chart"
                            width={chartWidth}
                            height={chartHeight}
                            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                            role="img"
                            aria-label={mode === "sales"
                                ? `${title} total sales by order creation date`
                                : `${title} by current status over order creation dates`}
                        >
                            {yTicks.map((tick) => (
                                <g key={tick}>
                                    <line
                                        x1={chartPadding.left}
                                        x2={chartWidth - chartPadding.right}
                                        y1={yPosition(tick)}
                                        y2={yPosition(tick)}
                                        className="admin-line-chart-gridline"
                                    />
                                    <text
                                        x={chartPadding.left - 9}
                                        y={yPosition(tick) + 3}
                                        textAnchor="end"
                                        className="admin-line-chart-axis-label"
                                    >
                                        {mode === "sales" ? formatCurrency(tick, true) : tick}
                                    </text>
                                </g>
                            ))}
                            <line
                                x1={chartPadding.left}
                                x2={chartWidth - chartPadding.right}
                                y1={chartHeight - chartPadding.bottom}
                                y2={chartHeight - chartPadding.bottom}
                                className="admin-line-chart-axis"
                            />
                            {series.map((item) => {
                                const points = item.values.map((value, index) => (
                                    `${xPosition(index)},${yPosition(value)}`
                                ));
                                return (
                                    <g key={item.status}>
                                        <polyline
                                            points={points.join(" ")}
                                            fill="none"
                                            stroke={item.color}
                                            strokeWidth="2.5"
                                            strokeLinejoin="round"
                                            strokeLinecap="round"
                                        />
                                        {item.values.map((value, index) => (
                                            <circle
                                                key={dates[index]}
                                                cx={xPosition(index)}
                                                cy={yPosition(value)}
                                                r="3.5"
                                                fill={item.color}
                                            >
                                                <title>
                                                    `${formatStatus(item.status)} · ${dates[index]}: ${
                                                        mode === "sales" ? formatCurrency(value) : value
                                                    }`
                                                </title>
                                            </circle>
                                        ))}
                                    </g>
                                );
                            })}
                            {dateLabels.map(({ date, index }) => (
                                <text
                                    key={date}
                                    x={xPosition(index)}
                                    y={chartHeight - 14}
                                    textAnchor={index === 0 ? "start" : index === dates.length - 1 ? "end" : "middle"}
                                    className="admin-line-chart-axis-label"
                                >
                                    {formatChartDate(date)}
                                </text>
                            ))}
                        </svg>
                    </div>
                    <ul className="admin-line-chart-legend">
                        {series.map((item) => (
                            <li key={item.status}>
                                <span style={{ backgroundColor: item.color }} aria-hidden="true" />
                                {formatStatus(item.status)}
                            </li>
                        ))}
                    </ul>
                </>
            ) : (
                <p className="admin-status-chart-empty">
                    {mode === "sales" ? "No sales orders in current data." : "No order data available yet."}
                </p>
            )}
            <p className="admin-status-chart-total">
                {isLoading || hasError
                    ? mode === "sales" ? "Daily sales value" : "Order status over creation dates"
                    : mode === "sales"
                        ? "Total order value by creation date (excluding cancelled and returned)"
                        : `${total} orders in current data`}
            </p>
        </article>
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
    const [dashboardError, setDashboardError] = useState("");
    const [isDashboardLoading, setIsDashboardLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const incomingPayments = getIncomingPaymentTotal(orders);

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
                if (isCurrentRequest) {
                    setDashboardData(result);
                    setOrders(orderResults);
                }
            })
            .catch((error) => {
                if (isCurrentRequest) {
                    setDashboardError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load dashboard data.",
                    );
                }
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
                            <span className="admin-dashboard-eyebrow">STORE OVERVIEW</span>
                            <h1>Store overview</h1>
                            <p>Here’s what’s happening with your store.</p>
                        </div>
                    </section>

                    {dashboardError && (
                        <section className="admin-analytics-notice admin-analytics-error" role="alert">
                            <span className="admin-notice-icon" aria-hidden="true">!</span>
                            <div>
                                <strong>Could not load dashboard data</strong>
                                <p>{dashboardError}</p>
                                <button
                                    type="button"
                                    className="admin-retry-button"
                                    onClick={() => {
                                        setIsDashboardLoading(true);
                                        setDashboardError("");
                                        setReloadKey((key) => key + 1);
                                    }}
                                >
                                    Try again
                                </button>
                            </div>
                        </section>
                    )}

                    <section
                        className="admin-overview-grid"
                        aria-label="Store metrics"
                        aria-busy={isDashboardLoading}
                    >
                        {overviewItems.map((item) => (
                            <article
                                className={`admin-metric-card ${item.key === "total_products" ? "admin-product-metric-card" : ""}`}
                                key={item.label}
                            >
                                <div className="admin-metric-top">
                                    <span>{item.label}</span>
                                    <span className="admin-metric-icon" aria-hidden="true">
                                        {item.icon}
                                    </span>
                                </div>
                                <strong className="admin-metric-value">
                                    {isDashboardLoading
                                        ? "—"
                                        : item.key === "incoming_payment_total"
                                            ? dashboardError || incomingPayments.error
                                                ? "—"
                                                : formatCurrency(incomingPayments.total)
                                            : dashboardData?.statistics?.[item.key] ?? "—"}
                                </strong>
                                <span className="admin-metric-caption">
                                    {isDashboardLoading
                                        ? "Loading..."
                                        : item.key === "incoming_payment_total"
                                            ? incomingPayments.error || "Orders marked paid"
                                            : item.key === "total_products"
                                            ? "In product catalog"
                                            : "From store data"}
                                </span>
                                {item.key === "total_products" && (
                                    <Link to="/admin/products" className="admin-metric-link">
                                        View products <span aria-hidden="true">→</span>
                                    </Link>
                                )}
                            </article>
                        ))}
                    </section>

                    <section
                        className="admin-status-chart-grid"
                        aria-label="Orders and payments by status"
                        aria-busy={isDashboardLoading}
                    >
                        <StatusChart
                            title="Orders"
                            description="Orders by current order status over creation dates"
                            orders={orders}
                            field="order_status"
                            variant="orders"
                            isLoading={isDashboardLoading}
                            error={dashboardError}
                        />
                        <StatusChart
                            title="Payments"
                            description="Total sales value by order creation date"
                            orders={orders}
                            mode="sales"
                            variant="payments"
                            isLoading={isDashboardLoading}
                            error={dashboardError}
                        />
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
