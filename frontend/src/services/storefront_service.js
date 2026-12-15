
const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function requestJson(path) {
    const response = await fetch(`${API_BASE_URL}${path}`);
    let result;

    try {
        result = await response.json();
    } catch (error) {
        if (!(error instanceof SyntaxError)) {
            throw error;
        }
        if (response.ok) {
            throw new Error("The API returned an invalid response.");
        }
        result = {};
    }

    if (!response.ok) {
        const detail = result?.detail;
        const message = Array.isArray(detail)
            ? detail.map((issue) => issue.msg).join(" ")
            : typeof detail === "string" && detail
                ? detail
                : `Request failed (${response.status}).`;
        throw new Error(message);
    }

    return result;
}

export function getStorefrontProducts() {
    return requestJson("/products/storefront");
}

export function getStorefrontProductsPaginated({
    minPrice,
    maxPrice,
    sortBy = "featured",
    search = "",
    categoryId = null,
    page = 1,
    limit = 10,
}) {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sort_by: sortBy,
    });

    if (minPrice !== "") params.set("min_price", minPrice);
    if (maxPrice !== "") params.set("max_price", maxPrice);
    if (search.trim()) params.set("search", search.trim());
    if (categoryId !== null) params.set("category_id", String(categoryId));

    return requestJson(`/products/storefront/paginated?${params.toString()}`);
}

export function getStorefrontCategories() {
    return requestJson("/categories/");
}

// Price range filter API
export function getStorefrontProductsByPrice({
    minPrice,
    maxPrice,
    page = 1,
    limit = 20,
}) {
    const params = new URLSearchParams();

    if (minPrice !== "") {
        params.append("min_price", minPrice);
    }

    if (maxPrice !== "") {
        params.append("max_price", maxPrice);
    }

    params.append("page", page);
    params.append("limit", limit);

    return requestJson(`/filter/price_range?${params.toString()}`);
}

// Product sorting API
export function getStorefrontProductsBySort(sortBy) {
    const params = new URLSearchParams();

    params.append("sort_by", sortBy);

    return requestJson(`/filter/sort?${params.toString()}`);
}
