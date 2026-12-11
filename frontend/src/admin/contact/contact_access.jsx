import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/auth_context";

function AdminContactAccess({ children }) {
  const navigate = useNavigate();
  const { isLoading, status, user } = useAuth();

  useEffect(() => {
    if (isLoading) {
      return;
    }
    if (status === "unauthenticated") {
      navigate("/admin/login", { replace: true });
    } else if (status === "authenticated" && user?.role !== "admin") {
      navigate("/", { replace: true });
    }
  }, [isLoading, navigate, status, user]);

  if (isLoading || (status === "authenticated" && user?.role !== "admin")) {
    return (
      <main className="admin-contact-access" role="status">
        Checking administrator access...
      </main>
    );
  }

  if (status !== "authenticated") {
    return (
      <main className="admin-contact-access">
        <h1>Contact messages unavailable</h1>
        <p>Sign in as an administrator to manage customer messages.</p>
        <Link to="/admin/login">Admin sign in</Link>
      </main>
    );
  }

  return children;
}

export default AdminContactAccess;
