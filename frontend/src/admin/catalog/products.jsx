import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ImageOff, PackageOpen, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useAuth } from "../../context/auth_context";
import AppIcon from "../../components/AppIcon";
import AdminNavbar from "../navbar/navbar";
import "./products.css";

function formatPrice(value) {
    const price = Number(value);
    if (!Number.isFinite(price)) {
        return "—";
    }

    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(price);
}

function AdminProducts() {
    const navigate = useNavigate();
    const location = useLocation();
    const { adminApiRequest, isLoading, status, user } = useAuth();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState("");
    const [productsError, setProductsError] = useState("");
    const [productsActionError, setProductsActionError] = useState("");
    const [productsActionMessage, setProductsActionMessage] = useState("");
    const [isProductsLoading, setIsProductsLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);
    const [deletingProductId, setDeletingProductId] = useState(null);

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
            .then((categoryResults) => {
                if (isCurrentRequest) {
                    setCategories(categoryResults);
                }
                return adminApiRequest("/products/");
            })
            .then((productResults) => {
                if (isCurrentRequest) {
                    setProducts(productResults);
                }
            })
            .catch((error) => {
                if (isCurrentRequest) {
                    setProductsError(
                        error instanceof Error ? error.message : "Unable to load products.",
                    );
                }
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setIsProductsLoading(false);
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [adminApiRequest, reloadKey, status, user?.role]);

    const categoryNames = useMemo(() => {
        const namesById = new Map(categories.map((category) => [category.id, category.name]));
        return new Map(categories.map((category) => {
            const parentName = namesById.get(category.parent_id);
            return [
                category.id,
                parentName ? `${parentName} / ${category.name}` : category.name,
            ];
        }));
    }, [categories]);
    const filteredProducts = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) {
            return products;
        }

        return products.filter((product) => [
            product.name,
            product.sku,
            product.brand,
            categoryNames.get(product.category_id),
        ].some((value) => value?.toLowerCase().includes(query)));
    }, [categoryNames, products, search]);

    async function handleDeleteProduct(product) {
        const confirmed = window.confirm(
            `Delete "${product.name}"? This action cannot be undone.`,
        );
        if (!confirmed) {
            return;
        }

        setDeletingProductId(product.id);
        setProductsActionError("");
        setProductsActionMessage("");

        try {
            await adminApiRequest(`/products/delete_product/${product.id}`, {
                method: "DELETE",
            });
            setProducts((currentProducts) => (
                currentProducts.filter((currentProduct) => currentProduct.id !== product.id)
            ));
            setProductsActionMessage(`${product.name} was deleted.`);
        } catch (error) {
            setProductsActionError(
                error instanceof Error ? error.message : "Unable to delete this product.",
            );
        } finally {
            setDeletingProductId(null);
        }
    }

    if (isLoading || (status === "authenticated" && user?.role !== "admin")) {
        return (
            <main className="admin-products-state" role="status">
                Checking administrator access...
            </main>
        );
    }

    if (status !== "authenticated") {
        return (
            <main className="admin-products-state">
                <h1>Products unavailable</h1>
                <p>Sign in as an administrator to manage products.</p>
                <Link to="/admin/login">Admin sign in</Link>
            </main>
        );
    }

    return (
        <main className="admin-products-page">
            <AdminNavbar />
            <div className="admin-products-content">
                <div className="admin-products-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Products</strong>
                </div>

                <section className="admin-products-heading">
                    <div>
                        <span className="admin-products-eyebrow">CATALOG</span>
                        <h1>Products</h1>
                        <p>Manage your store’s product catalog.</p>
                    </div>
                    <Link to="/products/add_product" className="admin-products-primary">
                        <AppIcon icon={Plus} size={16} /> Add product
                    </Link>
                </section>

                {location.state?.success && (
                    <p className="admin-products-success" role="status">
                        {location.state.success}
                    </p>
                )}
                {productsActionMessage && (
                    <p className="admin-products-success" role="status">
                        {productsActionMessage}
                    </p>
                )}
                {productsActionError && (
                    <p className="admin-products-action-error" role="alert">
                        {productsActionError}
                    </p>
                )}

                <section className="admin-products-panel">
                    <div className="admin-products-toolbar">
                        <div>
                            <h2>All products</h2>
                            <p>
                                {isProductsLoading
                                    ? "Loading products..."
                                    : `${products.length} product${products.length === 1 ? "" : "s"}`}
                            </p>
                        </div>
                        <label className="admin-products-search">
                            <AppIcon icon={Search} size={16} className="admin-search-icon" />
                            <input
                                type="search"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search products"
                                aria-label="Search products"
                            />
                        </label>
                    </div>

                    {productsError ? (
                        <div className="admin-products-feedback" role="alert">
                            <p>{productsError}</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setProductsError("");
                                    setIsProductsLoading(true);
                                    setReloadKey((key) => key + 1);
                                }}
                            >
                                Try again
                            </button>
                        </div>
                    ) : isProductsLoading ? (
                        <div className="admin-products-empty" role="status">
                            Loading products...
                        </div>
                    ) : filteredProducts.length === 0 ? (
                        <div className="admin-products-empty">
                            <AppIcon icon={PackageOpen} size={26} />
                            <strong>{products.length ? "No matching products" : "No products yet"}</strong>
                            <p>
                                {products.length
                                    ? "Try another name, SKU or category."
                                    : "Add your first product to populate the store catalog."}
                            </p>
                            {!products.length && (
                                <Link to="/admin/products/add" className="admin-products-primary">
                                    Add your first product
                                </Link>
                            )}
                        </div>
                    ) : (
                        <div className="admin-products-table-wrap">
                            <table className="admin-products-table">
                                <thead>
                                    <tr>
                                        <th>Product</th>
                                        <th>Category</th>
                                        <th>Price</th>
                                        <th>Stock</th>
                                        <th>Status</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredProducts.map((product) => (
                                        <tr key={product.id}>
                                            <td>
                                                <div className="admin-product-cell">
                                                    {product.image_url ? (
                                                        <img src={product.image_url} alt="" />
                                                    ) : (
                                                        <span className="admin-product-placeholder" aria-hidden="true">
                                                            <AppIcon icon={ImageOff} size={20} />
                                                        </span>
                                                    )}
                                                    <span>
                                                        <strong>{product.name}</strong>
                                                        <small>SKU: {product.sku}</small>
                                                    </span>
                                                </div>
                                            </td>
                                            <td>{categoryNames.get(product.category_id) || `Category ${product.category_id}`}</td>
                                            <td>
                                                <strong>{formatPrice(product.selling_price)}</strong>
                                                {Number(product.price) > Number(product.selling_price) && (
                                                    <small className="admin-product-old-price">
                                                        {formatPrice(product.price)}
                                                    </small>
                                                )}
                                            </td>
                                            <td>{product.stock}</td>
                                            <td>
                                                <span className={`admin-product-status ${product.is_active ? "is-active" : "is-inactive"}`}>
                                                    {product.is_active ? "Active" : "Inactive"}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="admin-product-actions">
                                                    <Link
                                                        to={`/admin/products/${product.id}/edit`}
                                                        className="admin-product-edit"
                                                        aria-label={`Edit ${product.name}`}
                                                    >
                                                        <AppIcon icon={Pencil} size={14} /> Edit
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        className="admin-product-delete"
                                                        aria-label={`Delete ${product.name}`}
                                                        disabled={deletingProductId !== null}
                                                        onClick={() => handleDeleteProduct(product)}
                                                    >
                                                        <AppIcon icon={Trash2} size={14} />
                                                        {deletingProductId === product.id ? "Deleting..." : "Delete"}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

export default AdminProducts;
