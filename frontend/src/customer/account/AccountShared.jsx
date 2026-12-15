import { Link } from "react-router-dom";
import {
    RefreshCw, UserRound, Settings, MapPin, PackageCheck, ShoppingCart, CreditCard
} from "lucide-react";
import Navbar from "../../components/Navbar/Navbar";
import AppIcon from "../../components/AppIcon";

export const addressFields = [
    { name: "full_name", label: "Full name", required: true },
    { name: "phone_number", label: "Phone number", required: true },
    { name: "house_number", label: "House / flat", required: true },
    { name: "street", label: "Street", required: true },
    { name: "landmark", label: "Landmark" },
    { name: "city", label: "City", required: true },
    { name: "state", label: "State", required: true },
    { name: "pincode", label: "PIN code", required: true },
    { name: "country", label: "Country", required: true },
];

export const emptyAddress = {
    full_name: "",
    phone_number: "",
    house_number: "",
    street: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
    country: "India",
    is_default: false,
};

export function CustomerLayout({ eyebrow = "YOUR NEXORA ACCOUNT", title, children }) {
    return (
        <div className="customer-account-page">
            <Navbar />
            <main className="customer-account-content">
                <header className="customer-account-heading">
                    <span>{eyebrow}</span>
                    <h1>{title}</h1>
                </header>
                {children}
            </main>
        </div>
    );
}

export function RequestError({ message, onRetry }) {
    if (!message) {
        return null;
    }

    return (
        <div className="customer-account-error" role="alert">
            <p>{message}</p>
            {onRetry && (
                <button type="button" className="icon-text" onClick={onRetry}>
                    <AppIcon icon={RefreshCw} size={14} /> Try again
                </button>
            )}
        </div>
    );
}

export function AccountLinks() {
    return (
        <nav className="customer-account-links" aria-label="Account navigation">
            <Link to="/account" className="icon-text"><AppIcon icon={UserRound} size={14} /> Profile</Link>
            <Link to="/account/settings" className="icon-text"><AppIcon icon={Settings} size={14} /> Settings</Link>
            <Link to="/account/addresses" className="icon-text"><AppIcon icon={MapPin} size={14} /> Addresses</Link>
            <Link to="/account/orders" className="icon-text"><AppIcon icon={PackageCheck} size={14} /> My orders</Link>
            <Link to="/cart" className="icon-text"><AppIcon icon={ShoppingCart} size={14} /> Cart</Link>
            <Link to="/checkout" className="icon-text"><AppIcon icon={CreditCard} size={14} /> Checkout</Link>
        </nav>
    );
}

export function formatStatus(status = "") {
    return status
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}
