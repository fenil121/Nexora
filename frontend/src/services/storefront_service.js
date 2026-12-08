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

export function getStorefrontCategories() {
    return requestJson("/categories/");
}
