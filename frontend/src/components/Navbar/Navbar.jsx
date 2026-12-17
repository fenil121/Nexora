
import "./Navbar.css";

import { useState, useEffect, useRef } from "react";
import {
    Link,
    NavLink,
    useLocation,
    useNavigate,
} from "react-router-dom";

import {
    ShoppingCart,
    UserRound,
    MoreVertical,
    Heart,
    MapPin,
    Package,
    Search,
    X,
} from "lucide-react";

import { useAuth } from "../../context/auth_context";
import { getStorefrontCategories } from "../../services/storefront_service";

function Navbar({ categories: suppliedCategories, cartCount = 0 }) {
    const { user, isLoading } = useAuth();

    const navigate = useNavigate();
    const location = useLocation();

    const [searchText, setSearchText] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);
    const [loadedCategories, setLoadedCategories] = useState([]);
    const [categoryError, setCategoryError] = useState("");

    const menuRef = useRef(null);
    const categories = suppliedCategories ?? loadedCategories;

    useEffect(() => {
        if (suppliedCategories !== undefined) {
            return undefined;
        }

        let isCurrentRequest = true;

        getStorefrontCategories()
            .then((categoryResults) => {
                if (isCurrentRequest) {
                    setLoadedCategories(categoryResults);
                    setCategoryError("");
                }
            })
            .catch((requestError) => {
                if (isCurrentRequest) {
                    setCategoryError(
                        requestError instanceof Error
                            ? requestError.message
                            : "Unable to load store categories."
                    );
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [suppliedCategories]);

    // Only main categories
    const mainCategories = categories.filter(
        (category) => category.parent_id === null
    );

    // Get subcategories of a main category
    const getSubCategories = (categoryId) => {
        return categories.filter(
            (category) => category.parent_id === categoryId
        );
    };

    // Category navigation
    const getCategoryDestination = (category) => {
        return `/products?category=${category.id}`;
    };

    // Search submit
    const handleSearch = (e) => {
        e.preventDefault();

        const search = searchText.trim();

        if (!search) return;

        navigate(`/products?search=${encodeURIComponent(search)}`);
        setSearchText("");
    };

    // Close three-dot menu on route change
    useEffect(() => {
        setMenuOpen(false);
    }, [location.pathname, location.search]);

    // Close menu when clicking outside
    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (
                menuRef.current &&
                !menuRef.current.contains(event.target)
            ) {
                setMenuOpen(false);
            }
        };

        document.addEventListener("mousedown", handleOutsideClick);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
        };
    }, []);

    return (
        <header className="nexora-navbar">

            {/* ================= TOP ROW ================= */}
            <div className="navbar-top-row">

                {/* Logo */}
                <Link to="/" className="navbar-logo">
                    NEXORA
                </Link>

                {/* Search */}
                <form
                    className="navbar-search"
                    onSubmit={handleSearch}
                >
                    <input
                        type="text"
                        placeholder="Search products, brands..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                    />

                    {searchText && (
                        <button
                            type="button"
                            className="search-clear-btn"
                            onClick={() => setSearchText("")}
                        >
                            <X size={16} />
                        </button>
                    )}

                    <button type="submit" className="search-submit-btn">
                        <Search size={19} />
                    </button>
                </form>

                {/* Right Actions */}
                <div className="navbar-actions">

                    {/* Cart */}
                    <Link to="/cart" className="navbar-cart">
                        <ShoppingCart size={21} />

                        {cartCount > 0 && (
                            <span className="cart-count">
                                {cartCount}
                            </span>
                        )}
                    </Link>

                    {/* Profile */}
                    {!isLoading && (
                        user ? (
                            <Link
                                to="/account"
                                className="navbar-profile"
                            >
                                <div className="profile-avatar">
                                    <UserRound size={19} />
                                </div>

                                <span className="profile-name">
                                    {user.name}
                                </span>
                            </Link>
                        ) : (
                            <Link
                                to="/customer/login"
                                className="navbar-login"
                            >
                                Login
                            </Link>
                        )
                    )}

                    {/* Three Dot Menu */}
                    <div className="navbar-more-wrapper" ref={menuRef}>

                        <button
                            type="button"
                            className="navbar-more-btn"
                            onClick={() => setMenuOpen((prev) => !prev)}
                            aria-label="Open account menu"
                        >
                            <MoreVertical size={22} />
                        </button>

                        {menuOpen && (
                            <div className="navbar-more-menu">

                                <Link to="/wishlist">
                                    <Heart size={17} />
                                    <span>Wishlist</span>
                                </Link>

                                <Link to="/account/addresses">
                                    <MapPin size={17} />
                                    <span>Addresses</span>
                                </Link>

                                <Link to="/account/orders">
                                    <Package size={17} />
                                    <span>My Orders</span>
                                </Link>

                                <Link to="/cart">
                                    <ShoppingCart size={17} />
                                    <span>Cart</span>
                                </Link>

                                <Link to="/checkout">
                                    <ShoppingCart size={17} />
                                    <span>Checkout</span>
                                </Link>

                            </div>
                        )}
                    </div>

                </div>
            </div>


            {/* ================= SECOND ROW ================= */}
            <nav className="navbar-secondary-row">

                <NavLink to="/customer/about">
                    About Us
                </NavLink>

                <NavLink to="/contactus">
                    Contact Us
                </NavLink>

                <NavLink to="/account">
                    Profile
                </NavLink>

                <NavLink to="/account/settings">
                    Settings
                </NavLink>

            </nav>


            {/* ================= CATEGORY ROW ================= */}
            <nav
                className="navbar-category-row"
                aria-label="Product categories"
                aria-busy={suppliedCategories === undefined && !categories.length && !categoryError}
            >

                {mainCategories.length ? mainCategories.map((category) => {
                    const subCategories = getSubCategories(category.id);

                    return (
                        <div
                            className="navbar-category-item"
                            key={category.id}
                        >
                            
                            <Link
                                to={getCategoryDestination(category)}
                                className="navbar-category-link"
                            >
                                {category.name}
                            </Link>

                            {/* Subcategory Dropdown */}
                            {subCategories.length > 0 && (
                                <div className="navbar-subcategory-dropdown">

                                    {subCategories.map((subCategory) => (
                                        <Link
                                            key={subCategory.id}
                                            to={getCategoryDestination(subCategory)}
                                            className="navbar-subcategory-link"
                                        >
                                            {subCategory.name}
                                        </Link>
                                    ))}

                                </div>
                            )}

                        </div>
                    );
                }) : categoryError ? (
                    <span className="navbar-category-error" role="status">
                        Categories are temporarily unavailable.
                    </span>
                ) : suppliedCategories === undefined ? (
                    <span className="navbar-category-loading" role="status">
                        Loading categories...
                    </span>
                ) : null}

            </nav>

        </header>
    );
}

export default Navbar;
