
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
    Mail,
    ArrowLeft,
    Send,
    ShieldCheck,
    CheckCircle2
} from "lucide-react";

import AppIcon from "../../components/AppIcon";
import { CustomerLayout } from "./AccountShared";
import { useAuth } from "../../context/auth_context";

import "./new-email.css";

function NewEmailPage() {
    const { customerApiRequest, user, updateUser } = useAuth();

    const location = useLocation();
    const navigate = useNavigate();

    const verificationToken = location.state?.verificationToken;

    const [newEmail, setNewEmail] = useState("");
    const [otp, setOtp] = useState("");

    const [otpSent, setOtpSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    const [resendTimer, setResendTimer] = useState(0);

    // OTP resend countdown
    useEffect(() => {
        if (resendTimer <= 0) {
            return;
        }

        const timer = setInterval(() => {
            setResendTimer((previous) => Math.max(previous - 1, 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [resendTimer]);

    // Send OTP to new email
    const handleSendOTP = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!verificationToken) {
            setError(
                "Your verification session is missing. Please verify your account again."
            );
            return;
        }

        try {
            setLoading(true);

            const result = await customerApiRequest(
                "/settings/email/send-new-email-otp",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        new_email: newEmail.trim(),
                        verification_token: verificationToken,
                    }),
                }
            );

            setOtpSent(true);
            setOtp("");
            setResendTimer(Number(result.resend_after) || 60);

            setSuccess(
                result.message || "OTP has been sent to your new email address."
            );
        } catch (err) {
            setError(err.message || "Unable to send OTP. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Verify OTP and update email
    const handleVerifyOTP = async (event) => {
        event.preventDefault();

        setError("");
        setSuccess("");

        if (!/^\d{6}$/.test(otp)) {
            setError("Please enter a valid 6-digit OTP.");
            return;
        }

        try {
            setLoading(true);

            const result = await customerApiRequest(
                "/settings/email/verify-new-email-otp",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ otp }),
                }
            );

            const updatedEmail = result.email || newEmail.trim();

            if (user) {
                updateUser({
                    ...user,
                    email: updatedEmail,
                });
            }

            setSuccess(
                result.message || "Your email address has been updated successfully."
            );

            setOtpSent(false);
            setOtp("");
            setNewEmail("");

            // Return to account after successful update
            setTimeout(() => {
                navigate("/account", { replace: true });
            }, 1800);

        } catch (err) {
            setError(err.message || "Invalid OTP. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Resend OTP
    const handleResendOTP = async () => {
        if (resendTimer > 0 || loading) {
            return;
        }

        await handleSendOTP({
            preventDefault: () => {},
        });
    };

    if (!verificationToken) {
        return (
            <CustomerLayout title="New Email Address">
                <div className="new-email-page">
                    <div className="new-email-card">
                        <div className="new-email-icon">
                            <AppIcon icon={ShieldCheck} size={28} />
                        </div>

                        <h2>Verification Required</h2>

                        <p>
                            Your verification session is missing or expired.
                            Please verify your account before changing your email.
                        </p>

                        <Link
                            to="/account/settings"
                            className="new-email-back-button"
                        >
                            <ArrowLeft size={17} />
                            Back to Settings
                        </Link>
                    </div>
                </div>
            </CustomerLayout>
        );
    }

    return (
        <CustomerLayout title="New Email Address">
            <div className="new-email-page">

                <Link
                    to="/account/settings"
                    className="new-email-back-link"
                >
                    <ArrowLeft size={17} />
                    Back to Settings
                </Link>

                <section className="new-email-card">

                    <div className="new-email-icon">
                        <AppIcon
                            icon={otpSent ? ShieldCheck : Mail}
                            size={28}
                        />
                    </div>

                    {!otpSent ? (
                        <>
                            <h2>Add New Email Address</h2>

                            <p className="new-email-description">
                                Enter the new email address you want to use
                                for your Nexora account. We will send an OTP
                                to verify it.
                            </p>

                            <form onSubmit={handleSendOTP}>
                                <label htmlFor="new-email">
                                    New Email Address
                                </label>

                                <input
                                    id="new-email"
                                    type="email"
                                    value={newEmail}
                                    onChange={(event) => {
                                        setNewEmail(event.target.value);
                                        setError("");
                                    }}
                                    placeholder="Enter your new email address"
                                    autoComplete="email"
                                    required
                                />

                                {error && (
                                    <p className="new-email-error" role="alert">
                                        {error}
                                    </p>
                                )}

                                {success && (
                                    <p className="new-email-success" role="status">
                                        {success}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    className="new-email-primary-button"
                                    disabled={loading || !newEmail.trim()}
                                >
                                    <Send size={17} />
                                    {loading ? "Sending OTP..." : "Send OTP"}
                                </button>
                            </form>
                        </>
                    ) : (
                        <>
                            <h2>Verify New Email</h2>

                            <p className="new-email-description">
                                Enter the 6-digit OTP sent to:
                            </p>

                            <p className="new-email-target">
                                {newEmail}
                            </p>

                            <form onSubmit={handleVerifyOTP}>
                                <label htmlFor="new-email-otp">
                                    Enter OTP
                                </label>

                                <input
                                    id="new-email-otp"
                                    className="new-email-otp-input"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    value={otp}
                                    onChange={(event) => {
                                        setOtp(
                                            event.target.value
                                                .replace(/\D/g, "")
                                                .slice(0, 6)
                                        );
                                        setError("");
                                    }}
                                    placeholder="Enter 6-digit OTP"
                                    required
                                />

                                {error && (
                                    <p className="new-email-error" role="alert">
                                        {error}
                                    </p>
                                )}

                                {success && (
                                    <p className="new-email-success" role="status">
                                        {success}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    className="new-email-primary-button"
                                    disabled={loading || otp.length !== 6}
                                >
                                    <CheckCircle2 size={18} />
                                    {loading ? "Verifying..." : "Verify OTP"}
                                </button>
                            </form>

                            <div className="new-email-resend">
                                {resendTimer > 0 ? (
                                    <p>
                                        Resend OTP in{" "}
                                        <strong>{resendTimer}s</strong>
                                    </p>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleResendOTP}
                                        disabled={loading}
                                    >
                                        Resend OTP
                                    </button>
                                )}
                            </div>

                            <button
                                type="button"
                                className="new-email-change-address"
                                onClick={() => {
                                    setOtpSent(false);
                                    setOtp("");
                                    setError("");
                                    setSuccess("");
                                    setResendTimer(0);
                                }}
                            >
                                Change email address
                            </button>
                        </>
                    )}

                    <p className="new-email-security-note">
                        <ShieldCheck size={15} />
                        Your email address will change only after successful OTP verification.
                    </p>

                </section>
            </div>
        </CustomerLayout>
    );
}

export default NewEmailPage;
