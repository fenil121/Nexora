import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
import "./dashboard.css";

const overviewItems = [
    { label: "Total customers", key: "total_customers", icon: "♙" },
    { label: "Total admins", key: "total_admins", icon: "♙" },
    { label: "Categories", key: "total_categories", icon: "◇" },
    { label: "Total products", key: "total_products", icon: "▣" },
];

function getStatusCounts(orders, field) {
    const counts = new Map();

    orders.forEach((order) => {
        const status = order[field] || "unknown";
        counts.set(status, (counts.get(status) || 0) + 1);
    });

    return [...counts.entries()]
        .map(([status, count]) => ({ status, count }))
        .sort((left, right) => right.count - left.count || left.status.localeCompare(right.status));
}

function formatStatus(status) {
    return status
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function StatusChart({ title, description, statuses, variant, isLoading, error }) {
    const maxCount = Math.max(...statuses.map(({ count }) => count), 1);
    const total = statuses.reduce((sum, { count }) => sum + count, 0);

    return (
        <article className={`admin-status-chart admin-status-chart-${variant}`}>
            <header className="admin-status-chart-heading">
                <div>
                    <h2>{title}</h2>
                    <p>{description}</p>
                </div>
                <strong>{isLoading || error ? "—" : total}</strong>
            </header>

            {isLoading ? (
                <p className="admin-status-chart-empty" role="status">Loading status data...</p>
            ) : error ? (
                <p className="admin-status-chart-empty" role="alert">Status data could not be loaded.</p>
            ) : statuses.length ? (
                <ul className="admin-status-chart-list">
                    {statuses.map(({ status, count }) => (
                        <li
                            className="admin-status-chart-column"
                            key={status}
                            aria-label={`${formatStatus(status)}: ${count} orders`}
                        >
                            <strong className="admin-status-chart-value">{count}</strong>
                            <div className="admin-status-chart-track" aria-hidden="true">
                                <span style={{ height: `${(count / maxCount) * 100}%` }} />
                            </div>
                            <span className="admin-status-chart-label" title={formatStatus(status)}>
                                {formatStatus(status)}
                            </span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="admin-status-chart-empty">No order data available yet.</p>
            )}
            <p className="admin-status-chart-total">Orders in current data</p>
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
                                        : dashboardData?.statistics?.[item.key] ?? "—"}
                                </strong>
                                <span className="admin-metric-caption">
                                    {isDashboardLoading
                                        ? "Loading..."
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
                            description="Current orders by order status"
                            statuses={getStatusCounts(orders, "order_status")}
                            variant="orders"
                            isLoading={isDashboardLoading}
                            error={dashboardError}
                        />
                        <StatusChart
                            title="Payments"
                            description="Orders grouped by payment status"
                            statuses={getStatusCounts(orders, "payment_status")}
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
