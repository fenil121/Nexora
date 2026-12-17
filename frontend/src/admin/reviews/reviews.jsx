
import { useCallback, useEffect, useState } from "react";
import { Navigate, Link } from "react-router-dom";
import {
    AlertCircle,
    ArrowLeft,
    MessageSquare,
    Package,
    RefreshCw,
    Star,
    Users,
} from "lucide-react";

import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
import "./reviews.css";

function formatDate(dateValue) {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

function RatingStars({ rating, showValue = false }) {
    const numericRating = Number(rating) || 0;

    return (
        <div className="admin-reviews-rating">
            <div className="admin-reviews-stars" aria-label={`${numericRating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                        key={star}
                        size={15}
                        fill={star <= Math.round(numericRating) ? "currentColor" : "none"}
                    />
                ))}
            </div>

            {showValue && (
                <span className="admin-reviews-rating-value">
                    {numericRating.toFixed(1)}
                </span>
            )}
        </div>
    );
}

export default function AdminReviews() {
    const {
        user,
        status,
        isLoading,
        adminApiRequest,
    } = useAuth();

    const [products, setProducts] = useState([]);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [productReviews, setProductReviews] = useState([]);

    const [loadingProducts, setLoadingProducts] = useState(true);
    const [loadingReviews, setLoadingReviews] = useState(false);

    const [productsError, setProductsError] = useState("");
    const [reviewsError, setReviewsError] = useState("");

    const loadProducts = useCallback(async () => {
        setLoadingProducts(true);
        setProductsError("");

        try {
            const response = await adminApiRequest("/admin/reviews/products");

            // API response can be an array or an object containing products.
            const productList = Array.isArray(response)
                ? response
                : response.products || [];

            setProducts(productList);
        } catch (error) {
            setProductsError(
                error.message || "Unable to load product reviews."
            );
        } finally {
            setLoadingProducts(false);
        }
    }, [adminApiRequest]);

    const loadProductReviews = useCallback(async (product) => {
        setSelectedProduct(product);
        setProductReviews([]);
        setReviewsError("");
        setLoadingReviews(true);

        try {
            const response = await adminApiRequest(
                `/admin/reviews/products/${product.product_id}`
            );

            // Supports both direct review arrays and object responses.
            const reviewList = Array.isArray(response)
                ? response
                : response.reviews || [];

            setProductReviews(reviewList);

            // Update selected product details if the API returns product data.
            setSelectedProduct((current) => ({
                ...current,
                ...(response.product || {}),
                ...(response.product_id ? {
                    product_id: response.product_id,
                } : {}),
                ...(response.product_name ? {
                    product_name: response.product_name,
                } : {}),
                ...(response.image_url ? {
                    image_url: response.image_url,
                } : {}),
            }));
        } catch (error) {
            setReviewsError(
                error.message || "Unable to load customer reviews."
            );
        } finally {
            setLoadingReviews(false);
        }
    }, [adminApiRequest]);

    useEffect(() => {
        if (status === "authenticated" && user?.role === "admin") {
            loadProducts();
        }
    }, [status, user, loadProducts]);

    if (isLoading || status === "checking") {
        return (
            <div className="admin-reviews-auth-loading">
                <div className="admin-reviews-spinner" />
                <p>Verifying admin access...</p>
            </div>
        );
    }

    if (status !== "authenticated" || !user) {
        return <Navigate to="/admin/login" replace />;
    }

    if (user.role !== "admin") {
        return <Navigate to="/" replace />;
    }

    const totalReviews = products.reduce(
        (total, product) => total + (Number(product.total_reviews) || 0),
        0
    );

    const reviewedProducts = products.filter(
        (product) => Number(product.total_reviews) > 0
    ).length;

    const averageRating = totalReviews > 0
        ? products.reduce(
            (total, product) =>
                total +
                (Number(product.average_rating) || 0) *
                (Number(product.total_reviews) || 0),
            0
        ) / totalReviews
        : 0;

    return (
        <div className="admin-reviews-page">
            <AdminNavbar />

            <main className="admin-reviews-container">
                <div className="admin-reviews-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span>/</span>
                    <span>Reviews</span>
                </div>

                <section className="admin-reviews-header">
                    <div>
                        <span className="admin-reviews-eyebrow">
                            CUSTOMER FEEDBACK
                        </span>

                        <h1>Reviews & Ratings</h1>

                        <p>
                            Explore customer feedback and product ratings
                            across your store.
                        </p>
                    </div>

                    <button
                        className="admin-reviews-refresh"
                        type="button"
                        onClick={loadProducts}
                        disabled={loadingProducts}
                    >
                        <RefreshCw
                            size={16}
                            className={loadingProducts ? "is-spinning" : ""}
                        />
                        Refresh
                    </button>
                </section>

                {productsError && (
                    <div className="admin-reviews-error">
                        <AlertCircle size={18} />
                        <span>{productsError}</span>
                        <button type="button" onClick={loadProducts}>
                            Try again
                        </button>
                    </div>
                )}

                <section className="admin-reviews-stats">
                    <div className="admin-reviews-stat-card">
                        <div className="admin-reviews-stat-icon">
                            <Package size={19} />
                        </div>
                        <div>
                            <span>Total Products</span>
                            <strong>{products.length}</strong>
                        </div>
                    </div>

                    <div className="admin-reviews-stat-card">
                        <div className="admin-reviews-stat-icon">
                            <MessageSquare size={19} />
                        </div>
                        <div>
                            <span>Total Reviews</span>
                            <strong>{totalReviews}</strong>
                        </div>
                    </div>

                    <div className="admin-reviews-stat-card">
                        <div className="admin-reviews-stat-icon">
                            <Users size={19} />
                        </div>
                        <div>
                            <span>Reviewed Products</span>
                            <strong>{reviewedProducts}</strong>
                        </div>
                    </div>

                    <div className="admin-reviews-stat-card">
                        <div className="admin-reviews-stat-icon rating">
                            <Star size={19} />
                        </div>
                        <div>
                            <span>Overall Rating</span>
                            <strong>{averageRating.toFixed(1)} / 5</strong>
                        </div>
                    </div>
                </section>

                <section className="admin-reviews-content">
                    <div className="admin-reviews-products-panel">
                        <div className="admin-reviews-panel-header">
                            <div>
                                <h2>Product Ratings</h2>
                                <p>Select a product to view its reviews.</p>
                            </div>

                            <span className="admin-reviews-count">
                                {products.length} Products
                            </span>
                        </div>

                        {loadingProducts ? (
                            <div className="admin-reviews-loading">
                                <div className="admin-reviews-spinner" />
                                <p>Loading products...</p>
                            </div>
                        ) : products.length === 0 && !productsError ? (
                            <div className="admin-reviews-empty">
                                <Package size={30} />
                                <h3>No products found</h3>
                                <p>Products will appear here when available.</p>
                            </div>
                        ) : (
                            <div className="admin-reviews-product-list">
                                {products.map((product) => {
                                    const isSelected =
                                        selectedProduct?.product_id === product.product_id;

                                    return (
                                        <button
                                            type="button"
                                            key={product.product_id}
                                            className={`admin-reviews-product ${
                                                isSelected ? "selected" : ""
                                            }`}
                                            onClick={() => loadProductReviews(product)}
                                        >
                                            <div className="admin-reviews-product-image">
                                                {product.image_url ? (
                                                    <img
                                                        src={product.image_url}
                                                        alt={product.product_name}
                                                    />
                                                ) : (
                                                    <Package size={23} />
                                                )}
                                            </div>

                                            <div className="admin-reviews-product-info">
                                                <strong>{product.product_name}</strong>

                                                <RatingStars
                                                    rating={product.average_rating}
                                                    showValue
                                                />

                                                <span>
                                                    {Number(product.total_reviews) || 0} reviews
                                                </span>
                                            </div>

                                            <div className="admin-reviews-product-arrow">
                                                <ArrowLeft size={16} />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    <div className="admin-reviews-details-panel">
                        {!selectedProduct ? (
                            <div className="admin-reviews-select-empty">
                                <div className="admin-reviews-select-icon">
                                    <MessageSquare size={28} />
                                </div>

                                <h2>Customer Reviews</h2>

                                <p>
                                    Select a product from the list to see
                                    customer ratings and feedback.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="admin-reviews-panel-header detail">
                                    <div>
                                        <span className="admin-reviews-eyebrow">
                                            SELECTED PRODUCT
                                        </span>

                                        <h2>{selectedProduct.product_name}</h2>

                                        <p>
                                            {Number(selectedProduct.total_reviews) || 0} customer
                                            reviews
                                        </p>
                                    </div>

                                    <div className="admin-reviews-detail-rating">
                                        <Star size={18} fill="currentColor" />
                                        <strong>
                                            {Number(selectedProduct.average_rating || 0).toFixed(1)}
                                        </strong>
                                    </div>
                                </div>

                                {reviewsError && (
                                    <div className="admin-reviews-error">
                                        <AlertCircle size={18} />
                                        <span>{reviewsError}</span>
                                        <button
                                            type="button"
                                            onClick={() => loadProductReviews(selectedProduct)}
                                        >
                                            Try again
                                        </button>
                                    </div>
                                )}

                                {loadingReviews ? (
                                    <div className="admin-reviews-loading">
                                        <div className="admin-reviews-spinner" />
                                        <p>Loading customer reviews...</p>
                                    </div>
                                ) : productReviews.length === 0 && !reviewsError ? (
                                    <div className="admin-reviews-empty">
                                        <MessageSquare size={30} />
                                        <h3>No reviews yet</h3>
                                        <p>This product has not received any reviews.</p>
                                    </div>
                                ) : (
                                    <div className="admin-reviews-customer-list">
                                        {productReviews.map((review) => (
                                            <article
                                                className="admin-reviews-customer-card"
                                                key={review.review_id}
                                            >
                                                <div className="admin-reviews-customer-top">
                                                    <div className="admin-reviews-customer-avatar">
                                                        {(review.customer_name || "C")
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>

                                                    <div className="admin-reviews-customer-info">
                                                        <strong>{review.customer_name}</strong>
                                                        <span>
                                                            {formatDate(review.created_at)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <RatingStars rating={review.rating} />

                                                <p className="admin-reviews-customer-text">
                                                    {review.review || "No written feedback provided."}
                                                </p>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </section>
            </main>
        </div>
    );
}
