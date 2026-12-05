import { BrowserRouter, Routes, Route } from "react-router-dom";

import Landing from "./customer/landing/landing";
import CustomerLogin from "./customer/auth/customer_login";
import CustomerRegister from "./customer/auth/customer_register";
import AdminLogin from "./admin/auth/admin_login";
import { AuthProvider } from "./context/AuthContext";

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/" element={<Landing />} />
                    <Route path="/customer/login" element={<CustomerLogin />} />
                    <Route path="/customer/register" element={<CustomerRegister />} />
                    <Route path="/admin/login" element={<AdminLogin />} />
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;