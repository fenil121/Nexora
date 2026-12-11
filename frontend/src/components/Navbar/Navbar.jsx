
import "./Navbar.css";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useState, useEffect, useRef, useCallback } from "react";
import {
    ChevronDown,
    CircleAlert,
    ClipboardList,
    Home,
    Info,
    LoaderCircle,
    LogIn,
    Mail,
    Package,
    ShoppingCart,
    Tags,
    UserPlus,
    UserRound,
} from "lucide-react";
import { useAuth } from "../../context/auth_context";
import { getCategoryDestination } from "../../customer/storefront/catalog_utils";
import AppIcon from "../AppIcon";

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
                        <AppIcon icon={Home} size={15} />
                        Home
                    </NavLink>

                    <NavLink
                        to="/products"
                        end
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <AppIcon icon={Package} size={15} />
                        Products
                    </NavLink>

                    <NavLink
                        to="/account/orders"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <AppIcon icon={ClipboardList} size={15} />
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
                            <AppIcon icon={Tags} size={15} />
                            Categories
                            <AppIcon
                                icon={ChevronDown}
                                size={15}
                                className="navbar-dropdown-chevron"
                            />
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
                        to="/customer/about"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <AppIcon icon={Info} size={15} />
                        About Us
                    </NavLink>

                    <NavLink
                        to="/contactus"
                        className={({ isActive }) =>
                            `nav-link ${isActive ? "active" : ""}`
                        }
                    >
                        <AppIcon icon={Mail} size={15} />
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
                                    <AppIcon icon={ShoppingCart} size={23} />
                                    <span className={`navbar-cart-count${cartCountError ? " has-error" : ""}`}>
                                        {cartCountError
                                            ? <AppIcon icon={CircleAlert} size={12} />
                                            : cartCount === null
                                                ? <AppIcon icon={LoaderCircle} size={12} />
                                                : cartCount > 99 ? "99+" : cartCount}
                                    </span>
                                </Link>
                            )}
                            <Link
                                to={user.role === "admin" ? "/admin/dashboard" : "/account/settings"}
                                className="navbar-profile"
                                aria-label={user.role === "admin" ? "Admin dashboard" : "Settings"}
                                title={user.role === "admin" ? "Admin dashboard" : "Settings"}
                            >
                                <AppIcon icon={UserRound} size={22} />
                            </Link>
                        </div>
                    ) : (
                        <>
                            <Link
                                to="/customer/login"
                                className="login-btn"
                            >
                                <AppIcon icon={LogIn} size={15} />
                                Login
                            </Link>

                            <Link
                                to="/customer/register"
                                className="register-btn"
                            >
                                <AppIcon icon={UserPlus} size={15} />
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
