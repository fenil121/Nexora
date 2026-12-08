export function formatPrice(value) {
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
    const path = [category.name];
    const visited = new Set([category.id]);
    let current = category;

    while (current.parent_id !== null) {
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
    const hasSubcategories = categories.some(
        (item) => item.parent_id === category.id,
    );

    return hasSubcategories
        ? `/categories/${category.id}`
        : `/products?category=${category.id}`;
}

export function getCategoryImage(category) {
    const images = {
        fashion: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=700",
        electronics: "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=700",
        accessories: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=700",
    };

    return category.image_url || images[category.slug] || images.fashion;
}
