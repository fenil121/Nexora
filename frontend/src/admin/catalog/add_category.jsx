import { Fragment, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    ArrowUpRight,
    CornerDownRight,
    FolderTree,
    Pencil,
    Plus,
    RefreshCw,
    Save,
    Trash2,
} from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
import "./add_category.css";

function createSlugPreview(value) {
    return value.toLowerCase().trim().replace(/[^\p{L}\p{N}_]+/gu, "-").replace(/^-|-$/g, "");
}

function AddCategory() {
    const navigate = useNavigate();
    const { adminApiRequest, isLoading, status, user } = useAuth();
    const [name, setName] = useState("");
    const [imageUrl, setImageUrl] = useState("");
    const [categoryType, setCategoryType] = useState("main");
    const [parentId, setParentId] = useState("");
    const [editingCategoryId, setEditingCategoryId] = useState(null);
    const [categories, setCategories] = useState([]);
    const [isCategoriesLoading, setIsCategoriesLoading] = useState(true);
    const [categoriesError, setCategoriesError] = useState("");
    const [formError, setFormError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [categoryActionError, setCategoryActionError] = useState("");
    const [categoryActionMessage, setCategoryActionMessage] = useState("");
    const [deletingCategoryId, setDeletingCategoryId] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);
    const topLevelCategories = categories.filter((category) => category.parent_id === null);
    const isEditing = editingCategoryId !== null;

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
        setCategoryActionError("");
        setCategoryActionMessage("");
        setIsSubmitting(true);

        try {
            const parentCategory = topLevelCategories.find(
                (category) => category.id === Number(parentId),
            );
            const category = await adminApiRequest(
                isEditing
                    ? `/categories/${editingCategoryId}`
                    : "/categories/add_category",
                {
                    method: isEditing ? "PUT" : "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: name.trim(),
                        image_url: imageUrl.trim() || null,
                        ...(isEditing
                            ? {}
                            : {
                                parent_id: categoryType === "subcategory"
                                    ? Number(parentId)
                                    : null,
                            }),
                    }),
                },
            );

            setSuccessMessage(
                isEditing
                    ? `${category.name} was updated.`
                    : categoryType === "subcategory"
                        ? `${category.name} was added under ${parentCategory?.name}.`
                        : `${category.name} category was created.`,
            );
            setName("");
            setImageUrl("");
            setParentId("");
            setCategoryType("main");
            setEditingCategoryId(null);
            setCategoriesError("");
            setIsCategoriesLoading(true);
            setReloadKey((key) => key + 1);
        } catch (error) {
            setFormError(
                error instanceof Error ? error.message : `Unable to ${isEditing ? "update" : "create"} this category.`,
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    function handleEditCategory(category) {
        setName(category.name);
        setImageUrl(category.image_url || "");
        setEditingCategoryId(category.id);
        setFormError("");
        setSuccessMessage("");
        setCategoryActionError("");
        setCategoryActionMessage("");
    }

    function handleCancelEdit() {
        setName("");
        setImageUrl("");
        setParentId("");
        setCategoryType("main");
        setEditingCategoryId(null);
        setFormError("");
    }

    async function handleDeleteCategory(category) {
        const confirmed = window.confirm(
            `Delete "${category.name}"? Categories with products or subcategories cannot be deleted.`,
        );
        if (!confirmed) {
            return;
        }

        setDeletingCategoryId(category.id);
        setCategoryActionError("");
        setCategoryActionMessage("");

        try {
            await adminApiRequest(`/categories/${category.id}`, {
                method: "DELETE",
            });
            setCategories((currentCategories) => (
                currentCategories.filter((item) => item.id !== category.id)
            ));
            setCategoryActionMessage(`${category.name} was deleted.`);
            if (editingCategoryId === category.id) {
                handleCancelEdit();
            }
        } catch (error) {
            setCategoryActionError(
                error instanceof Error ? error.message : "Unable to delete this category.",
            );
        } finally {
            setDeletingCategoryId(null);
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
            <AdminNavbar />
            <div className="admin-category-content">
                <div className="admin-category-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Categories</strong>
                </div>

                <section className="admin-category-heading">
                    <span className="admin-category-eyebrow">CATALOG</span>
                    <h1>{isEditing ? "Edit category" : "Add category"}</h1>
                    <p>
                        {isEditing
                            ? "Update the category name or image."
                            : "Create a category to organize products in your store."}
                    </p>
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
                            <AppIcon icon={RefreshCw} size={13} /> Retry category list
                        </button>
                    </div>
                )}

                <div className="admin-category-layout">
                    <form className="admin-category-form" onSubmit={handleSubmit}>
                        <header>
                            <h2>{isEditing ? "Edit category details" : "Category details"}</h2>
                            <p>
                                {isEditing
                                    ? "The category URL slug updates automatically from its name."
                                    : "Category slug is generated automatically from its name."}
                            </p>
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
                            <span>Category image URL</span>
                            <input
                                type="url"
                                value={imageUrl}
                                onChange={(event) => {
                                    setImageUrl(event.target.value);
                                    setFormError("");
                                }}
                                maxLength="500"
                                placeholder="https://example.com/category-image.jpg"
                            />
                            <small className="admin-category-help">
                                Add a direct image URL. Leave empty to use the default category image.
                            </small>
                            {imageUrl.trim() && (
                                <img
                                    className="admin-category-image-preview"
                                    src={imageUrl.trim()}
                                    alt="Category preview"
                                />
                            )}
                        </label>

                        {!isEditing && (
                            <label className="admin-category-field">
                                <span>Category type <b>*</b></span>
                                <select
                                    value={categoryType}
                                    onChange={(event) => {
                                        setCategoryType(event.target.value);
                                        setParentId("");
                                        setFormError("");
                                    }}
                                >
                                    <option value="main">Main category</option>
                                    <option value="subcategory">Subcategory</option>
                                </select>
                                <small className="admin-category-help">
                                    Choose subcategory to add items such as Saree under Fashion.
                                </small>
                            </label>
                        )}

                        {!isEditing && categoryType === "subcategory" && (
                            <label className="admin-category-field">
                                <span>Parent category <b>*</b></span>
                                <select
                                    value={parentId}
                                    onChange={(event) => {
                                        setParentId(event.target.value);
                                        setFormError("");
                                    }}
                                    required
                                    disabled={
                                        isCategoriesLoading
                                        || Boolean(categoriesError)
                                        || topLevelCategories.length === 0
                                    }
                                >
                                    <option value="">
                                        {isCategoriesLoading
                                            ? "Loading main categories..."
                                            : "Choose a parent category"}
                                    </option>
                                    {topLevelCategories.map((category) => (
                                        <option key={category.id} value={category.id}>
                                            {category.name}
                                        </option>
                                    ))}
                                </select>
                                <small className="admin-category-help">
                                    Subcategories can be added under a main category.
                                </small>
                            </label>
                        )}

                        {!isEditing
                            && categoryType === "subcategory"
                            && !isCategoriesLoading
                            && !categoriesError
                            && topLevelCategories.length === 0 && (
                                <p className="admin-category-error" role="alert">
                                    Create a main category before adding a subcategory.
                                </p>
                            )}

                        {formError && (
                            <p className="admin-category-error" role="alert">
                                {formError}
                            </p>
                        )}

                        <div className="admin-category-actions">
                            {isEditing ? (
                                <button
                                    type="button"
                                    className="admin-category-cancel"
                                    onClick={handleCancelEdit}
                                    disabled={isSubmitting}
                                >
                                    Cancel edit
                                </button>
                            ) : (
                                <Link to="/admin/dashboard" className="admin-category-cancel">
                                    Cancel
                                </Link>
                            )}
                            <button
                                type="submit"
                                className="admin-category-submit"
                                disabled={
                                    isSubmitting
                                    || name.trim().length < 2
                                    || (
                                        !isEditing
                                        &&
                                        categoryType === "subcategory"
                                        && (
                                            isCategoriesLoading
                                            || Boolean(categoriesError)
                                            || !parentId
                                            || topLevelCategories.length === 0
                                        )
                                    )
                                }
                            >
                                <AppIcon icon={isEditing ? Save : Plus} size={14} />
                                {isSubmitting
                                    ? isEditing ? "Saving changes..." : "Creating category..."
                                    : isEditing ? "Save changes" : "Create category"}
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
                            <AppIcon icon={FolderTree} size={19} />
                        </div>

                        {categoryActionError && (
                            <p className="admin-category-error" role="alert">
                                {categoryActionError}
                            </p>
                        )}
                        {categoryActionMessage && (
                            <p className="admin-category-success" role="status">
                                {categoryActionMessage}
                            </p>
                        )}

                        {isCategoriesLoading ? (
                            <p className="admin-category-list-empty">Loading categories...</p>
                        ) : categories.length ? (
                            <ul>
                                {topLevelCategories.map((category) => (
                                    <Fragment key={category.id}>
                                        <li className="admin-category-list-parent">
                                            <span className="admin-category-list-item-label">
                                                {category.image_url && (
                                                    <img src={category.image_url} alt="" />
                                                )}
                                                <span>{category.name}</span>
                                            </span>
                                            <span className="admin-category-list-item-actions">
                                                <small>Main</small>
                                                <button
                                                    type="button"
                                                    className="icon-text"
                                                    onClick={() => handleEditCategory(category)}
                                                >
                                                    <AppIcon icon={Pencil} size={12} /> Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className="admin-category-delete icon-text"
                                                    aria-label={`Delete ${category.name}`}
                                                    onClick={() => handleDeleteCategory(category)}
                                                    disabled={deletingCategoryId === category.id}
                                                >
                                                    <AppIcon icon={Trash2} size={12} />
                                                    {deletingCategoryId === category.id ? "Deleting..." : "Delete"}
                                                </button>
                                            </span>
                                        </li>
                                        {categories
                                            .filter((child) => child.parent_id === category.id)
                                            .map((child) => (
                                                <li className="admin-category-list-child" key={child.id}>
                                                    <span className="admin-category-list-item-label">
                                                        {child.image_url && (
                                                            <img src={child.image_url} alt="" />
                                                        )}
                                                        <AppIcon icon={CornerDownRight} size={13} />
                                                        <span>{child.name}</span>
                                                    </span>
                                                    <span className="admin-category-list-item-actions">
                                                        <small>Subcategory</small>
                                                        <button
                                                            type="button"
                                                            className="icon-text"
                                                            onClick={() => handleEditCategory(child)}
                                                        >
                                                            <AppIcon icon={Pencil} size={12} /> Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            className="admin-category-delete icon-text"
                                                            aria-label={`Delete ${child.name}`}
                                                            onClick={() => handleDeleteCategory(child)}
                                                            disabled={deletingCategoryId === child.id}
                                                        >
                                                            <AppIcon icon={Trash2} size={12} />
                                                            {deletingCategoryId === child.id ? "Deleting..." : "Delete"}
                                                        </button>
                                                    </span>
                                                </li>
                                            ))}
                                    </Fragment>
                                ))}
                            </ul>
                        ) : (
                            <p className="admin-category-list-empty">
                                No categories yet. Add the first one here.
                            </p>
                        )}

                        <Link to="/admin/products/add" className="admin-category-product-link">
                            Add a product <AppIcon icon={ArrowUpRight} size={14} className="icon-arrow" />
                        </Link>
                    </aside>
                </div>
            </div>
        </main>
    );
}

export default AddCategory;
