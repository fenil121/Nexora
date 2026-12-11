
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn, UserPlus } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import "./customer_register.css";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

function CustomerRegister() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone_number: "",
        password: "",
        confirm_password: "",
        terms_accepted: false,
    });
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    function handleChange(event) {
        const { name, type, value, checked } = event.target;
        setFormData((currentForm) => ({
            ...currentForm,
            [name]: type === "checkbox" ? checked : value,
        }));
        setErrorMessage("");
        setSuccessMessage("");
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setErrorMessage("");
        setSuccessMessage("");

        if (formData.password !== formData.confirm_password) {
            setErrorMessage("Passwords do not match.");
            return;
        }

        if (!formData.terms_accepted) {
            setErrorMessage("Accept the Terms & Conditions to continue.");
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(formData),
            });
            const result = await response.json();

            if (!response.ok) {
                const detail = result.detail;
                const message = Array.isArray(detail)
                    ? detail.map((issue) => issue.msg).join(" ")
                    : detail;
                setErrorMessage(
                    typeof message === "string" && message
                        ? message
                        : `Registration failed (${response.status}).`
                );
                return;
            }

            setSuccessMessage(
                result.message || "Registration successful. You can now sign in."
            );
            setFormData((currentForm) => ({
                ...currentForm,
                password: "",
                confirm_password: "",
            }));
            navigate("/customer/login");
        } catch (error) {
            if (error instanceof TypeError) {
                setErrorMessage("Unable to reach the API. Check the server and try again.");
            } else if (error instanceof SyntaxError) {
                setErrorMessage("The API returned an invalid response. Please try again.");
            } else {
                setErrorMessage(
                    error instanceof Error ? error.message : "Registration failed. Please try again."
                );
            }
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="register-page">

            {/* Left Branding Section */}
            <div className="register-left">
                <div className="register-brand">
                    <h1>NEXORA</h1>
                    <p>Discover More. Experience Better.</p>
                </div>

                <div className="register-message">
                    <h2>Begin Your Journey With Us.</h2>
                    <p>
                        Create your account and explore a world
                        of premium products and exclusive experiences.
                    </p>
                </div>

                <div className="register-footer">
                    © 2026 NEXORA. All rights reserved.
                </div>
            </div>

            {/* Right Registration Form */}
            <div className="register-right">
                <div className="register-form-container">

                    <span className="register-tag">CREATE ACCOUNT</span>

                    <h2>Create Your Account</h2>
                    <p className="register-subtitle">
                        Please enter your details to get started.
                    </p>

                    <form className="register-form" onSubmit={handleSubmit}>

                        <div className="register-input-group">
                            <label htmlFor="register-name">Full Name</label>
                            <input
                                type="text"
                                id="register-name"
                                name="name"
                                value={formData.name}
                                onChange={handleChange}
                                placeholder="Enter your full name"
                                autoComplete="name"
                                minLength={2}
                                maxLength={100}
                                required
                            />
                        </div>

                        <div className="register-input-group">
                            <label htmlFor="register-email">Email Address</label>
                            <input
                                type="email"
                                id="register-email"
                                name="email"
                                value={formData.email}
                                onChange={handleChange}
                                placeholder="Enter your email address"
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="register-input-group">
                            <label htmlFor="register-phone">Phone Number</label>
                            <input
                                type="tel"
                                id="register-phone"
                                name="phone_number"
                                value={formData.phone_number}
                                onChange={handleChange}
                                placeholder="Enter your phone number"
                                autoComplete="tel"
                                minLength={7}
                                maxLength={20}
                                required
                            />
                        </div>

                        <div className="register-input-group">
                            <label htmlFor="register-password">Password</label>
                            <input
                                type="password"
                                id="register-password"
                                name="password"
                                value={formData.password}
                                onChange={handleChange}
                                placeholder="Create a password"
                                autoComplete="new-password"
                                minLength={3}
                                maxLength={72}
                                required
                            />
                        </div>

                        <div className="register-input-group">
                            <label htmlFor="register-confirm-password">Confirm Password</label>
                            <input
                                type="password"
                                id="register-confirm-password"
                                name="confirm_password"
                                value={formData.confirm_password}
                                onChange={handleChange}
                                placeholder="Confirm your password"
                                autoComplete="new-password"
                                minLength={3}
                                maxLength={72}
                                required
                            />
                        </div>

                        <label className="register-terms">
                            <input
                                type="checkbox"
                                name="terms_accepted"
                                checked={formData.terms_accepted}
                                onChange={handleChange}
                                required
                            />
                            <span>
                                I agree to the Terms & Conditions
                            </span>
                        </label>

                        {errorMessage && (
                            <p className="register-feedback register-error" role="alert">
                                {errorMessage}
                            </p>
                        )}
                        {successMessage && (
                            <p className="register-feedback register-success" role="status">
                                {successMessage}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="register-submit"
                            disabled={isSubmitting}
                        >
                            <AppIcon icon={UserPlus} size={16} />
                            {isSubmitting ? "Creating Account..." : "Create Account"}
                        </button>

                    </form>

                    <p className="register-login-link">
                        Already have an account?
                        <Link to="/customer/login" className="icon-text">
                            <AppIcon icon={LogIn} size={14} /> Login
                        </Link>
                    </p>

                </div>
            </div>

        </div>
    );
}

export default CustomerRegister;
