import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth_context";
import "./add_product.css";

const initialProduct = {
    name: "",
    sku: "",
    description: "",
    brand: "",
    price: "",
    selling_price: "",
    stock: "0",
    category_id: "",
    image_url: "",
    is_active: true,
    is_featured: false,
};

function AddProduct() {
    const navigate = useNavigate();
    const {
        adminApiRequest,
        isLoading,
        status,
        user,
    } = useAuth();
    const [product, setProduct] = useState(initialProduct);
    const [categories, setCategories] = useState([]);
    const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
    const [categoriesError, setCategoriesError] = useState("");
    const [formError, setFormError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (isLoading) {
            return;
        }

        if (status === "unauthenticated") {
            navigate("/admin/login", { replace: true });
        } else if (status === "authenticated" && user?.role !== "admin") {
            navigate("/", { replace: true });
        }
    }, [isLoading, navigate, status, user]);

    useEffect(() => {
        if (status !== "authenticated" || user?.role !== "admin") {
            return undefined;
        }

        let isCurrentRequest = true;
        adminApiRequest("/products/categories")
            .then((result) => {
                if (isCurrentRequest) {
                    setCategories(result);
                }
            })
            .catch((error) => {
                if (isCurrentRequest) {
                    setCategoriesError(
                        error instanceof Error ? error.message : "Unable to load categories.",
                    );
                }
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setIsCategoriesLoading(false);
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [adminApiRequest, reloadKey, status, user?.role]);

    function handleChange(event) {
        const { checked, name, type, value } = event.target;
        setProduct((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));
        setFormError("");
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setFormError("");
        setIsSubmitting(true);

        const payload = {
            ...product,
            description: product.description.trim() || null,
            brand: product.brand.trim() || null,
            image_url: product.image_url.trim() || null,
            price: Number(product.price),
            selling_price: Number(product.selling_price),
            stock: Number(product.stock),
            category_id: Number(product.category_id),
            specifications: {},
        };

        try {
            const createdProduct = await adminApiRequest("/products/add_product", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });
            navigate("/admin/products", {
                replace: true,
                state: { success: `${createdProduct.name} was added successfully.` },
            });
        } catch (error) {
            setFormError(
                error instanceof Error ? error.message : "Unable to add this product.",
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    if (isLoading || (status === "authenticated" && user?.role !== "admin")) {
        return (
            <main className="admin-product-form-state" role="status">
                Checking administrator access...
            </main>
        );
    }

    if (status !== "authenticated") {
        return (
            <main className="admin-product-form-state">
                <h1>Admin sign in required</h1>
                <Link to="/admin/login">Sign in</Link>
            </main>
        );
    }

    return (
        <main className="admin-add-product-page">
            <header className="admin-add-product-topbar">
                <Link to="/admin/dashboard" className="admin-add-product-brand">
                    NEXORA<span>.</span>
                    <small>ADMIN</small>
                </Link>
                <nav aria-label="Admin navigation">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <Link to="/admin/products" className="active">Products</Link>
                    <Link to="/admin/categories/add">Categories</Link>
                </nav>
                <span className="admin-add-product-user">{user.name || "Administrator"}</span>
            </header>

            <div className="admin-add-product-content">
                <div className="admin-add-product-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <Link to="/admin/products">Products</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Add product</strong>
                </div>

                <section className="admin-add-product-heading">
                    <span className="admin-add-product-eyebrow">CATALOG</span>
                    <h1>Add product</h1>
                    <p>Enter the product details to add it to your catalog.</p>
                </section>

                {categoriesError && (
                    <div className="admin-add-product-error" role="alert">
                        <span>{categoriesError}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setCategoriesError("");
                                setIsCategoriesLoading(true);
                                setReloadKey((key) => key + 1);
                            }}
                        >
                            Retry categories
                        </button>
                    </div>
                )}

                {!isCategoriesLoading && !categoriesError && categories.length === 0 && (
                    <div className="admin-add-product-error" role="alert">
                        No categories are available. Create a category before adding a product.
                    </div>
                )}

                <form className="admin-add-product-form" onSubmit={handleSubmit}>
                    <section className="admin-product-form-section">
                        <header>
                            <h2>Basic information</h2>
                            <p>Product name, description and category.</p>
                        </header>

                        <div className="admin-product-form-grid">
                            <label className="admin-product-field full-width">
                                <span>Product name <b>*</b></span>
                                <input
                                    name="name"
                                    value={product.name}
                                    onChange={handleChange}
                                    minLength="2"
                                    maxLength="150"
                                    required
                                    placeholder="e.g. Classic Everyday Watch"
                                />
                            </label>

                            <label className="admin-product-field">
                                <span>Category <b>*</b></span>
                                <select
                                    name="category_id"
                                    value={product.category_id}
                                    onChange={handleChange}
                                    required
                                    disabled={isCategoriesLoading || categories.length === 0}
                                >
                                    <option value="">
                                        {isCategoriesLoading ? "Loading categories..." : "Select a category"}
                                    </option>
                                    {categories.map((category) => (
                                        <option key={category.id} value={category.id}>
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="admin-product-field">
                                <span>Brand</span>
                                <input
                                    name="brand"
                                    value={product.brand}
                                    onChange={handleChange}
                                    maxLength="100"
                                    placeholder="Brand name"
                                />
                            </label>

                            <label className="admin-product-field full-width">
                                <span>Description</span>
                                <textarea
                                    name="description"
                                    value={product.description}
                                    onChange={handleChange}
                                    rows="4"
                                    placeholder="Describe the product"
                                />
                            </label>
                        </div>
                    </section>

                    <section className="admin-product-form-section">
                        <header>
                            <h2>Pricing and inventory</h2>
                            <p>Set the product price and available stock.</p>
                        </header>

                        <div className="admin-product-form-grid">
                            <label className="admin-product-field">
                                <span>SKU <b>*</b></span>
                                <input
                                    name="sku"
                                    value={product.sku}
                                    onChange={handleChange}
                                    minLength="2"
                                    maxLength="100"
                                    required
                                    placeholder="e.g. WATCH-001"
                                />
                            </label>

                            <label className="admin-product-field">
                                <span>Stock quantity <b>*</b></span>
                                <input
                                    type="number"
                                    name="stock"
                                    value={product.stock}
                                    onChange={handleChange}
                                    min="0"
                                    step="1"
                                    required
                                />
                            </label>

                            <label className="admin-product-field">
                                <span>Original price (₹) <b>*</b></span>
                                <input
                                    type="number"
                                    name="price"
                                    value={product.price}
                                    onChange={handleChange}
                                    min="0.01"
                                    step="0.01"
                                    required
                                    placeholder="0.00"
                                />
                            </label>

                            <label className="admin-product-field">
                                <span>Selling price (₹) <b>*</b></span>
                                <input
                                    type="number"
                                    name="selling_price"
                                    value={product.selling_price}
                                    onChange={handleChange}
                                    min="0.01"
                                    step="0.01"
                                    required
                                    placeholder="0.00"
                                />
                            </label>

                            <label className="admin-product-field full-width">
                                <span>Image URL</span>
                                <input
                                    type="url"
                                    name="image_url"
                                    value={product.image_url}
                                    onChange={handleChange}
                                    maxLength="500"
                                    placeholder="https://example.com/product-image.jpg"
                                />
                            </label>
                        </div>
                    </section>

                    <section className="admin-product-form-section admin-product-options">
                        <header>
                            <h2>Visibility</h2>
                            <p>Choose how this product appears in your store.</p>
                        </header>
                        <div className="admin-product-checks">
                            <label>
                                <input
                                    type="checkbox"
                                    name="is_active"
                                    checked={product.is_active}
                                    onChange={handleChange}
                                />
                                <span>
                                    <strong>Active product</strong>
                                    <small>Make this product available in the catalog.</small>
                                </span>
                            </label>
                            <label>
                                <input
                                    type="checkbox"
                                    name="is_featured"
                                    checked={product.is_featured}
                                    onChange={handleChange}
                                />
                                <span>
                                    <strong>Featured product</strong>
                                    <small>Mark this product as featured.</small>
                                </span>
                            </label>
                        </div>
                    </section>

                    {formError && (
                        <p className="admin-add-product-error" role="alert">
                            {formError}
                        </p>
                    )}

                    <div className="admin-add-product-actions">
                        <Link to="/admin/products" className="admin-product-cancel">
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            className="admin-product-submit"
                            disabled={
                                isSubmitting
                                || isCategoriesLoading
                                || Boolean(categoriesError)
                                || categories.length === 0
                            }
                        >
                            {isSubmitting ? "Adding product..." : "Add product"}
                        </button>
                    </div>
                </form>
            </div>
        </main>
    );
}

export default AddProduct;
