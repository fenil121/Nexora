
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Heart,
    Trash2,
    ShoppingCart,
    ArrowRight,
} from "lucide-react";

import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { formatPrice } from "../storefront/catalog_utils";
import "./Wishlist.css";
import {
    CustomerLayout,
    RequestError,
} from "../account/AccountShared";

function WishlistPage() {
    const { customerApiRequest } = useAuth();

    const [wishlist, setWishlist] = useState([]);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isUpdating, setIsUpdating] = useState(false);

    // Load wishlist from backend
    const loadWishlist = useCallback(async () => {
        try {
            setError("");

            const response = await customerApiRequest("/wishlist/");

            setWishlist(Array.isArray(response) ? response : []);
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to load your wishlist."
            );
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadWishlist();
    }, [loadWishlist]);

    // Retry wishlist loading
    function retryWishlist() {
        setIsLoading(true);
        setError("");
        loadWishlist();
    }

    // Remove product from wishlist
    async function removeFromWishlist(item) {
        setIsUpdating(true);
        setError("");

        try {
            await customerApiRequest(`/wishlist/${item.id}`, {
                method: "DELETE",
            });

            setWishlist((previous) =>
                previous.filter(
                    (wishlistItem) => wishlistItem.id !== item.id
                )
            );
        } catch (requestError) {
            setError(
                requestError instanceof Error
                    ? requestError.message
                    : "Unable to remove product from wishlist."
            );
        } finally {
            setIsUpdating(false);
        }
    }

    return (
        <CustomerLayout title="My Wishlist">

            <RequestError
                message={error}
                onRetry={retryWishlist}
            />

            {isLoading ? (
                <p className="customer-account-state" role="status">
                    Loading your wishlist...
                </p>
            ) : wishlist.length > 0 ? (

                <section className="customer-wishlist-grid">

                    {wishlist.map((item) => {
                        const product = item.product;

                        if (!product) return null;

                        return (
                            <article
                                className="customer-wishlist-card"
                                key={item.id}
                            >

                                {/* Product Image */}
                                <Link
                                    to={`/products/${product.id}`}
                                    className="customer-wishlist-image"
                                >
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                        />
                                    ) : (
                                        <div className="customer-wishlist-placeholder">
                                            NEXORA
                                        </div>
                                    )}
                                </Link>

                                {/* Product Details */}
                                <div className="customer-wishlist-info">

                                    <Link
                                        to={`/products/${product.id}`}
                                        className="customer-wishlist-name"
                                    >
                                        {product.name}
                                    </Link>

                                    {product.brand && (
                                        <span className="customer-wishlist-brand">
                                            {product.brand}
                                        </span>
                                    )}

                                    <div className="customer-wishlist-price">
                                        <strong>
                                            {formatPrice(
                                                product.selling_price ??
                                                product.price
                                            )}
                                        </strong>

                                        {Number(product.price) >
                                            Number(product.selling_price) && (
                                            <del>
                                                {formatPrice(product.price)}
                                            </del>
                                        )}
                                    </div>

                                    <div className="customer-wishlist-actions">

                                        <button
                                            type="button"
                                            className="customer-wishlist-remove"
                                            disabled={isUpdating}
                                            onClick={() =>
                                                removeFromWishlist(item)
                                            }
                                        >
                                            <AppIcon
                                                icon={Trash2}
                                                size={15}
                                            />
                                            Remove
                                        </button>

                                        <Link
                                            to={`/products/${product.id}`}
                                            className="customer-wishlist-view"
                                        >
                                            View product
                                            <AppIcon
                                                icon={ArrowRight}
                                                size={14}
                                            />
                                        </Link>

                                    </div>
                                </div>

                            </article>
                        );
                    })}

                </section>

            ) : error ? null : (

                <div className="customer-account-state customer-wishlist-empty">

                    <AppIcon
                        icon={Heart}
                        size={38}
                    />

                    <h2>Your wishlist is empty</h2>

                    <p>
                        Save your favourite products here and find them
                        whenever you need them.
                    </p>

                    <Link to="/products" className="icon-text">
                        Explore products
                        <AppIcon
                            icon={ArrowRight}
                            size={14}
                        />
                    </Link>

                </div>
            )}

        </CustomerLayout>
    );
}

export default WishlistPage;
