import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, KeyRound, Mail, RefreshCw, ShieldCheck } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import "./customer_login.css";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function postJson(path, payload) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
    let result;

    try {
        result = await response.json();
    } catch (error) {
        if (!(error instanceof SyntaxError)) {
            throw error;
        }
        if (response.ok) {
            throw new Error("The API returned an invalid response.");
        }
        result = {};
    }

    if (!response.ok) {
        const detail = result?.detail;
        const message = Array.isArray(detail)
            ? detail.map((issue) => issue.msg).join(" ")
            : typeof detail === "string" && detail
                ? detail
                : `Request failed (${response.status}).`;
        throw new Error(message);
    }

    return result;
}

function CustomerForgotPassword() {
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [step, setStep] = useState("email");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    async function requestOtp(event) {
        event?.preventDefault();
        setError("");
        setMessage("");
        setIsSubmitting(true);

        try {
            const result = await postJson("/auth/forgot-password", { email });
            setStep("otp");
            setMessage(result.message);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to request a reset code.");
        } finally {
            setIsSubmitting(false);
        }
    }

    async function verifyOtp(event) {
        event.preventDefault();
        setError("");
        setMessage("");
        setIsSubmitting(true);

        try {
            const result = await postJson("/auth/verify-otp", { email, otp });
            setStep("password");
            setMessage(result.message);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to verify this code.");
        } finally {
            setIsSubmitting(false);
        }
    }

    async function resetPassword(event) {
        event.preventDefault();
        setError("");
        setMessage("");

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setIsSubmitting(true);
        try {
            const result = await postJson("/auth/reset-password", {
                email,
                otp,
                new_password: password,
            });
            setStep("complete");
            setMessage(result.message);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to reset your password.");
        } finally {
            setIsSubmitting(false);
        }
    }

    const heading = {
        email: "Reset your password",
        otp: "Verify your email",
        password: "Choose a new password",
        complete: "Password updated",
    }[step];

    return (
        <main className="customer-login-page">
            <aside className="customer-login-brand" aria-labelledby="forgot-brand-heading">
                <Link to="/" className="customer-login-logo" aria-label="Nexora home">
                    NEXORA<span>.</span>
                </Link>
                <div className="customer-brand-content">
                    <span className="customer-brand-tag">CUSTOMER ACCOUNT</span>
                    <h1 id="forgot-brand-heading">A fresh start.<br /><span>Your account, secured.</span></h1>
                    <p>Verify your email and choose a new password to get back to Nexora.</p>
                </div>
                <div className="customer-brand-footer">
                    <span>© 2026 NEXORA</span>
                    <span>MADE FOR EVERYDAY DISCOVERY</span>
                </div>
            </aside>

            <section className="customer-login-form-section" aria-labelledby="forgot-heading">
                <div className="customer-login-form-container">
                    <header className="customer-form-heading">
                        <span className="customer-form-eyebrow">ACCOUNT RECOVERY</span>
                        <h2 id="forgot-heading">{heading}</h2>
                        <p>
                            {step === "email" && "Enter the email address linked to your account."}
                            {step === "otp" && `Enter the 6-digit code sent to ${email}.`}
                            {step === "password" && "Your verified code expires after 5 minutes."}
                            {step === "complete" && "You can now sign in with your new password."}
                        </p>
                    </header>

                    {error && <p className="customer-login-feedback" role="alert">{error}</p>}
                    {message && <p className="customer-login-success" role="status">{message}</p>}

                    {step === "email" && (
                        <form className="customer-login-form" onSubmit={requestOtp}>
                            <div className="customer-form-group">
                                <label htmlFor="reset-email">Email address</label>
                                <input
                                    id="reset-email"
                                    type="email"
                                    autoComplete="email"
                                    value={email}
                                    required
                                    onChange={(event) => setEmail(event.target.value)}
                                />
                            </div>
                            <button className="customer-login-button" type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Sending code..." : "Send reset code"}
                                <AppIcon icon={Mail} size={17} />
                            </button>
                        </form>
                    )}

                    {step === "otp" && (
                        <form className="customer-login-form" onSubmit={verifyOtp}>
                            <div className="customer-form-group">
                                <label htmlFor="reset-otp">6-digit verification code</label>
                                <input
                                    id="reset-otp"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    pattern="[0-9]{6}"
                                    maxLength={6}
                                    value={otp}
                                    required
                                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                                />
                            </div>
                            <button className="customer-login-button" type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Verifying..." : "Verify code"}
                                <AppIcon icon={ShieldCheck} size={17} />
                            </button>
                            <button
                                className="customer-recovery-link icon-text"
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => requestOtp()}
                            >
                                Resend code <AppIcon icon={RefreshCw} size={14} />
                            </button>
                        </form>
                    )}

                    {step === "password" && (
                        <form className="customer-login-form" onSubmit={resetPassword}>
                            <div className="customer-form-group">
                                <label htmlFor="new-password">New password</label>
                                <input
                                    id="new-password"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={72}
                                    value={password}
                                    required
                                    onChange={(event) => setPassword(event.target.value)}
                                />
                            </div>
                            <div className="customer-form-group">
                                <label htmlFor="confirm-password">Confirm new password</label>
                                <input
                                    id="confirm-password"
                                    type="password"
                                    autoComplete="new-password"
                                    minLength={8}
                                    maxLength={72}
                                    value={confirmPassword}
                                    required
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                />
                            </div>
                            <button className="customer-login-button" type="submit" disabled={isSubmitting}>
                                {isSubmitting ? "Updating password..." : "Update password"}
                                <AppIcon icon={KeyRound} size={17} />
                            </button>
                        </form>
                    )}

                    {step === "complete" ? (
                        <Link className="customer-login-button customer-recovery-login" to="/customer/login">
                            Back to sign in
                        </Link>
                    ) : (
                        <Link to="/customer/login" className="customer-back-home icon-text">
                            <AppIcon icon={ArrowLeft} size={14} /> Back to Sign In
                        </Link>
                    )}
                </div>
            </section>
        </main>
    );
}

export default CustomerForgotPassword;
