
import axios from "axios";

// FastAPI Backend Connection
const API = axios.create({
    baseURL: "http://127.0.0.1:8000",
});

// Customer Registration
export const registerCustomer = async (userData) => {
    const response = await API.post("/auth/register", userData);

    return response.data;
};

// Customer Login
export const loginCustomer = async (userData) => {
    const response = await API.post("/auth/login", userData);

    return response.data;
};

// Get Current Logged-in User
export const getCurrentUser = async (token) => {
    const response = await API.get("/auth/me", {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    return response.data;
};
