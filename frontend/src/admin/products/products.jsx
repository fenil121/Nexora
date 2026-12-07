import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth_context";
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
    const [isProductsLoading, setIsProductsLoading] = useState(true);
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

    const categoryNames = useMemo(
        () => new Map(categories.map((category) => [category.id, category.name])),
        [categories],
    );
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
            <header className="admin-products-topbar">
                <Link to="/admin/dashboard" className="admin-products-brand">
                    NEXORA<span>.</span>
                    <small>ADMIN</small>
                </Link>
                <nav aria-label="Admin navigation">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <Link to="/admin/products" className="active">Products</Link>
                    <Link to="/admin/categories/add">Categories</Link>
                </nav>
                <span className="admin-products-user">
                    {user.name || "Administrator"}
                </span>
            </header>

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
                    <Link to="/admin/products/add" className="admin-products-primary">
                        <span aria-hidden="true">+</span> Add product
                    </Link>
                </section>

                {location.state?.success && (
                    <p className="admin-products-success" role="status">
                        {location.state.success}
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
                            <span className="admin-search-icon" aria-hidden="true">⌕</span>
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
                            <span aria-hidden="true">◇</span>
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
                                                            ◇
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
