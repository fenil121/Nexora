export function formatPrice(value) {
    if (value === null || value === undefined || String(value).trim() === "") {
        return "—";
    }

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

export function getCategoryLabel(category, categories) {
    if (!category) {
        return "";
    }

    categories = Array.isArray(categories) ? categories : [];
    const path = [category.name];
    const visited = new Set([category.id]);
    let current = category;

    while (current.parent_id != null) {
        const parent = categories.find((item) => item.id === current.parent_id);
        if (!parent || visited.has(parent.id)) {
            break;
        }

        path.unshift(parent.name);
        visited.add(parent.id);
        current = parent;
    }

    return path.join(" / ");
}

export function getCategoryDestination(category, categories) {
    if (!category) {
        return "/categories";
    }

    categories = Array.isArray(categories) ? categories : [];
    const hasSubcategories = categories.some(
        (item) => item.parent_id === category.id,
    );

    return hasSubcategories
        ? `/categories/${category.id}`
        : `/products?category=${category.id}`;
}

export function getCategoryImage(category) {
    const images = {
        fashion:
            "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000",
    };

    if (!category) {
        return images.fashion;
    }

    const imageUrl = typeof category.image_url === "string"
        ? category.image_url.trim()
        : "";

    return imageUrl || images[category.slug] || images.fashion;
}

