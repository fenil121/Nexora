
import "./Navbar.css";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/auth_context";

function Navbar() {
    const { isLoading, user } = useAuth();

    // Close dropdown after selecting a category
    function closeCategoryMenu(event) {
        event.currentTarget.closest("details").open = false;
    }

    // Close dropdown when focus moves outside
    function closeMenuOnBlur(event) {
        if (!event.currentTarget.contains(event.relatedTarget)) {
            event.currentTarget.open = false;
        }
    }

    return (
        <header className="navbar-wrapper">
            <nav className="navbar">

                {/* Brand Logo */}
                <Link to="/" className="navbar-logo">
                    NEXORA<span>.</span>
                </Link>

                {/* Navigation Links */}
                <div className="navbar-links">

                    <Link to="/" className="nav-link active">
                        Home
                    </Link>

                    <Link to="/products" className="nav-link">
                        Products
                    </Link>

                    {/* Categories Dropdown */}
                    <details
                        className="navbar-dropdown"
                        onMouseEnter={(event) => {
                            event.currentTarget.open = true;
                        }}
                        onMouseLeave={(event) => {
                            event.currentTarget.open = false;
                        }}
                        onBlur={closeMenuOnBlur}
                    >
                        <summary
                            className="navbar-dropdown-trigger"
                            onClick={(event) => {
                                event.preventDefault();
                                event.currentTarget.parentElement.open = true;
                            }}
                        >
                            Categories
                            <span className="dropdown-arrow"></span>
                        </summary>

                        <div className="navbar-dropdown-menu">

                            <a
                                href="#category-fashion"
                                onClick={closeCategoryMenu}
                            >
                                Fashion
                            </a>

                            <a
                                href="#category-electronics"
                                onClick={closeCategoryMenu}
                            >
                                Electronics
                            </a>

                            <a
                                href="#category-accessories"
                                onClick={closeCategoryMenu}
                            >
                                Accessories
                            </a>

                        </div>
                    </details>

                    <Link to="/about" className="nav-link">
                        About Us
                    </Link>

                    <Link to="/contactus" className="nav-link">
                        Contact
                    </Link>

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
