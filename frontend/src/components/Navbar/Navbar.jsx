
import "./Navbar.css";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/auth_context";
import { getCategoryDestination } from "../../customer/storefront/catalog_utils";

function Navbar({ categories = [] }) {
    const { isLoading, user } = useAuth();
    const mainCategories = categories.filter((category) => category.parent_id === null);

    const location = useLocation();
    const [categoryOpen, setCategoryOpen] = useState(false);
    const categoryRef = useRef(null);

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
                        <div className="navbar-profile">

                            <span className="navbar-avatar">
                                {user.name?.charAt(0).toUpperCase() || "U"}
                            </span>

                            <span className="navbar-user-name">
                                {user.name}
                            </span>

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
