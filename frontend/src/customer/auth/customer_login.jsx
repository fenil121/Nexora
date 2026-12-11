
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, UserPlus } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import "./customer_login.css";

function CustomerLogin({ expectedRole = "customer" }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { authError, clearAuthError, login } = useAuth();
    const [credentials, setCredentials] = useState({ email: "", password: "" });
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const isAdminLogin = expectedRole === "admin";

    function handleChange(event) {
        const { name, value } = event.target;
        setCredentials((currentCredentials) => ({
            ...currentCredentials,
            [name]: value,
        }));
        setErrorMessage("");
        clearAuthError();
    }

    function handleRememberChange(event) {
        setRememberMe(event.target.checked);
        clearAuthError();
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setErrorMessage("");
        setIsSubmitting(true);

        try {
            await login(credentials, expectedRole, rememberMe);
            navigate(
                isAdminLogin
                    ? "/admin/dashboard"
                    : location.state?.from?.pathname || "/",
                { replace: true },
            );
        } catch (error) {
            if (error instanceof TypeError) {
                setErrorMessage("Unable to reach the API. Check the server and try again.");
            } else if (error instanceof SyntaxError) {
                setErrorMessage("The API returned an invalid response. Please try again.");
            } else {
                setErrorMessage(
                    error instanceof Error ? error.message : "Login failed. Please try again."
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <main className="customer-login-page">
            <aside className="customer-login-brand" aria-labelledby="customer-brand-heading">
                <Link to="/" className="customer-login-logo" aria-label="Nexora home">
                    NEXORA<span>.</span>
                </Link>

                <div className="customer-brand-content">
                    <span className="customer-brand-tag">
                        YOUR WORLD. YOUR STYLE.
                    </span>

                    <h1 id="customer-brand-heading">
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
            </aside>

            <section className="customer-login-form-section" aria-labelledby="customer-login-heading">
                <div className="customer-login-form-container">
                    <header className="customer-form-heading">
                        <span className="customer-form-eyebrow">
                            {isAdminLogin ? "ADMIN ACCOUNT" : "CUSTOMER ACCOUNT"}
                        </span>

                        <h2 id="customer-login-heading">
                            {isAdminLogin ? "Admin sign in" : "Sign in to Nexora"}
                        </h2>

                        <p>
                            {isAdminLogin
                                ? "Enter your administrator credentials to continue."
                                : "Enter your details below to access your account."}
                        </p>
                    </header>

                    <form className="customer-login-form" onSubmit={handleSubmit}>
                        <div className="customer-form-group">
                            <label htmlFor="customer-email">
                                Email Address
                            </label>

                            <input
                                type="email"
                                id="customer-email"
                                name="email"
                                value={credentials.email}
                                onChange={handleChange}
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

                                {!isAdminLogin && (
                                    <Link to="/customer/forgot-password">
                                        Forgot Password?
                                    </Link>
                                )}
                            </div>

                            <input
                                type="password"
                                id="customer-password"
                                name="password"
                                value={credentials.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        <div className="customer-remember">
                            <label>
                                <input
                                    type="checkbox"
                                    id="customer-remember"
                                    name="remember"
                                    checked={rememberMe}
                                    onChange={handleRememberChange}
                                />
                                <span>Remember me</span>
                            </label>
                        </div>

                        {(errorMessage || authError) && (
                            <p className="customer-login-feedback" role="alert">
                                {errorMessage || authError}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="customer-login-button"
                            disabled={isSubmitting}
                        >
                            {isSubmitting
                                ? "Signing In..."
                                : isAdminLogin
                                    ? "Sign In as Admin"
                                    : "Sign In"}
                            <AppIcon icon={ArrowUpRight} size={17} />
                        </button>
                    </form>

                    {!isAdminLogin && (
                        <>
                            <div className="customer-login-divider">
                                <span>NEW TO NEXORA?</span>
                            </div>

                            <p className="customer-register-text">
                                Don't have an account?
                                <Link to="/customer/register" className="icon-text">
                                    <AppIcon icon={UserPlus} size={14} /> Create Account
                                </Link>
                            </p>
                        </>
                    )}

                    <Link to="/" className="customer-back-home icon-text">
                        <AppIcon icon={ArrowLeft} size={14} /> Back to Home
                    </Link>
                </div>
            </section>
        </main>
    );
}

export default CustomerLogin;
