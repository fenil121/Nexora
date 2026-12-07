import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth_context";
import "./dashboard.css";

const overviewItems = [
    { label: "Total customers", key: "total_customers", icon: "♙" },
    { label: "Total admins", key: "total_admins", icon: "♙" },
    { label: "Categories", key: "total_categories", icon: "◇" },
    { label: "Total products", key: "total_products", icon: "▣" },
];

function AdminDashboard() {
    const navigate = useNavigate();
    const {
        authError,
        isLoading,
        loadAdminDashboard,
        status,
        user,
    } = useAuth();
    const [dashboardData, setDashboardData] = useState(null);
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

        loadAdminDashboard()
            .then((result) => {
                if (isCurrentRequest) {
                    setDashboardData(result);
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
    }, [loadAdminDashboard, reloadKey, status, user?.role]);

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
            <aside className="admin-dashboard-sidebar">
                <Link to="/" className="admin-dashboard-brand" aria-label="Nexora home">
                    NEXORA<span>.</span>
                </Link>

                <span className="admin-sidebar-caption">WORKSPACE</span>
                <nav className="admin-dashboard-nav" aria-label="Admin navigation">
                    <Link to="/admin/dashboard" className="admin-nav-item active">
                        <span className="admin-nav-icon" aria-hidden="true">▦</span>
                        Overview
                    </Link>
                    <Link to="/admin/products" className="admin-nav-item">
                        <span className="admin-nav-icon" aria-hidden="true">▣</span>
                        Products
                    </Link>
                    <Link to="/admin/products/add" className="admin-nav-item">
                        <span className="admin-nav-icon" aria-hidden="true">+</span>
                        Add product
                    </Link>
                    <Link to="/admin/categories/add" className="admin-nav-item">
                        <span className="admin-nav-icon" aria-hidden="true">◇</span>
                        Add category
                    </Link>
                </nav>

                <div className="admin-sidebar-bottom">
                    <span className="admin-sidebar-caption">SIGNED IN AS</span>
                    <div className="admin-dashboard-user">
                        <span className="admin-user-avatar" aria-hidden="true">
                            {user.name?.charAt(0).toUpperCase() || "A"}
                        </span>
                        <span className="admin-user-details">
                            <strong>{user.name || "Administrator"}</strong>
                            <span>Administrator</span>
                        </span>
                    </div>
                    <Link to="/" className="admin-storefront-link">
                        Visit storefront <span aria-hidden="true">↗</span>
                    </Link>
                </div>
            </aside>

            <main className="admin-dashboard-main">
                <header className="admin-dashboard-topbar">
                    <div className="admin-breadcrumb">
                        <span>Workspace</span>
                        <span aria-hidden="true">/</span>
                        <strong>Overview</strong>
                    </div>
                    <span className="admin-topbar-role">ADMIN</span>
                </header>

                <div className="admin-dashboard-content">
                    <section className="admin-dashboard-heading">
                        <div>
                            <span className="admin-dashboard-eyebrow">STORE OVERVIEW</span>
                            <h1>Welcome back, {user.name || "Admin"}</h1>
                            <p>Here’s what’s happening with your store.</p>
                        </div>
                        <div className="admin-dashboard-actions">
                            <Link to="/admin/categories/add" className="admin-add-category-button">
                                <span aria-hidden="true">◇</span> Add category
                            </Link>
                            <Link to="/admin/products/add" className="admin-add-product-button">
                                <span aria-hidden="true">+</span> Add product
                            </Link>
                            <Link to="/" className="admin-view-store-button">
                                View storefront <span aria-hidden="true">↗</span>
                            </Link>
                        </div>
                    </section>

                    {dashboardError ? (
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
                    ) : (
                        <section className="admin-analytics-notice" aria-label="Dashboard API status">
                            <span className="admin-notice-icon" aria-hidden="true">✓</span>
                            <div>
                                <strong>
                                    {isDashboardLoading
                                        ? "Loading store data"
                                        : "Dashboard connected"}
                                </strong>
                                <p>
                                    Customer, administrator, category and product totals are
                                    loaded from your store.
                                </p>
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

                    <section className="admin-dashboard-lower">
                        <article className="admin-panel admin-account-panel">
                            <div className="admin-panel-heading">
                                <div>
                                    <h2>Administrator account</h2>
                                    <p>Current account connected to this dashboard</p>
                                </div>
                            </div>
                            <div className="admin-account-info">
                                <div>
                                    <span>Name</span>
                                    <strong>{dashboardData?.admin?.name || user.name || "—"}</strong>
                                </div>
                                <div>
                                    <span>Email</span>
                                    <strong>{dashboardData?.admin?.email || user.email || "—"}</strong>
                                </div>
                                <div>
                                    <span>Access</span>
                                    <strong className="admin-access-role">Administrator</strong>
                                </div>
                            </div>
                        </article>

                        <article className="admin-panel admin-data-panel">
                            <div className="admin-panel-heading">
                                <div>
                                    <h2>Connected data</h2>
                                    <p>Available from the admin API</p>
                                </div>
                            </div>
                            <div className="admin-data-list">
                                <span>Customers <strong>Available</strong></span>
                                <span>Administrators <strong>Available</strong></span>
                                <span>Categories <strong>Available</strong></span>
                                <span>Products <strong>Available</strong></span>
                                <p>Orders and sales are not included in this API yet.</p>
                            </div>
                        </article>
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
