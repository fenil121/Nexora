
import "./Navbar.css";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../../context/auth_context";
import { getCategoryDestination } from "../../customer/storefront/catalog_utils";

function Navbar({ categories = [] }) {
    const { customerApiRequest, isLoading, user } = useAuth();
    const mainCategories = categories.filter((category) => category.parent_id === null);

    const location = useLocation();
    const [categoryOpen, setCategoryOpen] = useState(false);
    const [cartCount, setCartCount] = useState(null);
    const [cartCountError, setCartCountError] = useState("");
    const categoryRef = useRef(null);

    const refreshCartCount = useCallback(async () => {
        try {
            const cart = await customerApiRequest("/cart/");
            setCartCount(
                (cart.items || []).reduce((total, item) => total + Number(item.quantity || 0), 0),
            );
            setCartCountError("");
        } catch (error) {
            if (error?.status === 404) {
                setCartCount(0);
                setCartCountError("");
                return;
            }
            setCartCount(null);
            setCartCountError(error instanceof Error ? error.message : "Unable to load cart count.");
        }
    }, [customerApiRequest]);

    useEffect(() => {
        if (user?.role !== "customer") {
            return undefined;
        }

        refreshCartCount();
        window.addEventListener("nexora-cart-updated", refreshCartCount);
        return () => window.removeEventListener("nexora-cart-updated", refreshCartCount);
    }, [refreshCartCount, user?.id, user?.role]);

    // Close dropdown when route changes
    useEffect(() => {
        setCategoryOpen(false);
    }, [location.pathname, location.search]);

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleOutsideClick(event) {
            if (
                categoryRef.current &&
                !categoryRef.current.contains(event.target)
            ) {
                setCategoryOpen(false);
            }
        }

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    // Categories active state
    const isCategoryActive =
        location.pathname.startsWith("/categories") ||
        (
            location.pathname === "/products" &&
            new URLSearchParams(location.search).has("category")
        );

    return (
        <header className="navbar-wrapper">
            <nav className="navbar">

                {/* Brand Logo */}
                <Link to="/" className="navbar-logo">
                    NEXORA<span>.</span>
                </Link>

                {/* Navigation Links */}
                <div className="navbar-links">

                    <NavLink
                        to="/"
                        end
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        Home
                    </NavLink>

                    <NavLink
                        to="/products"
                        end
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        Products
                    </NavLink>

                    <NavLink
                        to="/account/orders"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        My Orders
                    </NavLink>

                    {/* Categories Dropdown */}
                    <div
                        className={`navbar-dropdown ${
                            categoryOpen ? "dropdown-open" : ""
                        }`}
                        ref={categoryRef}
                        onMouseEnter={() => setCategoryOpen(true)}
                        onMouseLeave={() => setCategoryOpen(false)}
                    >
                        <button
                            type="button"
                            className={`navbar-dropdown-trigger ${
                                isCategoryActive ? "active" : ""
                            }`}
                            aria-expanded={categoryOpen}
                            onClick={() =>
                                setCategoryOpen((previous) => !previous)
                            }
                        >
                            Categories
                            <span className="dropdown-arrow"></span>
                        </button>

                        <div className="navbar-dropdown-menu">

                            <Link
                                className="navbar-category-all"
                                to="/categories"
                                onClick={() => setCategoryOpen(false)}
                            >
                                View all categories
                            </Link>

                            {mainCategories.map((category) => {
                                const subcategories = categories.filter(
                                    (item) => item.parent_id === category.id,
                                );

                                return (
                                    <div className="navbar-category-group" key={category.id}>
                                        <Link
                                            className="navbar-category-parent"
                                            to={getCategoryDestination(category, categories)}
                                            onClick={() => setCategoryOpen(false)}
                                        >
                                            {category.name}
                                        </Link>
                                        {subcategories.length > 0 && (
                                            <div className="navbar-subcategory-list">
                                                {subcategories.map((subcategory) => (
                                                    <Link
                                                        className="navbar-subcategory-link"
                                                        key={subcategory.id}
                                                        to={getCategoryDestination(subcategory, categories)}
                                                        onClick={() => setCategoryOpen(false)}
                                                    >
                                                        {subcategory.name}
                                                    </Link>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}

                        </div>
                    </div>

                    <NavLink
                        to="/about"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        About Us
                    </NavLink>

                    <NavLink
                        to="/contactus"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        Contact
                    </NavLink>

                </div>

                {/* Right Side Actions */}
                <div className="navbar-actions">

                    {isLoading ? (
                        <span className="login-btn" role="status">
                            Checking...
                        </span>
                    ) : user ? (
                        <div className="navbar-account-actions">
                            {user.role === "customer" && (
                                <Link
                                    to="/cart"
                                    className="navbar-cart-link"
                                    aria-label={cartCountError
                                        ? `Cart count unavailable: ${cartCountError}`
                                        : `Cart, ${cartCount ?? "loading"} items`}
                                    title={cartCountError || "Cart"}
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M3 4h2l2.1 10.1a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 1.9-1.4L22 8H6" />
                                        <circle cx="10" cy="20" r="1.2" />
                                        <circle cx="18" cy="20" r="1.2" />
                                    </svg>
                                    <span className={`navbar-cart-count${cartCountError ? " has-error" : ""}`}>
                                        {cartCountError ? "!" : cartCount === null ? "…" : cartCount > 99 ? "99+" : cartCount}
                                    </span>
                                </Link>
                            )}
                            <Link
                                to={user.role === "admin" ? "/admin/dashboard" : "/account/settings"}
                                className="navbar-profile"
                                aria-label={user.role === "admin" ? "Admin dashboard" : "Settings"}
                                title={user.role === "admin" ? "Admin dashboard" : "Settings"}
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <circle cx="12" cy="8" r="3.5" />
                                    <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
                                </svg>
                            </Link>
                        </div>
                    ) : (
                        <>
                            <Link
                                to="/customer/login"
                                className="login-btn"
                            >
                                Login
                            </Link>

                            <Link
                                to="/customer/register"
                                className="register-btn"
                            >
                                Register
                            </Link>
                        </>
                    )}

                </div>

            </nav>
        </header>
    );
}

export default Navbar;
