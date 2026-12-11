import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import "./admin_login.css";

function AdminLogin() {
    const navigate = useNavigate();
    const { authError, clearAuthError, login } = useAuth();
    const [credentials, setCredentials] = useState({ email: "", password: "" });
    const [errorMessage, setErrorMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;
        setCredentials((currentCredentials) => ({
            ...currentCredentials,
            [name]: value,
        }));
        setErrorMessage("");
        clearAuthError();
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setErrorMessage("");
        setIsSubmitting(true);

        try {
            await login(credentials, "admin", rememberMe);
            navigate("/admin/dashboard");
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
        <main className="admin-login-page">
            <aside className="admin-login-brand" aria-labelledby="admin-brand-heading">
                <Link to="/" className="admin-login-logo" aria-label="Nexora home">
                    NEXORA<span>.</span>
                </Link>

                <div className="admin-brand-content">
                    <span className="admin-brand-tag">NEXORA CONTROL CENTER</span>
                    <h1 id="admin-brand-heading">
                        Your store,
                        <br />
                        <span>in good hands.</span>
                    </h1>
                    <p>
                        Sign in to manage your store, keep things running smoothly,
                        and stay on top of what matters.
                    </p>
                </div>

                <div className="admin-brand-footer">
                    <span>© 2026 NEXORA</span>
                    <span>ADMINISTRATOR ACCESS</span>
                </div>
            </aside>

            <section className="admin-login-form-section" aria-labelledby="admin-login-heading">
                <div className="admin-login-form-container">
                    <header className="admin-form-heading">
                        <span className="admin-form-eyebrow">ADMIN ACCOUNT</span>
                        <h2 id="admin-login-heading">Admin sign in</h2>
                        <p>Enter your administrator credentials to continue.</p>
                    </header>

                    <form className="admin-login-form" onSubmit={handleSubmit}>
                        <div className="admin-form-group">
                            <label htmlFor="admin-email">Email address</label>
                            <input
                                type="email"
                                id="admin-email"
                                name="email"
                                value={credentials.email}
                                onChange={handleChange}
                                placeholder="Enter your email address"
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="admin-form-group">
                            <label htmlFor="admin-password">Password</label>
                            <input
                                type="password"
                                id="admin-password"
                                name="password"
                                value={credentials.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                            />
                        </div>

                        <label className="admin-remember">
                            <input
                                type="checkbox"
                                name="remember"
                                checked={rememberMe}
                                onChange={(event) => {
                                    setRememberMe(event.target.checked);
                                    clearAuthError();
                                }}
                            />
                            <span>Remember me</span>
                        </label>

                        {(errorMessage || authError) && (
                            <p className="admin-login-feedback" role="alert">
                                {errorMessage || authError}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="admin-login-button"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? "Signing In..." : "Sign In as Admin"}
                            <AppIcon icon={ArrowUpRight} size={17} />
                        </button>
                    </form>

                    <Link to="/" className="admin-back-home icon-text">
                        <AppIcon icon={ArrowLeft} size={14} /> Back to Home
                    </Link>
                </div>
            </section>
        </main>
    );
}

export default AdminLogin;
