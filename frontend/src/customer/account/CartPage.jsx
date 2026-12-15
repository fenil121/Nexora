
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    ArrowRight,
    Minus,
    Plus,
    Trash2,
} from "lucide-react";

import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { formatPrice } from "../storefront/catalog_utils";
import { notifyCartUpdated } from "../../services/cart_events";

import {
    CustomerLayout,
    AccountLinks,
    RequestError,
} from "./AccountShared";

function CartPage() {
    const navigate = useNavigate();
    const { customerApiRequest } = useAuth();

    const [cart, setCart] = useState(null);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState(false);

    // Load cart from backend
    const loadCart = useCallback(async () => {
        try {
            setError("");
            setCart(await customerApiRequest("/cart/"));
        } catch (requestError) {
            if (requestError?.status === 404) {
                setCart(null);
            } else {
                setError(
                    requestError instanceof Error
                        ? requestError.message
                        : "Unable to load your cart."
                );
            }
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadCart();
    }, [loadCart]);

    // Retry cart loading
    function retryCart() {
        setIsLoading(true);
        setError("");
        loadCart();
    }

    // Update product quantity
    async function updateQuantity(item, quantity) {
        setIsUpdating(true);
        setError("");

        try {
            await customerApiRequest(`/cart/update/${item.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ quantity }),
            });

            notifyCartUpdated();
            await loadCart();
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to update the cart."
            );
        } finally {
            setIsUpdating(false);
        }
    }

    // Clear all cart items
    async function clearCart() {
        if (!window.confirm("Clear all items from your cart?")) {
            return;
        }

        setIsUpdating(true);
        setError("");

        try {
            await customerApiRequest("/cart/delete", {
                method: "DELETE",
            });

            setCart(null);
            notifyCartUpdated();
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to clear the cart."
            );
        } finally {
            setIsUpdating(false);
        }
    }

    const items = cart?.items || [];

    return (
        <CustomerLayout title="Your cart">
            <AccountLinks />

            <RequestError
                message={error}
                onRetry={retryCart}
            />

            {isLoading ? (
                <p className="customer-account-state" role="status">
                    Loading your cart...
                </p>
            ) : items.length ? (
                <div className="customer-account-columns">

                    {/* Cart products */}
                    <section className="customer-account-panel">
                        <div className="customer-account-list">
                            {items.map((item) => (
                                <article
                                    className="customer-cart-item"
                                    key={item.id}
                                >
                                    {item.product.image_url ? (
                                        <img
                                            src={item.product.image_url}
                                            alt=""
                                        />
                                    ) : (
                                        <div className="customer-cart-placeholder">
                                            NEXORA
                                        </div>
                                    )}

                                    <div className="customer-cart-item-info">
                                        <Link
                                            to={`/products/${item.product.id}`}
                                        >
                                            {item.product.name}
                                        </Link>

                                        <strong>
                                            {formatPrice(
                                                item.product.selling_price ??
                                                item.product.price
                                            )}
                                        </strong>

                                        {/* Quantity controls */}
                                        <div
                                            className="customer-cart-quantity"
                                            aria-label={`Quantity for ${item.product.name}`}
                                        >
                                            <span>Qty</span>

                                            <button
                                                type="button"
                                                aria-label={`Decrease quantity of ${item.product.name}`}
                                                disabled={
                                                    isUpdating ||
                                                    item.quantity <= 1
                                                }
                                                onClick={() =>
                                                    updateQuantity(
                                                        item,
                                                        item.quantity - 1
                                                    )
                                                }
                                            >
                                                <AppIcon
                                                    icon={Minus}
                                                    size={14}
                                                />
                                            </button>

                                            <strong>{item.quantity}</strong>

                                            <button
                                                type="button"
                                                aria-label={`Increase quantity of ${item.product.name}`}
                                                disabled={isUpdating}
                                                onClick={() =>
                                                    updateQuantity(
                                                        item,
                                                        item.quantity + 1
                                                    )
                                                }
                                            >
                                                <AppIcon
                                                    icon={Plus}
                                                    size={14}
                                                />
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>

                        <p className="customer-account-note">
                            Individual item removal is not available yet.
                            You can update quantities or clear the cart.
                        </p>
                    </section>

                    {/* Order summary */}
                    <aside className="customer-account-panel customer-order-summary">
                        <h2>Order summary</h2>

                        <div>
                            <span>Subtotal</span>
                            <strong>
                                {formatPrice(Number(cart.subtotal))}
                            </strong>
                        </div>

                        <div>
                            <span>Shipping</span>
                            <strong>
                                {formatPrice(Number(cart.shipping_charge))}
                            </strong>
                        </div>

                        <div className="customer-summary-total">
                            <span>Total</span>
                            <strong>
                                {formatPrice(Number(cart.total_amount))}
                            </strong>
                        </div>

                        <button
                            type="button"
                            className="icon-text"
                            onClick={() => navigate("/checkout")}
                        >
                            Continue to checkout

                            <AppIcon
                                icon={ArrowRight}
                                size={15}
                                className="icon-arrow"
                            />
                        </button>

                        <button
                            type="button"
                            className="customer-secondary-button"
                            disabled={isUpdating}
                            onClick={clearCart}
                        >
                            <AppIcon icon={Trash2} size={14} />
                            Clear cart
                        </button>
                    </aside>
                </div>
            ) : error ? null : (
                <div className="customer-account-state">
                    <h2>Your cart is empty</h2>

                    <p>
                        Explore the collection and add something you love.
                    </p>

                    <Link to="/products" className="icon-text">
                        Browse products

                        <AppIcon
                            icon={ArrowRight}
                            size={14}
                            className="icon-arrow"
                        />
                    </Link>
                </div>
            )}
        </CustomerLayout>
    );
}

export default CartPage;
