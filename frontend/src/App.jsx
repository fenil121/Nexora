import { BrowserRouter, Routes, Route } from "react-router-dom";

import Landing from "./customer/landing/landing";
import StoreProducts from "./customer/storefront/products";
import StoreCategories from "./customer/storefront/categories";
import CustomerLogin from "./customer/auth/customer_login";
import CustomerRegister from "./customer/auth/customer_register";
import AdminLogin from "./admin/auth/admin_login";
import AdminDashboard from "./admin/dashboard/dashboard";
import AdminProducts from "./admin/catalog/products";
import AddProduct from "./admin/catalog/add_product";
import AddCategory from "./admin/catalog/add_category";
import { AuthProvider } from "./context/AuthContext";

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/products" element={<StoreProducts />} />
                    <Route path="/categories" element={<StoreCategories />} />
                    <Route path="/categories/:categoryId" element={<StoreCategories />} />
                    <Route path="/customer/login" element={<CustomerLogin />} />
                    <Route path="/customer/register" element={<CustomerRegister />} />
                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route path="/admin/dashboard" element={<AdminDashboard />} />
                    <Route path="/admin/products" element={<AdminProducts />} />
                    <Route path="/admin/products/add" element={<AddProduct />} />
                    <Route path="/admin/products/:productId/edit" element={<AddProduct />} />
                    <Route path="/admin/categories/add" element={<AddCategory />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;