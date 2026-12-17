
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

import Landing from "./customer/landing/landing";
import StoreProducts from "./customer/storefront/products";
import StoreCategories from "./customer/storefront/categories";
import ProductDetails from "./customer/storefront/product_details";
import {
    AddressBookPage,
    CartPage,
    CheckoutPage,
    OrderDetailsPage,
    OrdersPage,
    ProfilePage,
    SettingsPage,
} from "./customer/Account";
import CustomerLogin from "./customer/auth/customer_login";
import CustomerForgotPassword from "./customer/auth/customer_forgot_password";
import CustomerRegister from "./customer/auth/customer_register";
import AdminLogin from "./admin/auth/admin_login";
import AdminDashboard from "./admin/dashboard/dashboard";
import { AdminOrderDetailsPage, AdminOrdersPage } from "./admin/orders/orders";
import AdminPaymentsPage from "./admin/payments/payments";
import PaymentDetailsPage from "./admin/payments/PaymentDetailsPage";
import AdminProducts from "./admin/catalog/products";
import AddProduct from "./admin/catalog/add_product";
import AddCategory from "./admin/catalog/add_category";
import AdminReviews from "./admin/reviews/reviews";

import { AuthProvider } from "./context/AuthContext";
import { useAuth } from "./context/auth_context";

import About from "./customer/aboutus/about";
import Contact from "./customer/contactus/contact";
import ContactMessages from "./admin/contact/contact_messages";
import ContactDetails from "./admin/contact/contact_details";
import WishlistPage from "./customer/wishlist/Wishlist";
import PasswordVerificationPage from "./customer/account/PasswordVerificationPage";
import NewEmailPage from "./customer/account/NewEmailPage";
import EmailOTPVerificationPage from "./customer/account/EmailOTPVerificationPage";



function CustomerOnly({ children }) {
    const location = useLocation();
    const { isLoading, status, user } = useAuth();

    if (isLoading) {
        return <main className="storefront-catalog-state" role="status">Checking your account...</main>;
    }

    if (status !== "authenticated") {
        return <Navigate to="/customer/login" replace state={{ from: location }} />;
    }

    if (user?.role !== "customer") {
        return <Navigate to="/admin/dashboard" replace />;
    }

    return children;
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/products" element={<StoreProducts />} />
                    <Route path="/products/:productId" element={<ProductDetails />} />
                    <Route path="/categories" element={<StoreCategories />} />
                    <Route path="/categories/:categoryId" element={<StoreCategories />} />

                    <Route path="/customer/login" element={<CustomerLogin />} />
                    <Route path="/customer/forgot-password" element={<CustomerForgotPassword />} />
                    <Route path="/customer/about" element={<About />} />
                    <Route path="/contactus" element={<Contact />} />
                    <Route path="/customer/register" element={<CustomerRegister />} />

                    <Route path="/cart" element={<CustomerOnly><CartPage /></CustomerOnly>} />
                    <Route path="/checkout" element={<CustomerOnly><CheckoutPage /></CustomerOnly>} />
                    <Route path="/account" element={<CustomerOnly><ProfilePage /></CustomerOnly>} />
                    <Route path="/account/settings" element={<CustomerOnly><SettingsPage /></CustomerOnly>} />
                    <Route path="/account/addresses" element={<CustomerOnly><AddressBookPage /></CustomerOnly>} />
                    <Route path="/account/orders" element={<CustomerOnly><OrdersPage /></CustomerOnly>} />
                    <Route path="/account/orders/:orderId" element={<CustomerOnly><OrderDetailsPage /></CustomerOnly>} />

                    <Route path="/admin/login" element={<AdminLogin />} />
                    <Route path="/admin/dashboard" element={<AdminDashboard />} />
                    <Route path="/admin/orders" element={<AdminOrdersPage />} />
                    <Route path="/admin/orders/:orderId" element={<AdminOrderDetailsPage />} />
                    <Route path="/admin/payments" element={<AdminPaymentsPage />} />
                    <Route path="/admin/payments/:orderId" element={<PaymentDetailsPage />} />
                    <Route path="/admin/contact-messages" element={<ContactMessages />} />
                    <Route path="/admin/contact-messages/:messageId" element={<ContactDetails />} />
                    <Route path="/admin/products" element={<AdminProducts />} />
                    <Route path="/admin/products/add" element={<AddProduct />} />
                    <Route path="/admin/products/:productId/edit" element={<AddProduct />} />
                    <Route path="/admin/categories/add" element={<AddCategory />} />
                    <Route path="/admin/reviews" element={<AdminReviews />} />
                    <Route path="/wishlist" element={<WishlistPage />} />
                    <Route path="/account/settings/change-email/password"element={<PasswordVerificationPage />}/>
                    <Route path="/account/settings/change-email/new-email" element={<NewEmailPage />}/>
                    <Route path="/account/settings/change-email/email-otp"element={<EmailOTPVerificationPage />}/>
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
