import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "./auth_context";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");
const TOKEN_KEY = "nexora_access_token";
const NAME_KEY = "nexora_user_name";
const ROLE_KEY = "nexora_user_role";

class AuthRequestError extends Error {
    constructor(message, status) {
        super(message);
        this.name = "AuthRequestError";
        this.status = status;
    }
}

function getErrorMessage(detail, fallback) {
    if (Array.isArray(detail)) {
        return detail.map((issue) => issue.msg).join(" ");
    }

    return typeof detail === "string" && detail ? detail : fallback;
}

async function requestJson(path, options = {}) {
    const { responseType, ...requestOptions } = options;
    const response = await fetch(`${API_BASE_URL}${path}`, requestOptions);
    if (response.ok && responseType === "blob") {
        return response.blob();
    }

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
        throw new AuthRequestError(
            getErrorMessage(result.detail, `Request failed (${response.status}).`),
            response.status,
        );
    }

    return result;
}

function clearStoredAuth() {
    for (const storage of [window.localStorage, window.sessionStorage]) {
        storage.removeItem(TOKEN_KEY);
        storage.removeItem(NAME_KEY);
        storage.removeItem(ROLE_KEY);
    }
}

function readStoredAuth() {
    for (const [storageName, storage] of [
        ["local", window.localStorage],
        ["session", window.sessionStorage],
    ]) {
        const token = storage.getItem(TOKEN_KEY);
        if (token) {
            return {
                token,
                storageName,
                role: storage.getItem(ROLE_KEY),
            };
        }
    }

    return null;
}

function storeAuth(token, user, rememberMe) {
    clearStoredAuth();
    const storage = rememberMe ? window.localStorage : window.sessionStorage;
    storage.setItem(TOKEN_KEY, token);
    storage.setItem(NAME_KEY, user.name || "");
    storage.setItem(ROLE_KEY, user.role || "");
}

function isAuthFailure(error) {
    return error instanceof AuthRequestError && (error.status === 401 || error.status === 403);
}

async function requestCurrentUser(token) {
    return requestJson("/auth/me", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
        credentials: "include",
    });
}

async function requestRefresh() {
    return requestJson("/auth/refresh", {
        method: "POST",
        credentials: "include",
    });
}

async function clearServerRefreshSession() {
    try {
        await requestJson("/auth/logout", {
            method: "POST",
            credentials: "include",
        });
        return "";
    } catch (error) {
        const detail = error instanceof Error ? ` ${error.message}` : "";
        return `Could not confirm server logout.${detail}`;
    }
}

