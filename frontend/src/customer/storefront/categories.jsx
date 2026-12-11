import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import Navbar from "../../components/Navbar/Navbar";
import AppIcon from "../../components/AppIcon";
import {
    getCategoryDestination,
    getCategoryImage,
} from "./catalog_utils";
import { useCatalogData } from "./use_catalog_data";
import "./category.css";

function StoreCategories() {
    const { categories, error, isLoading, retry } = useCatalogData();
    const { categoryId } = useParams();
    const mainCategories = categories.filter((category) => category.parent_id === null);
    const selectedCategory = categories.find(
        (category) => category.id === Number(categoryId),
    );
    const visibleCategories = selectedCategory
        ? categories.filter((category) => category.parent_id === selectedCategory.id)
        : mainCategories;
    const ancestors = [];
    let currentCategory = selectedCategory;
    const visitedCategoryIds = new Set();

    while (currentCategory && !visitedCategoryIds.has(currentCategory.id)) {
        ancestors.unshift(currentCategory);
        visitedCategoryIds.add(currentCategory.id);
        currentCategory = categories.find(
            (category) => category.id === currentCategory.parent_id,
        );
    }

    return (
        <div className="storefront-catalog-page">
            <Navbar categories={categories} />
            <main className="storefront-catalog-content">
                <div className="storefront-catalog-breadcrumb">
                    <Link to="/">Home</Link>
                    <span aria-hidden="true">/</span>
                    {selectedCategory ? (
                        <Link to="/categories">Categories</Link>
                    ) : (
                        <strong>Categories</strong>
                    )}
                    {ancestors.map((category, index) => (
                        <span className="storefront-category-breadcrumb-part" key={category.id}>
                            <span aria-hidden="true">/</span>
                            {index === ancestors.length - 1 ? (
                                <strong>{category.name}</strong>
                            ) : (
                                <Link to={`/categories/${category.id}`}>{category.name}</Link>
                            )}
                        </span>
                    ))}
                </div>

                <header className="storefront-catalog-heading">
                    <span className="section-eyebrow">FIND YOUR NEXT FAVOURITE</span>
                    <h1>{selectedCategory?.name || "Shop by category"}<span>.</span></h1>
                    <p>
                        {selectedCategory
                            ? `Choose a subcategory in ${selectedCategory.name} to continue.`
                            : "Choose a category to explore its subcategories."}
                    </p>
                </header>

                {error && (
                    <div className="storefront-catalog-error" role="alert">
                        <p>{error}</p>
                        <button type="button" className="icon-text" onClick={retry}>
                            <AppIcon icon={RefreshCw} size={14} /> Try again
                        </button>
                    </div>
                )}

                {isLoading ? (
                    <p className="storefront-catalog-state" role="status">Loading categories...</p>
                ) : categoryId && !selectedCategory ? (
                    <div className="storefront-catalog-state">
                        <h2>Category not found</h2>
                        <p>This category may have been removed.</p>
                        <Link to="/categories">Browse all categories</Link>
                    </div>
                ) : selectedCategory && !visibleCategories.length ? (
                    <Navigate
                        to={`/products?category=${selectedCategory.id}`}
                        replace
                    />
                ) : visibleCategories.length ? (
                    <div className="storefront-category-list">
                        {visibleCategories.map((category) => {
                            const subcategories = categories.filter(
                                (item) => item.parent_id === category.id,
                            );

                            return (
                                <Link
                                    className="storefront-category-card"
                                    key={category.id}
                                    to={getCategoryDestination(category, categories)}
                                >
                                    <img src={getCategoryImage(category)} alt="" loading="lazy" />
                                    <div className="storefront-category-card-overlay" />
                                    <div className="storefront-category-card-content">
                                        <span>
                                            {selectedCategory ? selectedCategory.name : "MAIN CATEGORY"}
                                        </span>
                                        <h2>{category.name}</h2>
                                        <p>
                                            {subcategories.length
                                                ? `${subcategories.length} subcategor${subcategories.length === 1 ? "y" : "ies"}`
                                                : "Explore this collection"}
                                        </p>
                                        <span className="storefront-category-card-action">
                                            {subcategories.length ? "View subcategories" : "View products"}
                                            <AppIcon icon={ArrowUpRight} size={15} className="icon-arrow" />
                                        </span>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <div className="storefront-catalog-state">
                        <h2>No categories available yet</h2>
                        <p>Please check back soon for new collections.</p>
                    </div>
                )}
            </main>
        </div>
    );
}

export default StoreCategories;
