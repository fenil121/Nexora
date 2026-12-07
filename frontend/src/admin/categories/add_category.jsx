import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth_context";
import "./add_category.css";

function createSlugPreview(value) {
    return value.toLowerCase().trim().replace(/[^\p{L}\p{N}_]+/gu, "-").replace(/^-|-$/g, "");
}

function AddCategory() {
    const navigate = useNavigate();
    const { adminApiRequest, isLoading, status, user } = useAuth();
    const [name, setName] = useState("");
    const [parentId, setParentId] = useState("");
    const [categories, setCategories] = useState([]);
    const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
    const [categoriesError, setCategoriesError] = useState("");
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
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

    async function handleSubmit(event) {
        event.preventDefault();
        setFormError("");
        setSuccessMessage("");
        setIsSubmitting(true);

        try {
            const category = await adminApiRequest("/categories/add_category", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name: name.trim(),
                    parent_id: parentId ? Number(parentId) : null,
                }),
            });

            setSuccessMessage(`${category.name} category was created.`);
            setName("");
            setParentId("");
            setCategoriesError("");
            setIsCategoriesLoading(true);
            setReloadKey((key) => key + 1);
        } catch (error) {
            setFormError(
                error instanceof Error ? error.message : "Unable to create this category.",
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    if (isLoading || (status === "authenticated" && user?.role !== "admin")) {
        return (
            <main className="admin-category-state" role="status">
                Checking administrator access...
            </main>
        );
    }

    if (status !== "authenticated") {
        return (
            <main className="admin-category-state">
                <h1>Admin sign in required</h1>
                <Link to="/admin/login">Sign in</Link>
            </main>
        );
    }

    return (
        <main className="admin-add-category-page">
            <header className="admin-category-topbar">
                <Link to="/admin/dashboard" className="admin-category-brand">
                    NEXORA<span>.</span>
                    <small>ADMIN</small>
                </Link>
                <nav aria-label="Admin navigation">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <Link to="/admin/products">Products</Link>
                    <Link to="/admin/categories/add" className="active">Categories</Link>
                </nav>
                <span className="admin-category-user">{user.name || "Administrator"}</span>
            </header>

            <div className="admin-category-content">
                <div className="admin-category-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Categories</strong>
                </div>

                <section className="admin-category-heading">
                    <span className="admin-category-eyebrow">CATALOG</span>
                    <h1>Add category</h1>
                    <p>Create a category to organize products in your store.</p>
                </section>

                {successMessage && (
                    <p className="admin-category-success" role="status">
                        {successMessage}
                    </p>
                )}

                {categoriesError && (
                    <div className="admin-category-error" role="alert">
                        <span>{categoriesError}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setCategoriesError("");
                                setIsCategoriesLoading(true);
                                setReloadKey((key) => key + 1);
                            }}
                        >
                            Retry category list
                        </button>
                    </div>
                )}

                <div className="admin-category-layout">
                    <form className="admin-category-form" onSubmit={handleSubmit}>
                        <header>
                            <h2>Category details</h2>
                            <p>Category slug is generated automatically from its name.</p>
                        </header>

                        <label className="admin-category-field">
                            <span>Category name <b>*</b></span>
                            <input
                                type="text"
                                value={name}
                                onChange={(event) => {
                                    setName(event.target.value);
                                    setFormError("");
                                }}
                                minLength="2"
                                maxLength="100"
                                required
                                placeholder="e.g. Home & Living"
                            />
                        </label>

                        <div className="admin-category-slug">
                            <span>URL slug preview</span>
                            <code>{createSlugPreview(name) || "category-name"}</code>
                        </div>

                        <label className="admin-category-field">
                            <span>Parent category <small>Optional</small></span>
                            <select
                                value={parentId}
                                onChange={(event) => setParentId(event.target.value)}
                                disabled={isCategoriesLoading || categories.length === 0}
                            >
                                <option value="">
                                    {isCategoriesLoading ? "Loading categories..." : "No parent category"}
                                </option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                            <small className="admin-category-help">
                                Leave this blank to create a top-level category.
                            </small>
                        </label>

                        {formError && (
                            <p className="admin-category-error" role="alert">
                                {formError}
                            </p>
                        )}

                        <div className="admin-category-actions">
                            <Link to="/admin/dashboard" className="admin-category-cancel">
                                Cancel
                            </Link>
                            <button
                                type="submit"
                                className="admin-category-submit"
                                disabled={isSubmitting || name.trim().length < 2}
                            >
                                {isSubmitting ? "Creating category..." : "Create category"}
                            </button>
                        </div>
                    </form>

                    <aside className="admin-category-list-panel">
                        <div className="admin-category-list-heading">
                            <div>
                                <h2>Existing categories</h2>
                                <p>
                                    {isCategoriesLoading
                                        ? "Loading..."
                                        : `${categories.length} total`}
                                </p>
                            </div>
                            <span aria-hidden="true">◇</span>
                        </div>

                        {isCategoriesLoading ? (
                            <p className="admin-category-list-empty">Loading categories...</p>
                        ) : categories.length ? (
                            <ul>
                                {categories.map((category) => (
                                    <li key={category.id}>
                                        <span>{category.name}</span>
                                        <small>#{category.id}</small>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="admin-category-list-empty">
                                No categories yet. Add the first one here.
                            </p>
                        )}

                        <Link to="/admin/products/add" className="admin-category-product-link">
                            Add a product <span aria-hidden="true">↗</span>
                        </Link>
                    </aside>
                </div>
            </div>
        </main>
    );
}

export default AddCategory;
