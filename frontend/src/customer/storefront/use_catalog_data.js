import { useEffect, useState } from "react";
import {
    getStorefrontCategories,
    getStorefrontProducts,
} from "../../services/storefront_service";

export function useCatalogData() {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let isCurrentRequest = true;

        Promise.all([getStorefrontProducts(), getStorefrontCategories()])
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
                            : "Unable to load the store catalog.",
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
    }, [reloadKey]);

    function retry() {
        setError("");
        setIsLoading(true);
        setReloadKey((key) => key + 1);
    }

    return { categories, error, isLoading, products, retry };
}
