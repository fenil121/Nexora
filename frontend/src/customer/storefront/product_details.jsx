
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowRight,
    Heart,
    RefreshCw,
    ShoppingCart,
    Zap,
    Star,
    Trash2,
} from "lucide-react";

import Navbar from "../../components/Navbar/Navbar";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";

import {
    formatPrice,
    getCategoryLabel,
} from "./catalog_utils";

import { useCatalogData } from "./use_catalog_data";
import { notifyCartUpdated } from "../../services/cart_events";

import "./catalog.css";


function ProductDetails() {
    const { productId } = useParams();
    const navigate = useNavigate();

    const {
        categories,
        error: catalogError,
        isLoading,
        products,
        retry,
    } = useCatalogData();

    const {
        customerApiRequest,
        status,
        user,
    } = useAuth();

    const [quantity, setQuantity] = useState("1");
    const [actionError, setActionError] = useState("");
    const [actionMessage, setActionMessage] = useState("");
    const [isAddingToCart, setIsAddingToCart] = useState(false);

    // Wishlist states
    const [wishlistItem, setWishlistItem] = useState(null);
    const [isWishlistLoading, setIsWishlistLoading] = useState(false);
    const [wishlistToast, setWishlistToast] = useState(null);

    // Product review states
    const [reviews, setReviews] = useState([]);
    const [ratingSummary, setRatingSummary] = useState(null);
    const [myReview, setMyReview] = useState(null);
    const [reviewPermission, setReviewPermission] = useState(null);
    const [selectedRating, setSelectedRating] = useState(0);
    const [reviewText, setReviewText] = useState("");
    const [reviewError, setReviewError] = useState("");
    const [reviewMessage, setReviewMessage] = useState("");
    const [isReviewsLoading, setIsReviewsLoading] = useState(true);
    const [isSubmittingReview, setIsSubmittingReview] = useState(false);
    const [isDeletingReview, setIsDeletingReview] = useState(false);

    const toastTimer = useRef(null);

    // Selected product
    const product = products.find(
        (item) => item.id === Number(productId)
    );

    const category = categories.find(
        (item) => item.id === product?.category_id
    );

    const isCustomer =
        status === "authenticated" && user?.role === "customer";

    // Load wishlist for logged-in customer
    useEffect(() => {
        let isMounted = true;

        async function loadWishlist() {
            if (!isCustomer) {
                setWishlistItem(null);
                return;
            }

            try {
                const result = await customerApiRequest("/wishlist/");

                if (isMounted) {
                    const existingItem = result.find(
                        (item) => item.product_id === Number(productId)
                    );

                    setWishlistItem(existingItem || null);
                }
            } catch (error) {
                console.error("Unable to load wishlist:", error);
            }
        }

        loadWishlist();

        return () => {
            isMounted = false;
        };
    }, [isCustomer, customerApiRequest, productId]);

    // Load product reviews and rating summary
    useEffect(() => {
        let isMounted = true;

        async function loadProductReviews() {
            setIsReviewsLoading(true);
            setReviewError("");

            setReviews([]);
            setRatingSummary(null);
            setMyReview(null);
            setReviewPermission(null);
            setSelectedRating(0);
            setReviewText("");

            try {
                const [reviewsResult, summaryResult] = await Promise.all([
                    customerApiRequest(`/reviews/${productId}`),
                    customerApiRequest(`/reviews/summary/${productId}`),
                ]);

                if (!isMounted) return;

                setReviews(Array.isArray(reviewsResult) ? reviewsResult : []);
                setRatingSummary(summaryResult);

                // Permission and own review are customer-only APIs
                if (isCustomer) {
                    const [permissionResult, myReviewResult] =
                        await Promise.all([
                            customerApiRequest(
                                `/reviews/permission/${productId}`
                            ),
                            customerApiRequest(
                                `/reviews/my-review/${productId}`
                            ),
                        ]);

                    if (!isMounted) return;

                    setReviewPermission(permissionResult);
                    setMyReview(myReviewResult || null);

                    if (myReviewResult) {
                        setSelectedRating(Number(myReviewResult.rating));
                        setReviewText(myReviewResult.review || "");
                    }
                }
            } catch (error) {
                if (isMounted) {
                    setReviewError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load product reviews."
                    );
                }
            } finally {
                if (isMounted) {
                    setIsReviewsLoading(false);
                }
            }
        }

        if (status !== "loading") {
            loadProductReviews();
        }

        return () => {
            isMounted = false;
        };
    }, [productId, isCustomer, status, customerApiRequest]);

    // Wishlist popup - 2 seconds
    function showWishlistToast(message, isError = false) {
        if (toastTimer.current) {
            clearTimeout(toastTimer.current);
        }

        setWishlistToast({
            message,
            isError,
        });

        toastTimer.current = setTimeout(() => {
            setWishlistToast(null);
            toastTimer.current = null;
        }, 2000);
    }

    // Clear popup timer on page unmount
    useEffect(() => {
        return () => {
            if (toastTimer.current) {
                clearTimeout(toastTimer.current);
            }
        };
    }, []);

    // Add or remove Wishlist
    async function handleWishlistToggle() {
        if (!isCustomer) {
            navigate("/customer/login");
            return;
        }

        if (isWishlistLoading || !product) {
            return;
        }

        setIsWishlistLoading(true);

        try {
            if (wishlistItem) {
                await customerApiRequest(
                    `/wishlist/${wishlistItem.id}`,
                    {
                        method: "DELETE",
                    }
                );

                setWishlistItem(null);
                showWishlistToast("Removed from Wishlist");
            } else {
                const result = await customerApiRequest("/wishlist/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        product_id: product.id,
                    }),
                });

                setWishlistItem(result);
                showWishlistToast("Added to Wishlist");
            }
        } catch (error) {
            console.error("Wishlist operation failed:", error);

            showWishlistToast(
                error instanceof Error
                    ? error.message
                    : "Wishlist update failed",
                true
            );
        } finally {
            setIsWishlistLoading(false);
        }
    }

    // Quantity validation
    const parsedQuantity = Number(quantity);

    const validQuantity =
        Number.isInteger(parsedQuantity) &&
        parsedQuantity > 0 &&
        parsedQuantity <= (product?.stock || 0);

    // Add product to cart
    async function addToCart() {
        if (!isCustomer) {
            navigate("/customer/login");
            return;
        }

        setActionError("");
        setActionMessage("");
        setIsAddingToCart(true);

        try {
            await customerApiRequest("/cart/add", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    product_id: product.id,
                    quantity: parsedQuantity,
                }),
            });

            notifyCartUpdated();
            setActionMessage("Added to your cart.");

        } catch (error) {
            setActionError(
                error instanceof Error
                    ? error.message
                    : "Unable to add this product."
            );
        } finally {
            setIsAddingToCart(false);
        }
    }

    // Buy now
    function buyNow() {
        if (!isCustomer) {
            navigate("/customer/login");
            return;
        }

        navigate(
            `/checkout?buyNow=${product.id}&quantity=${parsedQuantity}`
        );
    }

    // Submit product rating and review
    async function handleReviewSubmit(event) {
        event.preventDefault();

        setReviewError("");
        setReviewMessage("");

        if (!isCustomer) {
            navigate("/customer/login");
            return;
        }

        if (!selectedRating) {
            setReviewError("Please select a star rating.");
            return;
        }

        if (!reviewPermission?.can_review) {
            setReviewError(
                reviewPermission?.message ||
                "You are not eligible to review this product."
            );
            return;
        }

        setIsSubmittingReview(true);

        try {
            await customerApiRequest(`/reviews/${productId}`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    rating: selectedRating,
                    review: reviewText.trim() || null,
                }),
            });

            setReviewMessage("Your review has been submitted successfully.");

            // Refresh review data after successful submission
            const [reviewsResult, summaryResult, myReviewResult, permissionResult] =
                await Promise.all([
                    customerApiRequest(`/reviews/${productId}`),
                    customerApiRequest(`/reviews/summary/${productId}`),
                    customerApiRequest(`/reviews/my-review/${productId}`),
                    customerApiRequest(`/reviews/permission/${productId}`),
                ]);

            setReviews(Array.isArray(reviewsResult) ? reviewsResult : []);
            setRatingSummary(summaryResult);
            setMyReview(myReviewResult || null);
            setReviewPermission(permissionResult);
        } catch (error) {
            setReviewError(
                error instanceof Error
                    ? error.message
                    : "Unable to submit your review."
            );
        } finally {
            setIsSubmittingReview(false);
        }
    }

    // Delete own review
    async function handleReviewDelete() {
        if (!myReview || isDeletingReview) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete your review?"
        );

        if (!confirmed) return;

        setIsDeletingReview(true);
        setReviewError("");
        setReviewMessage("");

        try {
            await customerApiRequest(`/reviews/${myReview.id}`, {
                method: "DELETE",
            });

            setMyReview(null);
            setSelectedRating(0);
            setReviewText("");

            const [reviewsResult, summaryResult, permissionResult] =
                await Promise.all([
                    customerApiRequest(`/reviews/${productId}`),
                    customerApiRequest(`/reviews/summary/${productId}`),
                    customerApiRequest(`/reviews/permission/${productId}`),
                ]);

            setReviews(Array.isArray(reviewsResult) ? reviewsResult : []);
            setRatingSummary(summaryResult);
            setReviewPermission(permissionResult);

            setReviewMessage("Your review has been deleted.");
        } catch (error) {
            setReviewError(
                error instanceof Error
                    ? error.message
                    : "Unable to delete your review."
            );
        } finally {
            setIsDeletingReview(false);
        }
    }

    // Format review date
    function formatReviewDate(dateValue) {
        if (!dateValue) return "";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) return "";

        return date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
        });
    }

    // Display rating stars
    function renderStars(rating, size = 17) {
    const safeRating = Number(rating) || 0;

    const ratingClass =
        safeRating <= 2
            ? "rating-red"
            : safeRating < 4
                ? "rating-yellow"
                : "rating-green";

    return (
        <span
            className={`storefront-review-stars ${ratingClass}`}
            aria-label={`${safeRating} out of 5 stars`}
        >
            {[1, 2, 3, 4, 5].map((star) => {
                const fillPercentage = Math.max(
                    0,
                    Math.min(100, (safeRating - star + 1) * 100)
                );

                return (
                    <span
                        className="storefront-review-star"
                        key={star}
                    >
                        <Star
                            size={size}
                            fill="none"
                            strokeWidth={1.8}
                        />

                        <span
                            className="storefront-review-star-fill"
                            style={{ width: `${fillPercentage}%` }}
                        >
                            <Star
                                size={size}
                                fill="currentColor"
                                strokeWidth={1.8}
                            />
                        </span>
                    </span>
                );
            })}
        </span>
    );
}

    return (
        <div className="storefront-catalog-page">

            <Navbar categories={categories} />

            <main className="storefront-catalog-content">

                {/* Breadcrumb */}
                <div className="storefront-catalog-breadcrumb">
                    <Link to="/">Home</Link>
                    <span aria-hidden="true">/</span>
                    <Link to="/products">Products</Link>
                    <span aria-hidden="true">/</span>
                    <strong>
                        {product?.name || "Product details"}
                    </strong>
                </div>

                {/* Catalog Error */}
                {catalogError && (
                    <div
                        className="storefront-catalog-error"
                        role="alert"
                    >
                        <p>{catalogError}</p>

                        <button
                            type="button"
                            className="icon-text"
                            onClick={retry}
                        >
                            <AppIcon icon={RefreshCw} size={14} />
                            Try again
                        </button>
                    </div>
                )}

                {/* Loading */}
                {isLoading ? (
                    <p
                        className="storefront-catalog-state"
                        role="status"
                    >
                        Loading product...
                    </p>
                ) : catalogError ? null : !product ? (

                    /* Product Not Found */
                    <div className="storefront-catalog-state">
                        <h2>Product not found</h2>

                        <p>
                            This product may no longer be available.
                        </p>

                        <Link
                            to="/products"
                            className="icon-text"
                        >
                            Browse products
                            <AppIcon
                                icon={ArrowRight}
                                size={14}
                                className="icon-arrow"
                            />
                        </Link>
                    </div>

                ) : (
                    <>
                        {/* Product Details */}
                        <section className="storefront-product-detail">

                            {/* Product Image and Purchase Controls */}
                            <div className="storefront-product-detail-left">
                                <div className="storefront-product-detail-image">

                                {product.image_url ? (
                                    <img
                                        src={product.image_url}
                                        alt={product.name}
                                    />
                                ) : (
                                    <div className="storefront-product-placeholder">
                                        NEXORA
                                    </div>
                                )}

                                {/* Wishlist Button */}
                                <button
                                    type="button"
                                    className={`storefront-detail-wishlist-button ${
                                        wishlistItem ? "is-wishlisted" : ""
                                    }`}
                                    onClick={handleWishlistToggle}
                                    disabled={isWishlistLoading}
                                    aria-label={
                                        wishlistItem
                                            ? "Remove from wishlist"
                                            : "Add to wishlist"
                                    }
                                    title={
                                        wishlistItem
                                            ? "Remove from Wishlist"
                                            : "Add to Wishlist"
                                    }
                                >
                                    <Heart
                                        size={21}
                                        fill={
                                            wishlistItem
                                                ? "currentColor"
                                                : "none"
                                        }
                                    />
                                </button>

                                {/* Wishlist Popup */}
                                {wishlistToast && (
                                    <span
                                        key={wishlistToast.message}
                                        className={`storefront-detail-wishlist-toast ${
                                            wishlistToast.isError
                                                ? "wishlist-toast-error"
                                                : ""
                                        }`}
                                        role="status"
                                    >
                                        {wishlistToast.message}
                                    </span>
                                )}

                                </div>

                                {/* Quantity and Purchase Controls - directly below product image */}
                                {/* Quantity */}
                                {product.stock > 0 && (
                                    <label className="storefront-product-quantity">
                                        <span>Quantity</span>

                                        <input
                                            type="number"
                                            min="1"
                                            max={product.stock}
                                            value={quantity}
                                            onChange={(event) =>
                                                setQuantity(event.target.value)
                                            }
                                            onBlur={() => {
                                                if (!validQuantity) {
                                                    setQuantity("1");
                                                }
                                            }}
                                        />
                                    </label>
                                )}

                                {/* Feedback */}
                                {(actionError || actionMessage) && (
                                    <p
                                        className={
                                            actionError
                                                ? "storefront-product-feedback is-error"
                                                : "storefront-product-feedback"
                                        }
                                        role={actionError ? "alert" : "status"}
                                    >
                                        {actionError || actionMessage}
                                    </p>
                                )}

                                {/* Product Actions */}
                                <div className="storefront-product-detail-actions">

                                    <button
                                        type="button"
                                        disabled={!validQuantity || isAddingToCart}
                                        onClick={addToCart}
                                    >
                                        <AppIcon
                                            icon={ShoppingCart}
                                            size={17}
                                        />

                                        {isAddingToCart
                                            ? "Adding..."
                                            : "Add to cart"}
                                    </button>

                                    <button
                                        type="button"
                                        className="is-secondary"
                                        disabled={!validQuantity}
                                        onClick={buyNow}
                                    >
                                        <AppIcon icon={Zap} size={17} />
                                        Buy now
                                    </button>

                                </div>
                            </div>

                            {/* Product Information */}
                            <div className="storefront-product-detail-info">

                                <span className="storefront-product-category">
                                    {category
                                        ? getCategoryLabel(category, categories)
                                        : "Nexora"}
                                </span>

                                <h1>{product.name}</h1>

                                {product.brand && (
                                    <p className="storefront-product-brand">
                                        {product.brand}
                                    </p>
                                )}

                                {/* Product Rating Summary */}
                                {ratingSummary && (
                                    <a
                                        href="#product-reviews"
                                        className="storefront-detail-rating-link"
                                    >
                                        {renderStars(
                                            ratingSummary.average_rating
                                        )}

                                        <strong>
                                            {ratingSummary.average_rating !== null
                                                ? Number(
                                                    ratingSummary.average_rating
                                                ).toFixed(1)
                                                : "No rating"}
                                        </strong>

                                        <span>
                                            ({ratingSummary.total_reviews} reviews)
                                        </span>
                                    </a>
                                )}

                                {/* Price */}
                                <div className="storefront-product-detail-price">
                                    <strong>
                                        {formatPrice(product.selling_price)}
                                    </strong>

                                    {Number(product.price) >
                                        Number(product.selling_price) && (
                                        <del>
                                            {formatPrice(product.price)}
                                        </del>
                                    )}
                                </div>

                                {/* Stock */}
                                <p className="storefront-product-detail-stock">
                                    {product.stock > 0
                                        ? `${product.stock} in stock`
                                        : "Currently out of stock"}
                                </p>

                                {/* Description */}
                                {product.description && (
                                    <p className="storefront-product-detail-description">
                                        {product.description}
                                    </p>
                                )}

                                {/* Product Attributes */}
                                {(product.material ||
                                    product.color ||
                                    product.style ||
                                    product.gender ||
                                    (Array.isArray(product.sizes) &&
                                        product.sizes.length > 0)) && (

                                    <div className="storefront-product-attributes">
                                        <h3>Product Details</h3>

                                        {product.material && (
                                            <div>
                                                <strong>Material:</strong>
                                                <span>{product.material}</span>
                                            </div>
                                        )}

                                        {product.color && (
                                            <div>
                                                <strong>Color:</strong>
                                                <span>{product.color}</span>
                                            </div>
                                        )}

                                        {product.style && (
                                            <div>
                                                <strong>Style:</strong>
                                                <span>{product.style}</span>
                                            </div>
                                        )}

                                        {product.gender && (
                                            <div>
                                                <strong>Gender:</strong>
                                                <span>{product.gender}</span>
                                            </div>
                                        )}

                                        {Array.isArray(product.sizes) &&
                                            product.sizes.length > 0 && (
                                            <div>
                                                <strong>Available Sizes:</strong>
                                                <span>
                                                    {product.sizes.join(", ")}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Custom Specifications */}
                                {Object.keys(product.specifications || {}).length > 0 && (
                                    <div className="storefront-product-specifications">
                                        <dl>
                                            {Object.entries(
                                                product.specifications
                                            ).map(([label, value]) => (
                                                <div key={label}>
                                                    <dt>{label}</dt>
                                                    <dd>{String(value)}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </div>
                                )}


                            </div>
                        </section>

                        {/* Product Reviews Section */}
                        <section
                            className="storefront-reviews-section"
                            id="product-reviews"
                        >
                            <div className="storefront-reviews-heading">
                                <div>
                                    <span>Customer feedback</span>
                                    <h2>Ratings & Reviews</h2>
                                    <p>
                                        Genuine experiences shared by our customers.
                                    </p>
                                </div>

                                {ratingSummary && (
                                    <div className="storefront-reviews-overview">
                                        <strong>
                                            {ratingSummary.average_rating !== null
                                                ? Number(
                                                    ratingSummary.average_rating
                                                ).toFixed(1)
                                                : "—"}
                                        </strong>

                                        {renderStars(
                                            ratingSummary.average_rating,
                                            18
                                        )}

                                        <span>
                                            {ratingSummary.total_reviews} customer
                                            {ratingSummary.total_reviews === 1
                                                ? ""
                                                : "s"} reviewed
                                        </span>
                                    </div>
                                )}
                            </div>

                            {/* Review Form / Own Review */}
                            {isCustomer && !isReviewsLoading && (
                                <div className="storefront-review-form-card">
                                    {myReview ? (
                                        <div className="storefront-own-review">
                                            <div className="storefront-own-review-heading">
                                                <div>
                                                    <span>Your contribution</span>
                                                    <h3>Your Review</h3>
                                                </div>

                                                <button
                                                    type="button"
                                                    className="storefront-review-delete-button"
                                                    onClick={handleReviewDelete}
                                                    disabled={isDeletingReview}
                                                >
                                                    <Trash2 size={15} />
                                                    {isDeletingReview
                                                        ? "Deleting..."
                                                        : "Delete review"}
                                                </button>
                                            </div>

                                            <div className="storefront-own-review-rating">
                                                {renderStars(myReview.rating)}
                                                <strong>
                                                    {Number(myReview.rating).toFixed(1)} / 5
                                                </strong>
                                            </div>

                                            {myReview.review ? (
                                                <p>{myReview.review}</p>
                                            ) : (
                                                <p className="storefront-review-no-text">
                                                    You submitted a rating without written feedback.
                                                </p>
                                            )}

                                            <span className="storefront-review-date">
                                                {formatReviewDate(myReview.created_at)}
                                            </span>
                                        </div>
                                    ) : reviewPermission?.can_review ? (
                                        <form
                                            className="storefront-review-form"
                                            onSubmit={handleReviewSubmit}
                                        >
                                            <span className="storefront-review-eyebrow">
                                                Share your experience
                                            </span>

                                            <h3>Rate this product</h3>

                                            <p>
                                                Your feedback helps other customers
                                                make better choices.
                                            </p>

                                            <label className="storefront-review-field-label">
                                                Your star rating
                                            </label>

                                            <div className="storefront-rating-options">
                                                {Array.from(
                                                    { length: 9 },
                                                    (_, index) => (index + 2) / 2
                                                ).map((rating) => (
                                                    <button
                                                        type="button"
                                                        key={rating}
                                                        className={
                                                            selectedRating === rating
                                                                ? "is-selected"
                                                                : ""
                                                        }
                                                        onClick={() =>
                                                            setSelectedRating(rating)
                                                        }
                                                        aria-pressed={
                                                            selectedRating === rating
                                                        }
                                                        aria-label={`${rating} stars`}
                                                    >
                                                        {rating} <Star
                                                            size={13}
                                                            fill="currentColor"
                                                        />
                                                    </button>
                                                ))}
                                            </div>

                                            <span className="storefront-selected-rating">
                                                {selectedRating
                                                    ? `${selectedRating} out of 5 stars selected`
                                                    : "Select your rating"}
                                            </span>

                                            <label
                                                htmlFor="product-review-text"
                                                className="storefront-review-field-label"
                                            >
                                                Written review
                                                <span>Optional</span>
                                            </label>

                                            <textarea
                                                id="product-review-text"
                                                rows="4"
                                                maxLength="2000"
                                                value={reviewText}
                                                onChange={(event) =>
                                                    setReviewText(event.target.value)
                                                }
                                                placeholder="Tell us about the product quality, design, or your experience..."
                                            />

                                            <div className="storefront-review-form-footer">
                                                <span>
                                                    {reviewText.length}/2000 characters
                                                </span>

                                                <button
                                                    type="submit"
                                                    disabled={
                                                        isSubmittingReview ||
                                                        !selectedRating
                                                    }
                                                >
                                                    {isSubmittingReview
                                                        ? "Submitting..."
                                                        : "Submit review"}
                                                </button>
                                            </div>
                                        </form>
                                    ) : (
                                        <div className="storefront-review-permission">
                                            <h3>Review this product</h3>
                                            <p>
                                                {reviewPermission?.message ||
                                                    "Purchase and receive this product before reviewing."}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {!isCustomer && status === "authenticated" && (
                                <div className="storefront-review-permission">
                                    <p>
                                        Product reviews can be submitted by customers only.
                                    </p>
                                </div>
                            )}

                            {!isCustomer && status !== "authenticated" &&
                                status !== "loading" && (
                                <div className="storefront-review-permission">
                                    <p>
                                        Login as a customer to submit a product review.
                                    </p>

                                    <Link to="/customer/login">
                                        Login to review
                                        <ArrowRight size={14} />
                                    </Link>
                                </div>
                            )}

                            {/* Review feedback */}
                            {(reviewError || reviewMessage) && (
                                <p
                                    className={`storefront-review-feedback ${
                                        reviewError ? "is-error" : ""
                                    }`}
                                    role={reviewError ? "alert" : "status"}
                                >
                                    {reviewError || reviewMessage}
                                </p>
                            )}

                            {/* All Customer Reviews */}
                            <div className="storefront-review-list-section">
                                <div className="storefront-review-list-heading">
                                    <h3>Customer Reviews</h3>
                                    <span>
                                        {ratingSummary?.total_reviews || 0} reviews
                                    </span>
                                </div>

                                {isReviewsLoading ? (
                                    <p className="storefront-review-state">
                                        Loading customer reviews...
                                    </p>
                                ) : reviewError && reviews.length === 0 ? (
                                    <p className="storefront-review-state">
                                        Unable to load reviews. Please refresh the page.
                                    </p>
                                ) : reviews.length === 0 ? (
                                    <div className="storefront-review-empty">
                                        <Star size={25} />
                                        <h3>No reviews yet</h3>
                                        <p>
                                            Be the first customer to share your experience.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="storefront-review-list">
                                        {reviews.map((review) => (
                                            <article
                                                className="storefront-review-item"
                                                key={review.id}
                                            >
                                                <div className="storefront-review-item-top">
                                                    <div>
                                                        <h4>
                                                            {review.customer_name}
                                                        </h4>

                                                        <span className="storefront-review-date">
                                                            {formatReviewDate(
                                                                review.created_at
                                                            )}
                                                        </span>
                                                    </div>

                                                    <div className="storefront-review-item-rating">
                                                        {renderStars(review.rating, 15)}
                                                        <strong>
                                                            {Number(
                                                                review.rating
                                                            ).toFixed(1)}
                                                        </strong>
                                                    </div>
                                                </div>

                                                {review.review ? (
                                                    <p>{review.review}</p>
                                                ) : (
                                                    <span className="storefront-review-no-text">
                                                        Rating only — no written review.
                                                    </span>
                                                )}
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </section>
                    </>
                )}
            </main>
        </div>
    );
}

export default ProductDetails;