export function AuthProvider({ children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const bootstrapStarted = useRef(false);
    const [user, setUser] = useState(null);
    const [status, setStatus] = useState("checking");
    const [authError, setAuthError] = useState("");

    const clearAuthError = useCallback(() => setAuthError(""), []);

    const updateUser = useCallback((updatedUser) => {
        setUser(updatedUser);
        for (const storage of [window.localStorage, window.sessionStorage]) {
            if (storage.getItem(TOKEN_KEY)) {
                storage.setItem(NAME_KEY, updatedUser.name || "");
            }
        }
    }, []);

    const login = useCallback(async (credentials, expectedRole, rememberMe) => {
        setAuthError("");
        const result = await requestJson("/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({
                ...credentials,
                remember_me: rememberMe,
                expected_role: expectedRole,
            }),
        });

        if (!result.access_token || !result.user?.role) {
            throw new Error("The API returned incomplete login information.");
        }
        if (result.user.role !== expectedRole) {
            await clearServerRefreshSession();
            throw new Error(`This account cannot sign in as ${expectedRole}.`);
        }

        storeAuth(result.access_token, result.user, rememberMe);
        setUser(result.user);
        setStatus("authenticated");
        return result.user;
    }, []);

    const logout = useCallback(async () => {
        let logoutError = "";
        try {
            await requestJson("/auth/logout", {
                method: "POST",
                credentials: "include",
            });
        } catch (error) {
            const detail = error instanceof Error ? ` ${error.message}` : "";
            logoutError = `Local login data was cleared, but the server could not confirm logout.${detail}`;
        }

        const loginPath = user?.role === "admin" ? "/admin/login" : "/customer/login";
        clearStoredAuth();
        setUser(null);
        setStatus("unauthenticated");
        setAuthError(logoutError);
        navigate(loginPath, { replace: true });
    }, [navigate, user]);

    const authenticatedApiRequest = useCallback(async (path, options, expectedRole) => {
        const requestWithToken = (token) => requestJson(path, {
            ...options,
            headers: {
                ...options.headers,
                Authorization: `Bearer ${token}`,
            },
        });
        const storedAuth = readStoredAuth();

        if (!storedAuth?.token) {
            throw new AuthRequestError("Your authenticated session is missing.", 401);
        }

        try {
            return await requestWithToken(storedAuth.token);
        } catch (error) {
            if (!(error instanceof AuthRequestError) || error.status !== 401) {
                throw error;
            }
        }

        try {
            const refreshed = await requestRefresh();
            if (!refreshed.access_token) {
                throw new Error("The API returned incomplete refresh information.");
            }
            const currentUser = await requestCurrentUser(refreshed.access_token);

            if (currentUser.role !== expectedRole) {
                throw new AuthRequestError(
                    `${expectedRole === "admin" ? "Admin" : "Customer"} access required.`,
                    403,
                );
            }

            storeAuth(refreshed.access_token, currentUser, refreshed.remember_me);
            setUser(currentUser);
            setStatus("authenticated");
            return await requestWithToken(refreshed.access_token);
        } catch (error) {
            if (isAuthFailure(error)) {
                await clearServerRefreshSession();
                clearStoredAuth();
                setUser(null);
                setStatus("unauthenticated");
                setAuthError("Your session expired. Please sign in again.");
            }
            throw error;
        }
    }, []);

    const adminApiRequest = useCallback(
        (path, options = {}) => authenticatedApiRequest(path, options, "admin"),
        [authenticatedApiRequest],
    );
    const customerApiRequest = useCallback(
        (path, options = {}) => authenticatedApiRequest(path, options, "customer"),
        [authenticatedApiRequest],
    );

    const loadAdminDashboard = useCallback(
        () => adminApiRequest("/admin/dashboard"),
        [adminApiRequest],
    );

    useEffect(() => {
        if (bootstrapStarted.current) {
            return;
        }
        bootstrapStarted.current = true;

        async function restoreAuthentication() {
            const storedAuth = readStoredAuth();
            const roleFromRoute = location.pathname.startsWith("/admin")
                ? "admin"
                : "customer";

            try {
                let token = storedAuth?.token;
                let storageName = storedAuth?.storageName;
                let currentUser;

                if (token) {
                    try {
                        currentUser = await requestCurrentUser(token);
                    } catch (error) {
                        if (!isAuthFailure(error)) {
                            throw error;
                        }
                        const refreshed = await requestRefresh();
                        token = refreshed.access_token;
                        storageName = refreshed.remember_me ? "local" : "session";
                        currentUser = await requestCurrentUser(token);
                    }
                } else {
                    const refreshed = await requestRefresh();
                    token = refreshed.access_token;
                    storageName = refreshed.remember_me ? "local" : "session";
                    currentUser = await requestCurrentUser(token);
                }

                if (!token || !currentUser?.role) {
                    throw new Error("The API returned incomplete authentication information.");
                }

                storeAuth(token, currentUser, storageName === "local");
                setUser(currentUser);
                setStatus("authenticated");
                setAuthError("");
                if (location.pathname === "/customer/login" || location.pathname === "/admin/login") {
                    navigate(
                        location.pathname === "/admin/login" && currentUser.role === "admin"
                            ? "/admin/dashboard"
                            : "/",
                        { replace: true },
                    );
                }
            } catch (error) {
                if (isAuthFailure(error)) {
                    const serverLogoutError = await clearServerRefreshSession();
                    clearStoredAuth();
                    setUser(null);
                    setStatus("unauthenticated");
                    setAuthError(storedAuth?.token
                        ? serverLogoutError || "Your session expired. Please sign in again."
                        : "");

                    if (storedAuth?.token) {
                        const loginPath = (storedAuth.role || roleFromRoute) === "admin"
                            ? "/admin/login"
                            : "/customer/login";
                        navigate(loginPath, { replace: true });
                    }
                    return;
                }

                setStatus("unavailable");
                setAuthError(
                    error instanceof TypeError
                        ? "Unable to verify your session because the API cannot be reached."
                        : error instanceof Error
                            ? error.message
                            : "Unable to verify your session.",
                );
            }
        }

        restoreAuthentication();
    }, [location.pathname, navigate]);

    const value = useMemo(() => ({
        user,
        status,
        isLoading: status === "checking",
        authError,
        clearAuthError,
        login,
        logout,
        updateUser,
        adminApiRequest,
        customerApiRequest,
        loadAdminDashboard,
    }), [
        user,
        status,
        authError,
        clearAuthError,
        login,
        logout,
        updateUser,
        adminApiRequest,
        customerApiRequest,
        loadAdminDashboard,
    ]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
