
import { useState } from "react";
import { Link } from "react-router-dom";
import {
    Settings,
    Mail,
    LockKeyhole,
    MailCheck,
    ShieldCheck,
    ArrowRight
} from "lucide-react";

import AppIcon from "../../components/AppIcon";
import { CustomerLayout } from "./AccountShared";
import "./settings.css";

function SettingsPage() {
    const [activeSection, setActiveSection] = useState("email");

    const settingsOptions = [
        {
            id: "email",
            title: "Change Email Address",
            icon: Mail
        },
        {
            id: "security",
            title: "Security",
            icon: ShieldCheck
        }
    ];

    const emailMethods = [
        {
            title: "Password",
            description:
                "Verify your account using your current password.",
            icon: LockKeyhole,
            path: "/account/settings/change-email/password"
        },
        {
            title: "Email OTP",
            description:
                "Verify your account using an OTP sent to your registered email.",
            icon: MailCheck,
            path: "/account/settings/change-email/email-otp"
        }
    ];

    return (
        <CustomerLayout title="Settings">
            <div className="customer-settings-page">

                {/* Header */}
                <section className="customer-settings-header">
                    <div className="customer-settings-icon">
                        <AppIcon icon={Settings} size={25} />
                    </div>

                    <div>
                        <h2>Account Settings</h2>
                        <p>
                            Manage your account settings and security.
                        </p>
                    </div>
                </section>

                <div className="customer-settings-layout">

                    {/* Left Sidebar */}
                    <aside className="customer-settings-sidebar">
                        {settingsOptions.map((option) => (
                            <button
                                key={option.id}
                                type="button"
                                className={
                                    activeSection === option.id
                                        ? "active"
                                        : ""
                                }
                                onClick={() =>
                                    setActiveSection(option.id)
                                }
                            >
                                <AppIcon icon={option.icon} size={18} />
                                <span>{option.title}</span>
                            </button>
                        ))}
                    </aside>

                    {/* Right Content */}
                    <section className="customer-settings-content">

                        {activeSection === "email" && (
                            <>
                                <div className="settings-content-heading">
                                    <h2>Change Email Address</h2>
                                    <p>
                                        Choose how you want to verify your
                                        account before changing your email.
                                    </p>
                                </div>

                                <div className="settings-method-list">
                                    {emailMethods.map((method) => (
                                        <Link
                                            key={method.path}
                                            to={method.path}
                                            className="settings-method-card"
                                        >
                                            <div className="settings-method-icon">
                                                <AppIcon
                                                    icon={method.icon}
                                                    size={22}
                                                />
                                            </div>

                                            <div className="settings-method-info">
                                                <h3>{method.title}</h3>
                                                <p>{method.description}</p>
                                            </div>

                                            <AppIcon
                                                icon={ArrowRight}
                                                size={19}
                                            />
                                        </Link>
                                    ))}
                                </div>
                            </>
                        )}

                        {activeSection === "security" && (
                            <div className="settings-content-heading">
                                <h2>Security</h2>
                                <p>
                                    Manage your account security settings.
                                </p>
                            </div>
                        )}

                    </section>
                </div>
            </div>
        </CustomerLayout>
    );
}

export default SettingsPage;
