
import { useEffect, useState } from "react";
import {
    getStorefrontCategories,
    getStorefrontProductsByPrice,
    getStorefrontProductsBySort,
} from "../../services/storefront_service";

export function useCatalogData(
    minPrice = "",
    maxPrice = "",
    sortBy = "featured"
) {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        const productRequest = sortBy && sortBy !== "featured"
            ? getStorefrontProductsBySort(sortBy)
            : getStorefrontProductsByPrice({
                minPrice,
                maxPrice,
                page: 1,
                limit: 20,
            });

        Promise.all([
            productRequest,
            getStorefrontCategories(),
        ])
            .then(([productResults, categoryResults]) => {
                if (isCurrentRequest) {
                    setProducts(productResults);
                    setCategories(categoryResults);
                    setError("");
                }
            })
            .catch((requestError) => {
                if (isCurrentRequest) {
                    setError(
                        requestError instanceof Error
                            ? requestError.message
                            : "Unable to load the store catalog."
                    );
                }
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setIsLoading(false);
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [minPrice, maxPrice, sortBy, reloadKey]);

    function retry() {
        setError("");
        setIsLoading(true);
        setReloadKey((key) => key + 1);
    }

    return {
        categories,
        error,
        isLoading,
        products,
        retry,
    };
}
