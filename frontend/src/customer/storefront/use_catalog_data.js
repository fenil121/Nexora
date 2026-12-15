
import { useEffect, useState } from "react";
import {
    getStorefrontCategories,
    getStorefrontProductsPaginated,
} from "../../services/storefront_service";

export function useCatalogData(
    minPrice = "",
    maxPrice = "",
    sortBy = "featured",
    page = 1,
    search = "",
    categoryId = null,
) {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [productsErrorState, setProductsErrorState] = useState({
        requestKey: null,
        message: "",
    });
    const [categoriesError, setCategoriesError] = useState("");
    const [totalProducts, setTotalProducts] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [debouncedSearch, setDebouncedSearch] = useState(search);
    const [reloadKey, setReloadKey] = useState(0);
    const requestKey = JSON.stringify([
        categoryId,
        debouncedSearch,
        maxPrice,
        minPrice,
        page,
        reloadKey,
        sortBy,
    ]);
    const [completedRequestKey, setCompletedRequestKey] = useState(null);
    const isLoading = completedRequestKey !== requestKey;
    const productsError = productsErrorState.requestKey === requestKey
        ? productsErrorState.message
        : "";

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedSearch(search), 250);
        return () => window.clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        let isCurrentRequest = true;

        getStorefrontCategories()
            .then((categoryResults) => {
                if (isCurrentRequest) {
                    setCategories(categoryResults);
                    setCategoriesError("");
                }
            })
            .catch((requestError) => {
                if (isCurrentRequest) {
                    setCategoriesError(
                        requestError instanceof Error
                            ? requestError.message
                            : "Unable to load store categories."
                    );
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [reloadKey]);

    useEffect(() => {
        let isCurrentRequest = true;

        getStorefrontProductsPaginated({
            minPrice,
            maxPrice,
            sortBy,
            page,
            limit: 10,
            search: debouncedSearch,
            categoryId,
        })
            .then((result) => {
                if (isCurrentRequest) {
                    setProducts(result.items);
                    setTotalProducts(result.total);
                    setTotalPages(result.total_pages);
                }
            })
            .catch((requestError) => {
                if (isCurrentRequest) {
                    setProductsErrorState({
                        requestKey,
                        message: requestError instanceof Error
                            ? requestError.message
                            : "Unable to load the store catalog.",
                    });
                }
            })
            .finally(() => {
                if (isCurrentRequest) {
                    setCompletedRequestKey(requestKey);
                }
            });

        return () => {
            isCurrentRequest = false;
        };
    }, [categoryId, debouncedSearch, maxPrice, minPrice, page, reloadKey, requestKey, sortBy]);

    function retry() {
        setCategoriesError("");
        setReloadKey((key) => key + 1);
    }

    return {
        categories,
        error: productsError || categoriesError,
        isLoading,
        products,
        totalPages,
        totalProducts,
        retry,
    };
}
