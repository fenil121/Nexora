
import { useMemo, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import {
    ArrowDownWideNarrow,
    ListFilter,
    RefreshCw,
    Search,
    SlidersHorizontal,
} from "lucide-react";
import Navbar from "../../components/Navbar/Navbar";
import AppIcon from "../../components/AppIcon";
import {
    formatPrice,
    getCategoryLabel,
} from "./catalog_utils";
import { useCatalogData } from "./use_catalog_data";
import "./catalog.css";

function StoreProducts() {
    const [search, setSearch] = useState("");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [sortBy, setSortBy] = useState("featured");

    // Price filter and sorting backend thi fetch thase
    const { categories, error, isLoading, products, retry } =
        useCatalogData(minPrice, maxPrice, sortBy);

    const [searchParams, setSearchParams] = useSearchParams();
    const categoryId = Number(searchParams.get("category"));
    const selectedCategory = categories.find((category) => category.id === categoryId);

    const filteredProducts = useMemo(() => {
        const query = search.trim().toLowerCase();
        const category = categories.find((item) => item.id === categoryId);
        const categoryIds = category ? [category.id] : null;

        return products.filter((product) => {
            const matchesCategory = !categoryIds
                || categoryIds.includes(product.category_id);

            const categoryName = categories.find(
                (category) => category.id === product.category_id,
            );

            const matchesSearch = !query || [
                product.name,
                product.brand,
                product.sku,
                categoryName ? getCategoryLabel(categoryName, categories) : "",
            ].some((value) => value?.toLowerCase().includes(query));

            return matchesCategory && matchesSearch;
        });
    }, [categories, categoryId, products, search]);

    function handleCategoryChange(event) {
        const value = event.target.value;
        setSearchParams(value ? { category: value } : {});
    }

    if (
        selectedCategory &&
        categories.some((category) => category.parent_id === selectedCategory.id)
    ) {
        return <Navigate to={`/categories/${selectedCategory.id}`} replace />;
    }

    return (
        <div className="storefront-catalog-page">
            <Navbar categories={categories} />
            <main className="storefront-catalog-content">
                <div className="storefront-catalog-breadcrumb">
                    <Link to="/">Home</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Products</strong>
                </div>

                <header className="storefront-catalog-heading">
                    <span className="section-eyebrow">THE NEXORA COLLECTION</span>
                    <h1>{selectedCategory ? getCategoryLabel(selectedCategory, categories) : "All products"}<span>.</span></h1>
                    <p>
                        {selectedCategory
                            ? `Discover products in ${getCategoryLabel(selectedCategory, categories)}.`
                            : "Explore every active product available in our store."}
                    </p>
                </header>

                <div className="storefront-catalog-toolbar">
                    <label className="storefront-catalog-filter">
                        <span className="icon-field-label"><AppIcon icon={ListFilter} size={14} /> Category</span>
                        <select value={selectedCategory ? String(selectedCategory.id) : ""} onChange={handleCategoryChange}>
                            <option value="">All categories</option>
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {getCategoryLabel(category, categories)}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label className="storefront-catalog-search">
                        <span className="icon-field-label"><AppIcon icon={Search} size={14} /> Search products</span>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Product name, brand or SKU"
                        />
                    </label>

                    <fieldset className="storefront-price-range">
                        <legend className="icon-field-label">
                            <AppIcon icon={SlidersHorizontal} size={14} /> Price range
                        </legend>
                        <input
                            type="number"
                            min="0"
                            value={minPrice}
                            onChange={(event) => setMinPrice(event.target.value)}
                            placeholder="Min"
                            aria-label="Minimum price"
                        />
                        <input
                            type="number"
                            min="0"
                            value={maxPrice}
                            onChange={(event) => setMaxPrice(event.target.value)}
                            placeholder="Max"
                            aria-label="Maximum price"
                        />
                    </fieldset>

                    <label className="storefront-catalog-filter storefront-sort-filter">
                        <span className="icon-field-label">
                            <AppIcon icon={ArrowDownWideNarrow} size={14} /> Sort by
                        </span>
                        <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                            <option value="featured">Featured</option>
                            <option value="price-low-high">Price: low to high</option>
                            <option value="price-high-low">Price: high to low</option>
                            <option value="name">Name</option>
                        </select>
                    </label>
                </div>

                {error && (
                    <div className="storefront-catalog-error" role="alert">
                        <p>{error}</p>
                        <button type="button" className="icon-text" onClick={retry}>
                            <AppIcon icon={RefreshCw} size={14} /> Try again
                        </button>
                    </div>
                )}

                {isLoading ? (
                    <p className="storefront-catalog-state" role="status">Loading products...</p>
                ) : filteredProducts.length ? (
                    <>
                        <p className="storefront-catalog-count">
                            {filteredProducts.length} product{filteredProducts.length === 1 ? "" : "s"}
                        </p>
                        <div className="storefront-product-grid">
                            {filteredProducts.map((product) => {
                                const category = categories.find(
                                    (item) => item.id === product.category_id,
                                );
                                return (
                                    <article className="storefront-product-card" key={product.id}>
                                        <div className="storefront-product-image">
                                            {product.image_url ? (
                                                <Link to={`/products/${product.id}`} aria-label={`View ${product.name}`}>
                                                    <img src={product.image_url} alt={product.name} loading="lazy" />
                                                </Link>
                                            ) : (
                                                <Link to={`/products/${product.id}`} className="storefront-product-placeholder" aria-label={`View ${product.name}`}>
                                                    NEXORA
                                                </Link>
                                            )}
                                            {product.is_featured && (
                                                <span className="storefront-product-badge">FEATURED</span>
                                            )}
                                        </div>
                                        <div className="storefront-product-details">
                                            <span className="storefront-product-category">
                                                {category
                                                    ? getCategoryLabel(category, categories)
                                                    : "Nexora"}
                                            </span>
                                            <h2>
                                                <Link to={`/products/${product.id}`} className="storefront-product-title">
                                                    {product.name}
                                                </Link>
                                            </h2>
                                            {product.brand && (
                                                <p className="storefront-product-brand">{product.brand}</p>
                                            )}
                                            <div className="storefront-product-price">
                                                <strong>{formatPrice(product.selling_price)}</strong>
                                                {Number(product.price) > Number(product.selling_price) && (
                                                    <del>{formatPrice(product.price)}</del>
                                                )}
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </>
                ) : (
                    <div className="storefront-catalog-state">
                        <h2>{products.length ? "No products match your search" : "No products available yet"}</h2>
                        <p>
                            {products.length
                                ? "Try another search or choose a different category."
                                : "Please check back soon for new products."}
                        </p>
                    </div>
                )}
            </main>
        </div>
    );
}

export default StoreProducts;
