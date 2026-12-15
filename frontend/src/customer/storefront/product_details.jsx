
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
    ArrowRight,
    RefreshCw,
    ShoppingCart,
    Zap,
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


    // Selected product
    const product = products.find(
        (item) => item.id === Number(productId)
    );

    const category = categories.find(
        (item) => item.id === product?.category_id
    );


    // Quantity validation
    const parsedQuantity = Number(quantity);

    const validQuantity =
        Number.isInteger(parsedQuantity) &&
        parsedQuantity > 0 &&
        parsedQuantity <= (product?.stock || 0);


    // Add product to cart
    async function addToCart() {
        if (status !== "authenticated" || user?.role !== "customer") {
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
        if (status !== "authenticated" || user?.role !== "customer") {
            navigate("/customer/login");
            return;
        }

        navigate(
            `/checkout?buyNow=${product.id}&quantity=${parsedQuantity}`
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

                    /* Product Details */
                    <section className="storefront-product-detail">


                        {/* Product Image */}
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

                        </div>


                        {/* Product Information */}
                        <div className="storefront-product-detail-info">

                            {/* Category */}
                            <span className="storefront-product-category">
                                {category
                                    ? getCategoryLabel(category, categories)
                                    : "Nexora"}
                            </span>


                            {/* Name */}
                            <h1>{product.name}</h1>


                            {/* Brand */}
                            {product.brand && (
                                <p className="storefront-product-brand">
                                    {product.brand}
                                </p>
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

                                                <dd>
                                                    {String(value)}
                                                </dd>

                                            </div>

                                        ))}

                                    </dl>

                                </div>

                            )}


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

                                    <AppIcon
                                        icon={Zap}
                                        size={17}
                                    />

                                    Buy now

                                </button>

                            </div>

                        </div>

                    </section>

                )}

            </main>

        </div>
    );
}

export default ProductDetails;
