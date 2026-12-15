
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Plus, RefreshCw, Save, X, Trash2 } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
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
    material: "",
    color: "",
    style: "",
    gender: "",
    sizes: [],
    specifications: {},
    is_active: true,
    is_featured: false,
};

function AddProduct() {
    const navigate = useNavigate();
    const { productId } = useParams();
    const isEditing = Boolean(productId);
    const numericProductId = Number(productId);
    const isValidProductId =
        Number.isSafeInteger(numericProductId) && numericProductId > 0;

    const { adminApiRequest, isLoading, status, user } = useAuth();

    const [product, setProduct] = useState(initialProduct);
    const [categories, setCategories] = useState([]);
    const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
    const [categoriesError, setCategoriesError] = useState("");
    const [productLoadResult, setProductLoadResult] = useState(null);
    const [formError, setFormError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [reloadKey, setReloadKey] = useState(0);
    const [productReloadKey, setProductReloadKey] = useState(0);

    // Sizes are entered as comma-separated values.
    const [sizesInput, setSizesInput] = useState("");

    // Custom specifications are managed as key-value rows.
    const [specificationRows, setSpecificationRows] = useState([]);

    const productError = isEditing && !isValidProductId
        ? "Invalid product ID."
        : productLoadResult && productLoadResult.productId === productId
            ? productLoadResult.error
            : "";

    const isProductLoading = isEditing
        && isValidProductId
        && productLoadResult?.productId !== productId;

    useEffect(() => {
        if (isLoading) return;

        if (status === "unauthenticated") {
            navigate("/admin/login", { replace: true });
        } else if (status === "authenticated" && user?.role !== "admin") {
            navigate("/", { replace: true });
        }
    }, [isLoading, navigate, status, user]);

    // Load categories for the category dropdown.
    useEffect(() => {
        if (status !== "authenticated" || user?.role !== "admin") {
            return undefined;
        }

        let isCurrentRequest = true;

        adminApiRequest("/products/categories")
            .then((result) => {
                if (isCurrentRequest) setCategories(result);
            })
            .catch((error) => {
                if (isCurrentRequest) {
                    setCategoriesError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load categories.",
                    );
                }
            })
            .finally(() => {
                if (isCurrentRequest) setIsCategoriesLoading(false);
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [adminApiRequest, reloadKey, status, user?.role]);

    // Load existing product when this page is used for editing.
    useEffect(() => {
        if (!isEditing || status !== "authenticated" || user?.role !== "admin") {
            return undefined;
        }

        if (!isValidProductId) return undefined;

        let isCurrentRequest = true;

        adminApiRequest("/products/")
            .then((products) => {
                const existingProduct = products.find(
                    (item) => item.id === numericProductId,
                );

                if (!existingProduct) {
                    throw new Error("Product not found.");
                }

                if (isCurrentRequest) {
                    setProduct({
                        name: existingProduct.name ?? "",
                        description: existingProduct.description ?? "",
                        brand: existingProduct.brand ?? "",
                        sku: existingProduct.sku ?? "",
                        price: String(existingProduct.price ?? ""),
                        selling_price: String(existingProduct.selling_price ?? ""),
                        stock: String(existingProduct.stock ?? 0),
                        category_id: String(existingProduct.category_id ?? ""),
                        image_url: existingProduct.image_url ?? "",

                        material: existingProduct.material ?? "",
                        color: existingProduct.color ?? "",
                        style: existingProduct.style ?? "",
                        gender: existingProduct.gender ?? "",
                        sizes: existingProduct.sizes ?? [],

                        specifications: existingProduct.specifications ?? {},
                        is_active: Boolean(existingProduct.is_active),
                        is_featured: Boolean(existingProduct.is_featured),
                    });

                    setSizesInput(
                        Array.isArray(existingProduct.sizes)
                            ? existingProduct.sizes.join(", ")
                            : "",
                    );

                    setSpecificationRows(
                        Object.entries(existingProduct.specifications ?? {}).map(
                            ([key, value]) => ({
                                id: `${key}-${Math.random()}`,
                                key,
                                value: String(value ?? ""),
                            }),
                        ),
                    );

                    setProductLoadResult({ productId, error: "" });
                }
            })
            .catch((error) => {
                if (isCurrentRequest) {
                    setProductLoadResult({
                        productId,
                        error: error instanceof Error
                            ? error.message
                            : "Unable to load this product.",
                    });
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [
        adminApiRequest,
        isEditing,
        isValidProductId,
        numericProductId,
        productId,
        productReloadKey,
        status,
        user?.role,
    ]);

    function handleChange(event) {
        const { checked, name, type, value } = event.target;

        setProduct((current) => ({
            ...current,
            [name]: type === "checkbox" ? checked : value,
        }));

        setFormError("");
    }

    function addSpecificationRow() {
        setSpecificationRows((current) => [
            ...current,
            {
                id: `${Date.now()}-${current.length}`,
                key: "",
                value: "",
            },
        ]);
    }

    function updateSpecificationRow(id, field, value) {
        setSpecificationRows((current) =>
            current.map((row) =>
                row.id === id ? { ...row, [field]: value } : row,
            ),
        );
    }

    function removeSpecificationRow(id) {
        setSpecificationRows((current) =>
            current.filter((row) => row.id !== id),
        );
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setFormError("");
        setIsSubmitting(true);

        const sizes = sizesInput
            .split(",")
            .map((size) => size.trim())
            .filter(Boolean);

        const specifications = {};

        specificationRows.forEach((row) => {
            const key = row.key.trim();
            const value = row.value.trim();

            if (key && value) {
                specifications[key] = value;
            }
        });

        const payload = {
            ...product,

            description: product.description.trim() || null,
            brand: product.brand.trim() || null,
            image_url: product.image_url.trim() || null,

            material: product.material.trim() || null,
            color: product.color.trim() || null,
            style: product.style.trim() || null,
            gender: product.gender.trim() || null,
            sizes,

            price: Number(product.price),
            selling_price: Number(product.selling_price),
            stock: Number(product.stock),
            category_id: Number(product.category_id),

            specifications,
        };

        try {
            const savedProduct = await adminApiRequest(
                isEditing
                    ? `/products/update_product/${productId}`
                    : "/products/add_product",
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                },
            );

            navigate("/admin/products", {
                replace: true,
                state: {
                    success: isEditing
                        ? `${savedProduct.name} was updated successfully.`
                        : `${savedProduct.name} was added successfully.`,
                },
            });
        } catch (error) {
            setFormError(
                error instanceof Error
                    ? error.message
                    : `Unable to ${isEditing ? "update" : "add"} this product.`,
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
            <AdminNavbar />

            <div className="admin-add-product-content">
                <div className="admin-add-product-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <Link to="/admin/products">Products</Link>
                    <span aria-hidden="true">/</span>
                    <strong>{isEditing ? "Edit product" : "Add product"}</strong>
                </div>

                <section className="admin-add-product-heading">
                    <span className="admin-add-product-eyebrow">CATALOG</span>
                    <h1>{isEditing ? "Edit product" : "Add product"}</h1>
                    <p>
                        {isEditing
                            ? "Update the product details in your catalog."
                            : "Enter the product details to add it to your catalog."}
                    </p>
                </section>

                {isEditing && isProductLoading && (
                    <div className="admin-product-load-state" role="status">
                        Loading product details...
                    </div>
                )}

                {productError && (
                    <div className="admin-add-product-error" role="alert">
                        <span>{productError}</span>
                        <button
                            type="button"
                            className="icon-text"
                            onClick={() => {
                                setProductLoadResult(null);
                                setProductReloadKey((key) => key + 1);
                            }}
                        >
                            <AppIcon icon={RefreshCw} size={13} /> Retry product
                        </button>
                    </div>
                )}

                {categoriesError && (
                    <div className="admin-add-product-error" role="alert">
                        <span>{categoriesError}</span>
                        <button
                            type="button"
                            className="icon-text"
                            onClick={() => {
                                setCategoriesError("");
                                setIsCategoriesLoading(true);
                                setReloadKey((key) => key + 1);
                            }}
                        >
                            <AppIcon icon={RefreshCw} size={13} /> Retry categories
                        </button>
                    </div>
                )}

                {!isCategoriesLoading && !categoriesError && categories.length === 0 && (
                    <div className="admin-add-product-error" role="alert">
                        No categories are available. Create a category before adding a product.
                    </div>
                )}

                {(!isEditing || (!isProductLoading && !productError)) && (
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
                                            {isCategoriesLoading
                                                ? "Loading categories..."
                                                : "Select a category"}
                                        </option>

                                        {categories.map((category) => {
                                            const parentCategory = categories.find(
                                                (item) => item.id === category.parent_id,
                                            );

                                            return (
                                                <option key={category.id} value={category.id}>
                                                    {parentCategory
                                                        ? `${parentCategory.name} / ${category.name}`
                                                        : category.name}
                                                </option>
                                            );
                                        })}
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
                                <h2>Product attributes</h2>
                                <p>Add material, color, style, gender and available sizes.</p>
                            </header>

                            <div className="admin-product-form-grid">
                                <label className="admin-product-field">
                                    <span>Material</span>
                                    <input
                                        name="material"
                                        value={product.material}
                                        onChange={handleChange}
                                        maxLength="100"
                                        placeholder="e.g. Leather, Cotton, Silver"
                                    />
                                </label>

                                <label className="admin-product-field">
                                    <span>Color</span>
                                    <input
                                        name="color"
                                        value={product.color}
                                        onChange={handleChange}
                                        maxLength="100"
                                        placeholder="e.g. Black, Brown, Gold"
                                    />
                                </label>

                                <label className="admin-product-field">
                                    <span>Style</span>
                                    <input
                                        name="style"
                                        value={product.style}
                                        onChange={handleChange}
                                        maxLength="100"
                                        placeholder="e.g. Casual, Formal, Traditional"
                                    />
                                </label>

                                <label className="admin-product-field">
                                    <span>Gender</span>
                                    <select
                                        name="gender"
                                        value={product.gender}
                                        onChange={handleChange}
                                    >
                                        <option value="">Select gender</option>
                                        <option value="Men">Men</option>
                                        <option value="Women">Women</option>
                                        <option value="Unisex">Unisex</option>
                                        <option value="Boys">Boys</option>
                                        <option value="Girls">Girls</option>
                                        <option value="Kids">Kids</option>
                                    </select>
                                </label>

                                <label className="admin-product-field full-width">
                                    <span>Available sizes</span>
                                    <input
                                        value={sizesInput}
                                        onChange={(event) => setSizesInput(event.target.value)}
                                        placeholder="e.g. S, M, L, XL or 6, 7, 8, 9"
                                    />
                                    <small className="admin-product-field-help">
                                        Enter multiple sizes separated by commas.
                                    </small>
                                </label>
                            </div>
                        </section>

                        <section className="admin-product-form-section">
                            <header>
                                <h2>Other details</h2>
                                <p>Add custom product information such as pattern, occasion or special features.</p>
                            </header>

                            <div className="admin-product-specifications">
                                {specificationRows.map((row) => (
                                    <div className="admin-product-specification-row" key={row.id}>
                                        <label className="admin-product-field">
                                            <span>Detail name</span>
                                            <input
                                                value={row.key}
                                                onChange={(event) =>
                                                    updateSpecificationRow(
                                                        row.id,
                                                        "key",
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="e.g. Pattern"
                                            />
                                        </label>

                                        <label className="admin-product-field">
                                            <span>Detail value</span>
                                            <input
                                                value={row.value}
                                                onChange={(event) =>
                                                    updateSpecificationRow(
                                                        row.id,
                                                        "value",
                                                        event.target.value,
                                                    )
                                                }
                                                placeholder="e.g. Solid"
                                            />
                                        </label>

                                        <button
                                            type="button"
                                            className="admin-product-remove-specification"
                                            onClick={() => removeSpecificationRow(row.id)}
                                            aria-label="Remove detail"
                                            title="Remove detail"
                                        >
                                            <AppIcon icon={Trash2} size={15} />
                                        </button>
                                    </div>
                                ))}

                                <button
                                    type="button"
                                    className="admin-product-add-specification"
                                    onClick={addSpecificationRow}
                                >
                                    <AppIcon icon={Plus} size={14} />
                                    Add custom detail
                                </button>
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
                            <Link to="/admin/products" className="admin-product-cancel icon-text">
                                <AppIcon icon={X} size={14} /> Cancel
                            </Link>

                            <button
                                type="submit"
                                className="admin-product-submit"
                                disabled={
                                    isSubmitting
                                    || isProductLoading
                                    || Boolean(productError)
                                    || isCategoriesLoading
                                    || Boolean(categoriesError)
                                    || categories.length === 0
                                }
                            >
                                <AppIcon icon={isEditing ? Save : Plus} size={14} />
                                {isSubmitting
                                    ? isEditing ? "Saving changes..." : "Adding product..."
                                    : isEditing ? "Save changes" : "Add product"}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </main>
    );
}

export default AddProduct;
