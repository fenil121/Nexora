import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
    ArrowRight,
    ArrowLeft,
    LogOut,
    MapPin,
    Minus,
    PackageCheck,
    Pencil,
    Plus,
    RefreshCw,
    Save,
    Settings,
    ShoppingCart,
    Trash2,
    Truck,
    UserRound,
    X,
} from "lucide-react";
import Navbar from "../../components/Navbar/Navbar";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { formatPrice } from "../storefront/catalog_utils";
import { notifyCartUpdated } from "../../services/cart_events";
import "./account.css";

const addressFields = [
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

const emptyAddress = {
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

function CustomerLayout({ eyebrow = "YOUR NEXORA ACCOUNT", title, children }) {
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

function RequestError({ message, onRetry }) {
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

function AccountLinks() {
    return (
        <nav className="customer-account-links" aria-label="Account navigation">
            <Link to="/account" className="icon-text"><AppIcon icon={UserRound} size={14} /> Profile</Link>
            <Link to="/account/settings" className="icon-text"><AppIcon icon={Settings} size={14} /> Settings</Link>
            <Link to="/account/addresses" className="icon-text"><AppIcon icon={MapPin} size={14} /> Addresses</Link>
            <Link to="/account/orders" className="icon-text"><AppIcon icon={PackageCheck} size={14} /> My orders</Link>
            <Link to="/cart" className="icon-text"><AppIcon icon={ShoppingCart} size={14} /> Cart</Link>
        </nav>
    );
}

function CartPage() {
    const navigate = useNavigate();
    const { customerApiRequest } = useAuth();
    const [cart, setCart] = useState(null);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState(false);

    const loadCart = useCallback(async () => {
        try {
            setCart(await customerApiRequest("/cart/"));
        } catch (requestError) {
            if (requestError?.status === 404) {
                setCart(null);
            } else {
                setError(requestError instanceof Error ? requestError.message : "Unable to load your cart.");
            }
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadCart();
    }, [loadCart]);

    function retryCart() {
        setIsLoading(true);
        setError("");
        loadCart();
    }

    async function updateQuantity(item, quantity) {
        setIsUpdating(true);
        setError("");
        try {
            await customerApiRequest(`/cart/update/${item.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ quantity }),
            });
            notifyCartUpdated();
            await loadCart();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to update the cart.");
        } finally {
            setIsUpdating(false);
        }
    }

    async function clearCart() {
        if (!window.confirm("Clear all items from your cart?")) {
            return;
        }

        setIsUpdating(true);
        setError("");
        try {
            await customerApiRequest("/cart/delete", { method: "DELETE" });
            setCart(null);
            notifyCartUpdated();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to clear the cart.");
        } finally {
            setIsUpdating(false);
        }
    }

    const items = cart?.items || [];
    return (
        <CustomerLayout title="Your cart">
            <AccountLinks />
            <RequestError message={error} onRetry={retryCart} />
            {isLoading ? (
                <p className="customer-account-state" role="status">Loading your cart...</p>
            ) : items.length ? (
                <div className="customer-account-columns">
                    <section className="customer-account-panel">
                        <div className="customer-account-list">
                            {items.map((item) => (
                                <article className="customer-cart-item" key={item.id}>
                                    {item.product.image_url ? (
                                        <img src={item.product.image_url} alt="" />
                                    ) : (
                                        <div className="customer-cart-placeholder">NEXORA</div>
                                    )}
                                    <div className="customer-cart-item-info">
                                        <Link to={`/products/${item.product.id}`}>{item.product.name}</Link>
                                        <strong>{formatPrice(item.product.selling_price ?? item.product.price)}</strong>
                                        <div className="customer-cart-quantity" aria-label={`Quantity for ${item.product.name}`}>
                                            <span>Qty</span>
                                            <button
                                                type="button"
                                                aria-label={`Decrease quantity of ${item.product.name}`}
                                                disabled={isUpdating || item.quantity <= 1}
                                                onClick={() => updateQuantity(item, item.quantity - 1)}
                                            >
                                                <AppIcon icon={Minus} size={14} />
                                            </button>
                                            <strong>{item.quantity}</strong>
                                            <button
                                                type="button"
                                                aria-label={`Increase quantity of ${item.product.name}`}
                                                disabled={isUpdating}
                                                onClick={() => updateQuantity(item, item.quantity + 1)}
                                            >
                                                <AppIcon icon={Plus} size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                        <p className="customer-account-note">
                            Individual item removal is not available yet. You can update quantities or clear the cart.
                        </p>
                    </section>
                    <aside className="customer-account-panel customer-order-summary">
                        <h2>Order summary</h2>
                        <div>
                            <span>Subtotal</span>
                            <strong>{formatPrice(Number(cart.subtotal))}</strong>
                        </div>
                        <div>
                            <span>Shipping</span>
                            <strong>{formatPrice(Number(cart.shipping_charge))}</strong>
                        </div>
                        <div className="customer-summary-total">
                            <span>Total</span>
                            <strong>{formatPrice(Number(cart.total_amount))}</strong>
                        </div>
                        <button type="button" className="icon-text" onClick={() => navigate("/checkout")}>
                            Continue to checkout <AppIcon icon={ArrowRight} size={15} className="icon-arrow" />
                        </button>
                        <button
                            type="button"
                            className="customer-secondary-button"
                            disabled={isUpdating}
                            onClick={clearCart}
                        >
                            <AppIcon icon={Trash2} size={14} /> Clear cart
                        </button>
                    </aside>
                </div>
            ) : error ? null : (
                <div className="customer-account-state">
                    <h2>Your cart is empty</h2>
                    <p>Explore the collection and add something you love.</p>
                    <Link to="/products" className="icon-text">
                        Browse products <AppIcon icon={ArrowRight} size={14} className="icon-arrow" />
                    </Link>
                </div>
            )}
        </CustomerLayout>
    );
}

function CheckoutPage() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { customerApiRequest } = useAuth();
    const buyNowProductId = Number(searchParams.get("buyNow")) || null;
    const requestedQuantity = Math.max(1, Number(searchParams.get("quantity")) || 1);
    const [checkout, setCheckout] = useState(null);
    const [addresses, setAddresses] = useState([]);
    const [addressId, setAddressId] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const loadCheckout = useCallback(async () => {
        try {
            const [summary, addressResults] = await Promise.all([
                buyNowProductId
                    ? customerApiRequest("/checkout/buy-now", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            product_id: buyNowProductId,
                            quantity: requestedQuantity,
                        }),
                    })
                    : customerApiRequest("/checkout/cart", { method: "POST" }),
                customerApiRequest("/address/"),
            ]);
            setCheckout(summary);
            setAddresses(addressResults);
            setAddressId((current) => (
                addressResults.some((address) => String(address.id) === current)
                    ? current
                    : String(addressResults.find((address) => address.is_default)?.id || addressResults[0]?.id || "")
            ));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to prepare checkout.");
        } finally {
            setIsLoading(false);
        }
    }, [buyNowProductId, customerApiRequest, requestedQuantity]);

    useEffect(() => {
        loadCheckout();
    }, [loadCheckout]);

    function retryCheckout() {
        setIsLoading(true);
        setError("");
        loadCheckout();
    }

    async function placeOrder(event) {
        event.preventDefault();
        if (!addressId) {
            setError("Select a delivery address before placing your order.");
            return;
        }

        setError("");
        setIsSubmitting(true);
        try {
            const order = await customerApiRequest("/order/place", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    address_id: Number(addressId),
                    payment_method: "cod",
                    ...(buyNowProductId
                        ? { buy_now_product_id: buyNowProductId, quantity: requestedQuantity }
                        : {}),
                }),
            });
            notifyCartUpdated();
            navigate(`/account/orders/${order.id}`, {
                replace: true,
                state: { orderPlaced: true },
            });
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to place your order.");
        } finally {
            setIsSubmitting(false);
        }
    }

    const checkoutItems = buyNowProductId && checkout
        ? [{
            product_id: checkout.product_id,
            product_name: checkout.product_name,
            image_url: checkout.image_url,
            quantity: requestedQuantity,
            unit_price: checkout.unit_price,
            item_total: Number(checkout.unit_price) * requestedQuantity,
        }]
        : checkout?.items || [];
    const total = Number(checkout?.total_amount ?? 0);

    return (
        <CustomerLayout title="Checkout">
            <AccountLinks />
            <RequestError message={error} onRetry={retryCheckout} />
            {isLoading ? (
                <p className="customer-account-state" role="status">Preparing checkout...</p>
            ) : !checkoutItems.length && error ? null : !checkoutItems.length ? (
                <div className="customer-account-state">
                    <h2>Nothing to check out</h2>
                    <p>Add products to your cart before continuing.</p>
                    <Link to="/products">Browse products</Link>
                </div>
            ) : (
                <form className="customer-checkout-grid" onSubmit={placeOrder}>
                    <section className="customer-account-panel">
                        <div className="customer-panel-heading">
                            <h2>Delivery address</h2>
                            <Link to="/account/addresses" className="icon-text">
                                <AppIcon icon={MapPin} size={14} /> Manage addresses
                            </Link>
                        </div>
                        {addresses.length ? (
                            <div className="customer-address-options">
                                {addresses.map((address) => (
                                    <label className="customer-address-option" key={address.id}>
                                        <input
                                            type="radio"
                                            name="address"
                                            value={address.id}
                                            checked={addressId === String(address.id)}
                                            onChange={() => setAddressId(String(address.id))}
                                        />
                                        <span>
                                            <strong>{address.full_name}{address.is_default ? " · Default" : ""}</strong>
                                            <span>{address.house_number}, {address.street}{address.landmark ? `, ${address.landmark}` : ""}</span>
                                            <span>{address.city}, {address.state} {address.pincode}</span>
                                            <span>{address.phone_number}</span>
                                        </span>
                                    </label>
                                ))}
                            </div>
                        ) : (
                            <div className="customer-account-state">
                                <p>Add an address to continue.</p>
                                <Link to="/account/addresses" className="icon-text">
                                    <AppIcon icon={Plus} size={14} /> Add delivery address
                                </Link>
                            </div>
                        )}
                        <div className="customer-payment-note">
                            <span>Payment method</span>
                            <strong>Cash on Delivery</strong>
                            <p>This is the payment method currently supported by the store.</p>
                        </div>
                    </section>
                    <aside className="customer-account-panel customer-order-summary">
                        <h2>Order summary</h2>
                        {checkoutItems.map((item) => (
                            <div className="customer-checkout-item" key={item.product_id}>
                                <span>{item.product_name} × {item.quantity}</span>
                                <strong>{formatPrice(item.item_total)}</strong>
                            </div>
                        ))}
                        <div><span>Shipping</span><strong>{formatPrice(Number(checkout.shipping_charge))}</strong></div>
                        <div className="customer-summary-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
                        <button type="submit" className="icon-text" disabled={!addresses.length || isSubmitting}>
                            <AppIcon icon={PackageCheck} size={15} />
                            {isSubmitting ? "Placing order..." : "Place order"}
                        </button>
                    </aside>
                </form>
            )}
        </CustomerLayout>
    );
}

function ProfilePage() {
    const { customerApiRequest, logout, updateUser, user } = useAuth();
    const [profile, setProfile] = useState(user);
    const [form, setForm] = useState({
        name: user?.name || "",
        phone_number: user?.phone_number || "",
    });
    const [error, setError] = useState("");
    const [saveError, setSaveError] = useState("");
    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const loadProfile = useCallback(async () => {
        try {
            const result = await customerApiRequest("/auth/me");
            setProfile(result);
            setForm({
                name: result.name || "",
                phone_number: result.phone_number || "",
            });
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load your profile.");
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    function retryProfile() {
        setIsLoading(true);
        setError("");
        loadProfile();
    }

    function startEditing() {
        setForm({
            name: profile.name || "",
            phone_number: profile.phone_number || "",
        });
        setIsEditing(true);
        setSaveError("");
        setMessage("");
    }

    function cancelEditing() {
        setIsEditing(false);
        setSaveError("");
        setForm({
            name: profile.name || "",
            phone_number: profile.phone_number || "",
        });
    }

    async function saveProfile(event) {
        event.preventDefault();
        setIsSaving(true);
        setSaveError("");
        setMessage("");

        try {
            const result = await customerApiRequest("/auth/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name,
                    phone_number: form.phone_number.trim() || null,
                }),
            });
            setProfile(result.user);
            setForm({
                name: result.user.name || "",
                phone_number: result.user.phone_number || "",
            });
            updateUser(result.user);
            setIsEditing(false);
            setMessage("Profile updated successfully.");
        } catch (requestError) {
            setSaveError(requestError instanceof Error ? requestError.message : "Unable to update your profile.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <CustomerLayout title="My profile">
            <AccountLinks />
            <RequestError message={error} onRetry={retryProfile} />
            {isLoading ? (
                <p className="customer-account-state" role="status">Loading profile...</p>
            ) : profile ? (
                <section className="customer-account-panel customer-profile-panel">
                    {message && <p className="customer-account-success" role="status">{message}</p>}
                    {saveError && <p className="customer-account-error" role="alert">{saveError}</p>}
                    {isEditing ? (
                        <form className="customer-profile-form" onSubmit={saveProfile}>
                            <label>
                                Name
                                <input
                                    type="text"
                                    value={form.name}
                                    minLength={2}
                                    maxLength={100}
                                    required
                                    onChange={(event) => setForm((current) => ({
                                        ...current,
                                        name: event.target.value,
                                    }))}
                                />
                            </label>
                            <label>
                                Email
                                <input type="email" value={profile.email || ""} readOnly />
                            </label>
                            <label>
                                Phone number
                                <input
                                    type="tel"
                                    value={form.phone_number}
                                    minLength={form.phone_number ? 7 : undefined}
                                    maxLength={20}
                                    onChange={(event) => setForm((current) => ({
                                        ...current,
                                        phone_number: event.target.value,
                                    }))}
                                />
                            </label>
                            <div className="customer-profile-actions">
                                <button type="submit" disabled={isSaving}>
                                    <AppIcon icon={Save} size={14} />
                                    {isSaving ? "Saving..." : "Save changes"}
                                </button>
                                <button
                                    type="button"
                                    className="customer-secondary-button"
                                    disabled={isSaving}
                                    onClick={cancelEditing}
                                >
                                    <AppIcon icon={X} size={14} /> Cancel
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <dl>
                                <div><dt>Name</dt><dd>{profile.name || "—"}</dd></div>
                                <div><dt>Email</dt><dd>{profile.email || "—"}</dd></div>
                                <div><dt>Phone</dt><dd>{profile.phone_number || "Not added"}</dd></div>
                            </dl>
                            <button type="button" className="icon-text" onClick={startEditing}>
                                <AppIcon icon={Pencil} size={14} /> Edit profile
                            </button>
                        </>
                    )}
                    <button type="button" className="customer-secondary-button icon-text" onClick={logout}>
                        <AppIcon icon={LogOut} size={14} /> Sign out
                    </button>
                </section>
            ) : null}
        </CustomerLayout>
    );
}

function SettingsPage() {
    return (
        <CustomerLayout title="Settings">
            <AccountLinks />
            <section className="customer-account-panel customer-settings-panel">
                <AppIcon icon={Settings} size={38} />
                <h2>Account settings</h2>
                <p>Settings options will be available here when they are ready.</p>
                <Link to="/account">Back to profile</Link>
            </section>
        </CustomerLayout>
    );
}

function AddressBookPage() {
    const { customerApiRequest } = useAuth();
    const [addresses, setAddresses] = useState([]);
    const [form, setForm] = useState(emptyAddress);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const loadAddresses = useCallback(async () => {
        try {
            setAddresses(await customerApiRequest("/address/"));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load addresses.");
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadAddresses();
    }, [loadAddresses]);

    function retryAddresses() {
        setIsLoading(true);
        setError("");
        loadAddresses();
    }

    function editAddress(address) {
        setEditingId(address.id);
        setForm({
            ...address,
            landmark: address.landmark || "",
        });
        setMessage("");
        setError("");
    }

    function resetForm() {
        setEditingId(null);
        setForm(emptyAddress);
    }

    async function saveAddress(event) {
        event.preventDefault();
        setIsSaving(true);
        setError("");
        setMessage("");
        const requestBody = {
            ...form,
            landmark: form.landmark || null,
        };

        try {
            await customerApiRequest(
                editingId ? `/address/update/${editingId}` : "/address/add",
                {
                    method: editingId ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(requestBody),
                },
            );
            resetForm();
            setMessage(editingId ? "Address updated." : "Address added.");
            await loadAddresses();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to save this address.");
        } finally {
            setIsSaving(false);
        }
    }

    async function deleteAddress(address) {
        if (!window.confirm(`Delete the address for ${address.full_name}?`)) {
            return;
        }

        setError("");
        setMessage("");
        try {
            await customerApiRequest(`/address/delete/${address.id}`, { method: "DELETE" });
            if (editingId === address.id) {
                resetForm();
            }
            setMessage("Address deleted.");
            await loadAddresses();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to delete this address.");
        }
    }

    return (
        <CustomerLayout title="Your addresses">
            <AccountLinks />
            <RequestError message={error} onRetry={retryAddresses} />
            {message && <p className="customer-account-success" role="status">{message}</p>}
            <div className="customer-account-columns">
                <section className="customer-account-panel">
                    <div className="customer-panel-heading">
                        <h2>Saved addresses</h2>
                        <span>{addresses.length}</span>
                    </div>
                    {isLoading ? (
                        <p className="customer-account-state" role="status">Loading addresses...</p>
                    ) : addresses.length ? (
                        <div className="customer-address-list">
                            {addresses.map((address) => (
                                <article className="customer-address-card" key={address.id}>
                                    <div>
                                        <strong>{address.full_name}</strong>
                                        {address.is_default && <span className="customer-default-badge">Default</span>}
                                    </div>
                                    <p>{address.house_number}, {address.street}{address.landmark ? `, ${address.landmark}` : ""}</p>
                                    <p>{address.city}, {address.state} {address.pincode}, {address.country}</p>
                                    <p>{address.phone_number}</p>
                                    <div className="customer-inline-actions">
                                        <button type="button" className="icon-text" onClick={() => editAddress(address)}>
                                            <AppIcon icon={Pencil} size={13} /> Edit
                                        </button>
                                        <button type="button" className="icon-text" onClick={() => deleteAddress(address)}>
                                            <AppIcon icon={Trash2} size={13} /> Delete
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : error ? null : (
                        <p className="customer-account-state">No saved addresses yet.</p>
                    )}
                </section>

                <form className="customer-account-panel customer-address-form" onSubmit={saveAddress}>
                    <h2>{editingId ? "Edit address" : "Add address"}</h2>
                    <div className="customer-address-fields">
                        {addressFields.map((field) => (
                            <label key={field.name}>
                                <span>{field.label}</span>
                                <input
                                    name={field.name}
                                    type={field.name === "phone_number" || field.name === "pincode" ? "tel" : "text"}
                                    value={form[field.name]}
                                    required={Boolean(field.required)}
                                    minLength={field.name === "phone_number" ? 10 : undefined}
                                    maxLength={field.name === "phone_number" ? 15 : field.name === "pincode" ? 10 : undefined}
                                    onChange={(event) => setForm((current) => ({
                                        ...current,
                                        [field.name]: event.target.value,
                                    }))}
                                />
                            </label>
                        ))}
                    </div>
                    <label className="customer-checkbox-row">
                        <input
                            type="checkbox"
                            checked={form.is_default}
                            onChange={(event) => setForm((current) => ({
                                ...current,
                                is_default: event.target.checked,
                            }))}
                        />
                        <span>Set as default address</span>
                    </label>
                    <div className="customer-inline-actions">
                        <button type="submit" disabled={isSaving}>
                            <AppIcon icon={editingId ? Save : Plus} size={14} />
                            {isSaving ? "Saving..." : editingId ? "Save changes" : "Add address"}
                        </button>
                        {editingId && (
                            <button type="button" className="customer-secondary-button" onClick={resetForm}>
                                <AppIcon icon={X} size={14} /> Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </CustomerLayout>
    );
}

function OrdersPage() {
    const { customerApiRequest } = useAuth();
    const [orders, setOrders] = useState([]);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isCancelling, setIsCancelling] = useState(null);

    const loadOrders = useCallback(async () => {
        try {
            setOrders(await customerApiRequest("/order/my-orders"));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load your orders.");
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadOrders();
    }, [loadOrders]);

    function retryOrders() {
        setIsLoading(true);
        setError("");
        loadOrders();
    }

    async function cancelOrder(order) {
        if (!window.confirm(`Cancel order ${order.order_number}?`)) {
            return;
        }
        setIsCancelling(order.id);
        setError("");
        try {
            await customerApiRequest(`/order/${order.id}/cancel`, { method: "POST" });
            await loadOrders();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to cancel this order.");
        } finally {
            setIsCancelling(null);
        }
    }

    return (
        <CustomerLayout title="My orders">
            <AccountLinks />
            <RequestError message={error} onRetry={retryOrders} />
            {isLoading ? (
                <p className="customer-account-state" role="status">Loading orders...</p>
            ) : orders.length ? (
                <div className="customer-order-list">
                    {orders.map((order) => (
                        <article className="customer-account-panel customer-order-card" key={order.id}>
                            <div className="customer-order-card-heading">
                                <div>
                                    <span>Order {order.order_number}</span>
                                    <small>{new Date(order.created_at).toLocaleDateString()}</small>
                                </div>
                                <span className="customer-status-pill">{formatStatus(order.order_status)}</span>
                            </div>
                            <div className="customer-order-card-summary">
                                <span>{order.items.length} item{order.items.length === 1 ? "" : "s"}</span>
                                <strong>{formatPrice(order.total_amount)}</strong>
                                <span>Payment: {formatStatus(order.payment_status)}</span>
                            </div>
                            <div className="customer-inline-actions">
                                <Link to={`/account/orders/${order.id}`} className="icon-text">
                                    <AppIcon icon={Truck} size={14} /> View details & track
                                </Link>
                                {["pending", "confirmed"].includes(order.order_status) && (
                                    <button
                                        type="button"
                                        disabled={isCancelling === order.id}
                                        onClick={() => cancelOrder(order)}
                                    >
                                        <AppIcon icon={X} size={14} />
                                        {isCancelling === order.id ? "Cancelling..." : "Cancel order"}
                                    </button>
                                )}
                            </div>
                        </article>
                    ))}
                </div>
            ) : error ? null : (
                <div className="customer-account-state">
                    <h2>No orders yet</h2>
                    <p>Your orders will appear here after checkout.</p>
                    <Link to="/products" className="icon-text">
                        Browse products <AppIcon icon={ArrowRight} size={14} className="icon-arrow" />
                    </Link>
                </div>
            )}
        </CustomerLayout>
    );
}

function formatStatus(status = "") {
    return status
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function OrderDetailsPage() {
    const { orderId } = useParams();
    const { customerApiRequest } = useAuth();
    const [order, setOrder] = useState(null);
    const [tracking, setTracking] = useState(null);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    const loadOrder = useCallback(async () => {
        try {
            const [orders, trackingResult] = await Promise.all([
                customerApiRequest("/order/my-orders"),
                customerApiRequest(`/order/${orderId}/track`),
            ]);
            const foundOrder = orders.find((item) => item.id === Number(orderId));
            if (!foundOrder) {
                throw new Error("Order not found.");
            }
            setOrder(foundOrder);
            setTracking(trackingResult);
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load this order.");
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest, orderId]);

    useEffect(() => {
        loadOrder();
    }, [loadOrder]);

    function retryOrder() {
        setIsLoading(true);
        setError("");
        loadOrder();
    }

    return (
        <CustomerLayout title="Order details">
            <AccountLinks />
            <RequestError message={error} onRetry={retryOrder} />
            {isLoading ? (
                <p className="customer-account-state" role="status">Loading order...</p>
            ) : order ? (
                <div className="customer-order-detail-grid">
                    <section className="customer-account-panel">
                        <div className="customer-panel-heading">
                            <h2>{order.order_number}</h2>
                            <span className="customer-status-pill">{formatStatus(tracking?.order_status)}</span>
                        </div>
                        <p className="customer-account-note">
                            Placed {new Date(order.created_at).toLocaleString()}
                        </p>
                        <div className="customer-order-items">
                            {order.items.map((item) => (
                                <article key={item.id}>
                                    {item.image_url ? <img src={item.image_url} alt="" /> : <div className="customer-cart-placeholder">NEXORA</div>}
                                    <div>
                                        <strong>{item.product_name}</strong>
                                        <span>Qty {item.quantity} · {formatPrice(item.unit_price)} each</span>
                                    </div>
                                    <strong>{formatPrice(item.item_total)}</strong>
                                </article>
                            ))}
                        </div>
                        <div className="customer-payment-note">
                            <strong>Payment: {formatStatus(tracking?.payment_status)}</strong>
                            <p>{formatStatus(order.payment_method)}</p>
                        </div>
                    </section>
                    <aside className="customer-account-panel customer-order-summary">
                        <h2>Delivery</h2>
                        <p><strong>{order.full_name}</strong></p>
                        <p>{order.house_number}, {order.street}{order.landmark ? `, ${order.landmark}` : ""}</p>
                        <p>{order.city}, {order.state} {order.pincode}, {order.country}</p>
                        <p>{order.phone_number}</p>
                        <div className="customer-summary-total">
                            <span>Order total</span>
                            <strong>{formatPrice(order.total_amount)}</strong>
                        </div>
                        <Link className="customer-primary-link icon-text" to="/account/orders">
                            <AppIcon icon={ArrowLeft} size={14} /> Back to my orders
                        </Link>
                    </aside>
                </div>
            ) : null}
        </CustomerLayout>
    );
}

export {
    AddressBookPage,
    CartPage,
    CheckoutPage,
    OrderDetailsPage,
    OrdersPage,
    ProfilePage,
    SettingsPage,
};
