
import { Link } from "react-router-dom";
import "./customer_register.css";

function CustomerRegister() {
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

                    <form className="register-form">

                        <div className="register-input-group">
                            <label>Full Name</label>
                            <input
                                type="text"
                                placeholder="Enter your full name"
                                required
                            />
                        </div>

                        <div className="register-input-group">
                            <label>Email Address</label>
                            <input
                                type="email"
                                placeholder="Enter your email address"
                                required
                            />
                        </div>

                        <div className="register-input-group">
                            <label>Phone Number</label>
                            <input
                                type="tel"
                                placeholder="Enter your phone number"
                                required
                            />
                        </div>

                        <div className="register-input-group">
                            <label>Password</label>
                            <input
                                type="password"
                                placeholder="Create a password"
                                required
                            />
                        </div>

                        <div className="register-input-group">
                            <label>Confirm Password</label>
                            <input
                                type="password"
                                placeholder="Confirm your password"
                                required
                            />
                        </div>

                        <label className="register-terms">
                            <input type="checkbox" required />
                            <span>
                                I agree to the Terms & Conditions
                            </span>
                        </label>

                        <button type="submit" className="register-submit">
                            Create Account
                        </button>

                    </form>

                    <p className="register-login-link">
                        Already have an account?
                        <Link to="/customer/login"> Login</Link>
                    </p>

                </div>
            </div>

        </div>
    );
}

export default CustomerRegister;
