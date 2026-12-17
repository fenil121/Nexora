import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    Mail,
    ArrowLeft,
    RefreshCw,
    ShieldCheck,
} from "lucide-react";

import AppIcon from "../../components/AppIcon";
import { CustomerLayout } from "./AccountShared";
import { useAuth } from "../../context/auth_context";

import "./email-otp-verification.css";

function EmailOTPVerificationPage() {
    const navigate = useNavigate();
    const { customerApiRequest, user } = useAuth();

    const [otp, setOtp] = useState("");
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [resendTimer, setResendTimer] = useState(0);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Registered email par OTP send karva
    const sendOTP = async () => {
        setSending(true);
        setError("");
        setMessage("");

        try {
            const result = await customerApiRequest(
                "/settings/email/send-otp",
                {
                    method: "POST",
                }
            );

            setMessage(
                result.message || "OTP sent to your registered email."
            );

            setResendTimer(Number(result.resend_after) || 60);
        } catch (err) {
            setError(err.message || "Unable to send OTP.");
        } finally {
            setSending(false);
        }
    };

    // Page open thata first OTP send thase
    useEffect(() => {
        sendOTP();
    }, []);

    // Resend countdown
    useEffect(() => {
        if (resendTimer <= 0) return;

        const timer = setInterval(() => {
            setResendTimer((previous) => previous - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [resendTimer]);

    // OTP verify karva
    const handleVerifyOTP = async (event) => {
        event.preventDefault();

        setLoading(true);
        setError("");
        setMessage("");

        try {
            const result = await customerApiRequest(
                "/settings/email/verify-otp",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ otp }),
                }
            );

            navigate("/account/settings/change-email/new-email", {
                state: {
                    verificationToken: result.verification_token,
                    method: "otp",
                },
            });
        } catch (err) {
            setError(err.message || "OTP verification failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <CustomerLayout>
            <div className="email-otp-page">
                <div className="email-otp-card">

                    <Link
                        to="/account/settings"
                        className="email-otp-back"
                    >
                        <AppIcon icon={ArrowLeft} />
                        Back to Settings
                    </Link>

                    <div className="email-otp-icon">
                        <AppIcon icon={ShieldCheck} />
                    </div>

                    <h2>Verify Your Email</h2>

                    <p className="email-otp-description">
                        Verify your registered email address
                        to continue changing your email.
                    </p>

                    {/* Registered Email */}
                    <div className="email-otp-registered">
                        <span>Registered Email Address</span>

                        <div className="email-otp-email-value">
                            <AppIcon icon={Mail} />
                            <strong>{user?.email || "Email not available"}</strong>
                        </div>
                    </div>

                    {message && (
                        <div className="email-otp-success">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="email-otp-error">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleVerifyOTP}>
                        <label htmlFor="email-otp">
                            Enter Verification OTP
                        </label>

                        <div className="email-otp-input-wrapper">
                            <AppIcon icon={ShieldCheck} />

                            <input
                                id="email-otp"
                                type="text"
                                inputMode="numeric"
                                maxLength={6}
                                required
                                placeholder="Enter 6-digit OTP"
                                value={otp}
                                onChange={(event) =>
                                    setOtp(event.target.value)
                                }
                            />
                        </div>

                        <button
                            type="submit"
                            className="email-otp-verify-btn"
                            disabled={loading || sending}
                        >
                            {loading ? "Verifying..." : "Verify OTP"}
                        </button>
                    </form>

                    <div className="email-otp-resend">
                        <span>Didn't receive the OTP?</span>

                        <button
                            type="button"
                            onClick={sendOTP}
                            disabled={sending || resendTimer > 0}
                        >
                            <AppIcon icon={RefreshCw} />

                            {sending
                                ? "Sending..."
                                : resendTimer > 0
                                    ? `Resend in ${resendTimer}s`
                                    : "Resend OTP"}
                        </button>
                    </div>

                </div>
            </div>
        </CustomerLayout>
    );
}

export default EmailOTPVerificationPage;
