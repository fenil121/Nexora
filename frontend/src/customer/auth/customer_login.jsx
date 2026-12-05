
import "./customer_login.css";

function CustomerLogin() {
    return (
        <div className="customer-login-page">

            {/* Left Branding Section */}
            <div className="customer-login-brand">
                <a href="/" className="customer-login-logo">
                    NEXORA<span>.</span>
                </a>

                <div className="customer-brand-content">
                    <span className="customer-brand-tag">
                        YOUR WORLD. YOUR STYLE.
                    </span>

                    <h1>
                        Welcome back.
                        <br />
                        <span>Good to see you.</span>
                    </h1>

                    <p>
                        Sign in to discover your favourites,
                        explore new collections and enjoy
                        a better shopping experience.
                    </p>
                </div>

                <div className="customer-brand-footer">
                    <span>© 2026 NEXORA</span>
                    <span>MADE FOR EVERYDAY DISCOVERY</span>
                </div>
            </div>

            {/* Right Login Form */}
            <div className="customer-login-form-section">

                <div className="customer-login-form-container">

                    <div className="customer-form-heading">
                        <span className="customer-form-eyebrow">
                            CUSTOMER ACCOUNT
                        </span>

                        <h2>Sign in to Nexora</h2>

                        <p>
                            Enter your details below to access your account.
                        </p>
                    </div>

                    <form className="customer-login-form">

                        <div className="customer-form-group">
                            <label htmlFor="customer-email">
                                Email Address
                            </label>

                            <input
                                type="email"
                                id="customer-email"
                                name="email"
                                placeholder="Enter your email address"
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="customer-form-group">
                            <div className="customer-password-label">
                                <label htmlFor="customer-password">
                                    Password
                                </label>

                                <a href="/customer/forgot-password">
                                    Forgot Password?
                                </a>
                            </div>

                            <input
                                type="password"
                                id="customer-password"
                                name="password"
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        <div className="customer-remember">
                            <label>
                                <input type="checkbox" name="remember" />
                                <span>Remember me</span>
                            </label>
                        </div>

                        <button
                            type="submit"
                            className="customer-login-button"
                        >
                            Sign In <span>↗</span>
                        </button>

                    </form>

                    <div className="customer-login-divider">
                        <span>NEW TO NEXORA?</span>
                    </div>

                    <p className="customer-register-text">
                        Don't have an account?
                        <a href="/register"> Create Account</a>
                    </p>

                    <a href="/" className="customer-back-home">
                        ← Back to Home
                    </a>

                </div>

            </div>

        </div>
    );
}

export default CustomerLogin;
