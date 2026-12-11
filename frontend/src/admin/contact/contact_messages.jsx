import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
import AdminContactAccess from "./contact_access";
import "./contact_messages.css";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

function formatStatus(value) {
  const status = String(value || "new").toLowerCase();
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function ContactMessagesContent() {
  const { adminApiRequest } = useAuth();
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCurrentRequest = true;

    adminApiRequest("/admin/contact-messages")
      .then((result) => {
        if (!Array.isArray(result)) {
          throw new Error("The API returned an invalid contact message list.");
        }
        if (isCurrentRequest) {
          setMessages(result);
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load contact messages.",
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
  }, [adminApiRequest, reloadKey]);

  function reloadMessages() {
    setIsLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  }

  return (
    <div className="admin-contact-shell">
      <AdminNavbar />
      <main className="admin-contact-page">
        <div className="admin-contact-header">
          <div>
            <span>SUPPORT MANAGEMENT</span>
            <h1>Contact Messages</h1>
            <p>Manage customer questions and inquiries.</p>
          </div>

          <div className="admin-contact-count">
            <h2>{isLoading ? "—" : messages.length}</h2>
            <span>Total Messages</span>
          </div>
        </div>

        <div className="admin-contact-toolbar">
          <button
            type="button"
            className="contact-view-btn"
            onClick={reloadMessages}
            disabled={isLoading}
          >
            {isLoading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {error && (
          <div className="admin-contact-error" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="contact-view-btn"
              onClick={reloadMessages}
            >
              Try again
            </button>
          </div>
        )}

        <div className="admin-contact-table-card">
          <div className="admin-contact-table-title">
            <h2>Customer Inquiries</h2>
            <span>{messages.length} Messages</span>
          </div>

          <div className="admin-contact-table-wrapper">
            <table className="admin-contact-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan="5" className="contact-empty" role="status">
                      Loading contact messages...
                    </td>
                  </tr>
                ) : messages.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="contact-empty">
                      {error ? "Messages could not be loaded." : "No contact messages found."}
                    </td>
                  </tr>
                ) : (
                  messages.map((item) => {
                    const status = String(item.status || "new").toLowerCase();
                    return (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.name}</strong>
                          <small>{item.email}</small>
                        </td>
                        <td>
                          <strong>{item.subject}</strong>
                          <small>{item.message}</small>
                        </td>
                        <td>{formatDate(item.created_at)}</td>
                        <td>
                          <span
                            className={`contact-status ${status === "replied" ? "replied" : "new"}`}
                          >
                            {formatStatus(status)}
                          </span>
                        </td>
                        <td>
                          <Link
                            className="contact-view-btn"
                            to={`/admin/contact-messages/${item.id}`}
                          >
                            View Details →
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}

function ContactMessages() {
  return (
    <AdminContactAccess>
      <ContactMessagesContent />
    </AdminContactAccess>
  );
}

export default ContactMessages;
