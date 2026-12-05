import CustomerLogin from "../../customer/auth/customer_login";

function AdminLogin() {
    return <CustomerLogin expectedRole="admin" />;
}

export default AdminLogin;
