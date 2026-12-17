import { useEffect, useRef, useState } from "react";
import {
    Link,
    Navigate,
    useLocation,
    useNavigate,
    useSearchParams,
} from "react-router-dom";
import {
    ArrowDownWideNarrow,
    ChevronLeft,
    ChevronRight,
    Heart,
    ListFilter,
    RefreshCw,
    Search,
    SlidersHorizontal,
} from "lucide-react";

import Navbar from "../../components/Navbar/Navbar";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";

import {
    formatPrice,
    getCategoryLabel,
} from "./catalog_utils";

import { useCatalogData } from "./use_catalog_data";
import "./catalog.css";

function StoreProducts() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [sortBy, setSortBy] = useState("featured");
    const [page, setPage] = useState(1);

    const navigate = useNavigate();
    const location = useLocation();

    const { user, status, customerApiRequest } = useAuth();

    const [wishlistItems, setWishlistItems] = useState([]);
    const [wishlistLoading, setWishlistLoading] = useState({});
    const [wishlistToast, setWishlistToast] = useState(null);

    // Product rating summaries
    const [ratingSummaries, setRatingSummaries] = useState({});

    const toastTimer = useRef(null);

    const categoryId = Number(searchParams.get("category")) || null;

    useEffect(() => {
        setSearch(searchParams.get("search") ?? "");
        setPage(1);
    }, [searchParams]);

    const {
        categories,
        error,
        isLoading,
        products,
        totalPages,
        totalProducts,
        retry,
    } = useCatalogData(minPrice, maxPrice, sortBy, page, search, categoryId);

    const selectedCategory = categories.find(
        (category) => category.id === categoryId
    );

    // Load logged-in customer's wishlist.
    useEffect(() => {
        let isMounted = true;

        async function loadWishlist() {
            if (status !== "authenticated" || user?.role !== "customer") {
                setWishlistItems([]);
                return;
            }

            try {
                const result = await customerApiRequest("/wishlist/");

                if (isMounted) {
                    setWishlistItems(Array.isArray(result) ? result : []);
                }
            } catch (error) {
                console.error("Unable to load wishlist:", error);
            }
        }

        loadWishlist();

        return () => {
            isMounted = false;
        };
    }, [status, user, customerApiRequest]);

    // Load rating summary for each visible product.
    useEffect(() => {
        let isMounted = true;

        if (!products.length) {
            setRatingSummaries({});
            return () => {
                isMounted = false;
            };
        }

        const visibleProductIds = products.map((product) => product.id);

        setRatingSummaries((previous) => {
            const next = {};

            visibleProductIds.forEach((productId) => {
                next[productId] = previous[productId] || {
                    status: "loading",
                };
            });

            return next;
        });

        async function loadRatingSummaries() {
            const results = await Promise.all(
                products.map(async (product) => {
                    try {
                        const summary = await customerApiRequest(
                            `/reviews/summary/${product.id}`
                        );

                        return {
                            productId: product.id,
                            data: {
                                status: "loaded",
                                average_rating: summary?.average_rating ?? null,
                                total_reviews: Number(summary?.total_reviews) || 0,
                            },
                        };
                    } catch (error) {
                        console.error(
                            `Unable to load rating for product ${product.id}:`,
                            error
                        );

                        return {
                            productId: product.id,
                            data: {
                                status: "error",
                            },
                        };
                    }
                })
            );

            if (!isMounted) return;

            setRatingSummaries(() => {
                const next = {};

                results.forEach(({ productId, data }) => {
                    next[productId] = data;
                });

                return next;
            });
        }

        loadRatingSummaries();

        return () => {
            isMounted = false;
        };
    }, [products, customerApiRequest]);

    // Show wishlist success message.
    function showWishlistToast(productId, message) {
        if (toastTimer.current) {
            clearTimeout(toastTimer.current);
        }

        setWishlistToast({
            productId,
            message,
        });

        toastTimer.current = setTimeout(() => {
            setWishlistToast(null);
            toastTimer.current = null;
        }, 500);
    }

    useEffect(() => {
        return () => {
            if (toastTimer.current) {
                clearTimeout(toastTimer.current);
            }
        };
    }, []);

    async function handleWishlistToggle(product) {
        if (status !== "authenticated" || user?.role !== "customer") {
            navigate("/customer/login", {
                state: { from: location },
            });
            return;
        }

        if (wishlistLoading[product.id]) {
            return;
        }

        setWishlistLoading((previous) => ({
            ...previous,
            [product.id]: true,
        }));

        try {
            const existingItem = wishlistItems.find(
                (item) => item.product_id === product.id
            );

            if (existingItem) {
                await customerApiRequest(
                    `/wishlist/${existingItem.id}`,
                    {
                        method: "DELETE",
                    }
                );

                setWishlistItems((previous) =>
                    previous.filter((item) => item.id !== existingItem.id)
                );

                showWishlistToast(product.id, "Removed from Wishlist");
            } else {
                const addedItem = await customerApiRequest("/wishlist/", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        product_id: product.id,
                    }),
                });

                setWishlistItems((previous) => [
                    ...previous,
                    addedItem,
                ]);

                showWishlistToast(product.id, "Added to Wishlist");
            }
        } catch (error) {
            console.error("Wishlist operation failed:", error);
            showWishlistToast(product.id, "Wishlist update failed");
        } finally {
            setWishlistLoading((previous) => ({
                ...previous,
                [product.id]: false,
            }));
        }
    }

    function handleCategoryChange(event) {
        const value = event.target.value;
        setPage(1);
        setSearchParams(value ? { category: value } : {});
    }

    if (
        selectedCategory &&
        categories.some(
            (category) => category.parent_id === selectedCategory.id
        )
    ) {
        return (
            <Navigate
                to={`/categories/${selectedCategory.id}`}
                replace
            />
        );
    }

    return (
        <div className="storefront-catalog-page storefront-products-page">
            <Navbar categories={categories} />

            <main className="storefront-catalog-content">
                <div className="storefront-catalog-breadcrumb">
                    <Link to="/">Home</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Products</strong>
                </div>

                <header className="storefront-catalog-heading">
                    <span className="section-eyebrow">
                        THE NEXORA COLLECTION
                    </span>

                    <h1>
                        {selectedCategory
                            ? getCategoryLabel(selectedCategory, categories)
                            : "All products"}
                        <span>.</span>
                    </h1>

                    <p>
                        {selectedCategory
                            ? `Discover products in ${getCategoryLabel(selectedCategory, categories)}.`
                            : "Explore every active product available in our store."}
                    </p>
                </header>

                <div className="storefront-catalog-toolbar">
                    <label className="storefront-catalog-filter">
                        <span className="icon-field-label">
                            <AppIcon icon={ListFilter} size={14} />
                            Category
                        </span>

                        <select
                            value={
                                selectedCategory
                                    ? String(selectedCategory.id)
                                    : ""
                            }
                            onChange={handleCategoryChange}
                        >
                            <option value="">All categories</option>

                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {getCategoryLabel(category, categories)}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="storefront-catalog-search">
                        <span className="icon-field-label">
                            <AppIcon icon={Search} size={14} />
                            Search products
                        </span>

                        <input
                            type="search"
                            value={search}
                            onChange={(event) => {
                                setPage(1);
                                setSearch(event.target.value);
                            }}
                            placeholder="Product name, brand or SKU"
                        />
                    </label>

                    <fieldset className="storefront-price-range">
                        <legend className="icon-field-label">
                            <AppIcon icon={SlidersHorizontal} size={14} />
                            Price range
                        </legend>

                        <input
                            type="number"
                            min="0"
                            value={minPrice}
                            onChange={(event) => {
                                setPage(1);
                                setMinPrice(event.target.value);
                            }}
                            placeholder="Min"
                            aria-label="Minimum price"
                        />

                        <input
                            type="number"
                            min="0"
                            value={maxPrice}
                            onChange={(event) => {
                                setPage(1);
                                setMaxPrice(event.target.value);
                            }}
                            placeholder="Max"
                            aria-label="Maximum price"
                        />
                    </fieldset>

                    <label className="storefront-catalog-filter storefront-sort-filter">
                        <span className="icon-field-label">
                            <AppIcon icon={ArrowDownWideNarrow} size={14} />
                            Sort by
                        </span>

                        <select
                            value={sortBy}
                            onChange={(event) => {
                                setPage(1);
                                setSortBy(event.target.value);
                            }}
                        >
                            <option value="featured">Featured</option>
                            <option value="price-low-high">
                                Price: low to high
                            </option>
                            <option value="price-high-low">
                                Price: high to low
                            </option>
                            <option value="name">Name</option>
                        </select>
                    </label>
                </div>

                {error && (
                    <div className="storefront-catalog-error" role="alert">
                        <p>{error}</p>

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

                {isLoading ? (
                    <p className="storefront-catalog-state" role="status">
                        Loading products...
                    </p>
                ) : products.length ? (
                    <>
                        <p className="storefront-catalog-count">
                            {totalProducts} product
                            {totalProducts === 1 ? "" : "s"}
                        </p>

                        <div className="storefront-product-grid">
                            {products.map((product) => {
                                const category = categories.find(
                                    (item) => item.id === product.category_id
                                );

                                const isWishlisted = wishlistItems.some(
                                    (item) => item.product_id === product.id
                                );

                                const ratingSummary =
                                    ratingSummaries[product.id];

                                const hasRating =
                                    ratingSummary?.status === "loaded" &&
                                    ratingSummary.total_reviews > 0 &&
                                    ratingSummary.average_rating !== null;

                                return (
                                    <article
                                        className="storefront-product-card"
                                        key={product.id}
                                    >
                                        <div className="storefront-product-image">
                                            {product.image_url ? (
                                                <Link
                                                    to={`/products/${product.id}`}
                                                    aria-label={`View ${product.name}`}
                                                >
                                                    <img
                                                        src={product.image_url}
                                                        alt={product.name}
                                                        loading="lazy"
                                                    />
                                                </Link>
                                            ) : (
                                                <Link
                                                    to={`/products/${product.id}`}
                                                    className="storefront-product-placeholder"
                                                    aria-label={`View ${product.name}`}
                                                >
                                                    NEXORA
                                                </Link>
                                            )}

                                            <button
                                                type="button"
                                                className={`storefront-wishlist-button ${
                                                    isWishlisted ? "is-wishlisted" : ""
                                                }`}
                                                onClick={() => handleWishlistToggle(product)}
                                                disabled={Boolean(wishlistLoading[product.id])}
                                                aria-label={
                                                    isWishlisted
                                                        ? "Remove from wishlist"
                                                        : "Add to wishlist"
                                                }
                                                title={
                                                    isWishlisted
                                                        ? "Remove from Wishlist"
                                                        : "Add to Wishlist"
                                                }
                                            >
                                                <Heart
                                                    size={16}
                                                    fill={isWishlisted ? "currentColor" : "none"}
                                                    strokeWidth={2}
                                                />
                                            </button>

                                            {wishlistToast?.productId === product.id && (
                                                <span
                                                    key={`${product.id}-${wishlistToast.message}`}
                                                    className={`storefront-wishlist-toast ${
                                                        wishlistToast.message.includes("failed")
                                                            ? "wishlist-toast-error"
                                                            : ""
                                                    }`}
                                                    role="status"
                                                >
                                                    {wishlistToast.message}
                                                </span>
                                            )}

                                            {product.is_featured && (
                                                <span className="storefront-product-badge">
                                                    🎉 Featured
                                                </span>
                                            )}
                                        </div>

                                        <span className="storefront-product-category">
                                            {category
                                                ? getCategoryLabel(category, categories)
                                                : "Nexora"}
                                        </span>

                                        <div className="storefront-product-details">
                                            <h2>
                                                <Link
                                                    to={`/products/${product.id}`}
                                                    className="storefront-product-title"
                                                >
                                                    {product.name}
                                                </Link>
                                            </h2>

                                            <div className="storefront-product-price">
                                                <strong>
                                                    {formatPrice(product.selling_price)}
                                                </strong>

                                                {hasRating && (
                                                    <span
                                                        className="storefront-product-rating"
                                                        aria-label={`${Number(ratingSummary.average_rating).toFixed(1)} out of 5 stars, ${ratingSummary.total_reviews} reviews`}
                                                    >
                                                        <span className="storefront-rating-star">★</span>
                                                        {Number(ratingSummary.average_rating).toFixed(1)}
                                                        {" "}({ratingSummary.total_reviews})
                                                    </span>
                                                )}
                                            </div>

                                            <div className="storefront-product-offer">
                                                {Number(product.price) >
                                                    Number(product.selling_price) && (
                                                    <>
                                                        <del>{formatPrice(product.price)}</del>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>

                        {totalPages > 1 && (
                            <nav
                                className="storefront-pagination"
                                aria-label="Product pages"
                            >
                                <button
                                    type="button"
                                    className="icon-text"
                                    disabled={page <= 1 || isLoading}
                                    onClick={() =>
                                        setPage((current) =>
                                            Math.max(1, current - 1)
                                        )
                                    }
                                >
                                    <AppIcon icon={ChevronLeft} size={15} />
                                    Previous
                                </button>

                                <span>
                                    Page {page} of {totalPages}
                                </span>

                                <button
                                    type="button"
                                    className="icon-text"
                                    disabled={page >= totalPages || isLoading}
                                    onClick={() =>
                                        setPage((current) => current + 1)
                                    }
                                >
                                    Next
                                    <AppIcon icon={ChevronRight} size={15} />
                                </button>
                            </nav>
                        )}
                    </>
                ) : (
                    <div className="storefront-catalog-state">
                        <h2>
                            {totalProducts
                                ? "No products on this page"
                                : "No products match your filters"}
                        </h2>

                        <p>
                            {totalProducts
                                ? "Choose another page to continue browsing."
                                : "Try changing the search, category or price range."}
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
}

export default StoreProducts;