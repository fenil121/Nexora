
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { LockKeyhole, Eye, EyeOff, ArrowLeft } from "lucide-react";

import AppIcon from "../../components/AppIcon";
import { CustomerLayout } from "./AccountShared";
import { useAuth } from "../../context/auth_context";

import "./password-verification.css";

function PasswordVerificationPage() {
    const { customerApiRequest } = useAuth();
    const navigate = useNavigate();

    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleVerifyPassword = async (event) => {
        event.preventDefault();
        setError("");

        if (!password.trim()) {
            setError("Please enter your current password.");
            return;
        }

        try {
            setLoading(true);

            const result = await customerApiRequest(
                "/settings/email/verify-password",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ password }),
                }
            );

            if (!result.verification_token) {
                throw new Error(
                    "Verification token was not received from the server."
                );
            }

            navigate("/account/settings/change-email/new-email", {
                state: {
                    verificationToken: result.verification_token,
                    method: "password",
                },
            });
        } catch (err) {
            setError(
                err.message || "Unable to verify your password. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <CustomerLayout title="Password Verification">
            <div className="password-verification-page">

                <Link
                    to="/account/settings"
                    className="password-back-link"
                >
                    <ArrowLeft size={17} />
                    Back to Settings
                </Link>

                <section className="password-verification-card">

                    <div className="password-verification-icon">
                        <AppIcon icon={LockKeyhole} size={27} />
                    </div>

                    <h2>Verify Your Password</h2>

                    <p className="password-verification-description">
                        For your account security, please enter your
                        current password before changing your email address.
                    </p>

                    <form onSubmit={handleVerifyPassword}>
                        <label htmlFor="current-password">
                            Current Password
                        </label>

                        <div className="password-input-wrapper">
                            <input
                                id="current-password"
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(event) => {
                                    setPassword(event.target.value);
                                    setError("");
                                }}
                                placeholder="Enter your current password"
                                autoComplete="current-password"
                                required
                            />

                            <button
                                type="button"
                                className="password-toggle-button"
                                onClick={() =>
                                    setShowPassword((previous) => !previous)
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                            >
                                {showPassword ? (
                                    <EyeOff size={19} />
                                ) : (
                                    <Eye size={19} />
                                )}
                            </button>
                        </div>

                        {error && (
                            <p className="password-verification-error" role="alert">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="password-verify-button"
                            disabled={loading || !password.trim()}
                        >
                            {loading ? "Verifying..." : "Verify Password"}
                        </button>
                    </form>

                    <p className="password-verification-note">
                        Your password is used only to verify your identity.
                    </p>
                </section>
            </div>
        </CustomerLayout>
    );
}

export default PasswordVerificationPage;
