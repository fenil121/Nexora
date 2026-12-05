import { BrowserRouter, Routes, Route } from "react-router-dom";

import Landing from "./customer/landing/landing";
import CustomerLogin from "./customer/auth/customer_login";
import CustomerRegister from "./customer/auth/customer_register";

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/customer/login" element={<CustomerLogin />} />
                <Route path="/customer/register" element={<CustomerRegister/>}/>
            </Routes>
        </BrowserRouter>
    );
}

export default App;