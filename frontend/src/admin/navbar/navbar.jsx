
import { useState } from "react";
import {
    ClipboardList,
    CreditCard,
    LayoutDashboard,
    Mail,
    Menu,
    Package,
    Tags,
    Star,
    X
} from "lucide-react";

import AppIcon from "../../components/AppIcon";
import { NavLink } from "react-router-dom";
import "./navbar.css";

const navigationItems = [
    { label: "Dashboard", to: "/admin/dashboard", end: true, icon: LayoutDashboard },
    { label: "Orders", to: "/admin/orders", icon: ClipboardList },
    { label: "Payments", to: "/admin/payments", icon: CreditCard },
    { label: "Messages", to: "/admin/contact-messages", icon: Mail },
    { label: "Products", to: "/admin/products", icon: Package },
    { label: "Categories", to: "/admin/categories/add", icon: Tags },
    { label: "Reviews", to: "/admin/reviews", icon: Star },
];

function AdminNavbar() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <header className="admin-navbar">
            <div className="admin-navbar-inner">
                <NavLink
                    to="/admin/dashboard"
                    className="admin-navbar-brand"
                    aria-label="Nexora admin dashboard"
                    onClick={() => setIsMenuOpen(false)}
                >
                    NEXORA<span>.</span>
                    <small>ADMIN</small>
                </NavLink>

                <button
                    type="button"
                    className={`admin-navbar-menu-toggle${isMenuOpen ? " is-open" : ""}`}
                    aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                    aria-expanded={isMenuOpen}
                    aria-controls="admin-navbar-links"
                    onClick={() => setIsMenuOpen((isOpen) => !isOpen)}
                >
                    <AppIcon icon={isMenuOpen ? X : Menu} size={20} />
                </button>

                <nav
                    id="admin-navbar-links"
                    className={`admin-navbar-links${isMenuOpen ? " is-open" : ""}`}
                    aria-label="Admin navigation"
                >
                    {navigationItems.map((item) => (
                        <NavLink
                            key={item.to}
                            to={item.to}
                            end={item.end}
                            className={({ isActive }) => (
                                `admin-navbar-link${isActive ? " active" : ""}`
                            )}
                            onClick={() => setIsMenuOpen(false)}
                        >
                            <AppIcon icon={item.icon} size={16} />
                            {item.label}
                        </NavLink>
                    ))}
                </nav>
            </div>
        </header>
    );
}

export default AdminNavbar;
