
import "./Navbar.css";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/auth_context";

function Navbar() {
    const { isLoading, logout, user } = useAuth();

    return (
        <header className="navbar-wrapper">
            <nav className="navbar">

                {/* Brand Logo */}
                <a href="/" className="navbar-logo">
                    NEXORA<span>.</span>
                </a>

                {/* Navigation Links */}
                <div className="navbar-links">
                    <a href="/" className="active">Home</a>
                    <a href="/products">Shop</a>
                    <a href="/contactus">Contact us</a>
                    <a href="#about">About</a>
                </div>

                {/* Right Side Actions */}
                <div className="navbar-actions">

                    <a href="/search" className="nav-icon" aria-label="Search">
                        <svg viewBox="0 0 24 24">
                            <circle cx="11" cy="11" r="7" />
                            <path d="m16 16 4 4" />
                        </svg>
                    </a>

                    <a href="/wishlist" className="nav-icon" aria-label="Wishlist">
                        <svg viewBox="0 0 24 24">
                            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
                        </svg>
                    </a>

                    <a href="/cart" className="nav-icon cart-icon" aria-label="Cart">
                        <svg viewBox="0 0 24 24">
                            <path d="M3 3h2l2.2 12.2a2 2 0 0 0 2 1.8h8.9a2 2 0 0 0 2-1.6L22 8H6" />
                            <circle cx="10" cy="21" r="1" />
                            <circle cx="18" cy="21" r="1" />
                        </svg>
                    </a>

                    <span className="navbar-divider"></span>

                    {isLoading ? (
                        <span className="login-btn" role="status">Checking session...</span>
                    ) : user ? (
                        <>
                            <span className="login-btn navbar-user-name" aria-label={`Signed in as ${user.name}`}>
                                {user.name}
                            </span>
                            <button
                                type="button"
                                className="login-btn navbar-logout-btn"
                                onClick={logout}
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/customer/login" className="login-btn">
                                Login
                            </Link>

                            <Link to="/customer/register" className="register-link">
                                Get Started <span>↗</span>
                            </Link>
                        </>
                    )}

                </div>
            </nav>
        </header>
    );
}

export default Navbar;
