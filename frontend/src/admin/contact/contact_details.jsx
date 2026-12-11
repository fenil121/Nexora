import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
import AdminContactAccess from "./contact_access";
import "./contact_details.css";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

function ContactDetailsContent() {
  const { messageId } = useParams();
  const navigate = useNavigate();
  const { adminApiRequest } = useAuth();
  const [contact, setContact] = useState(null);
  const [reply, setReply] = useState("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isCurrentRequest = true;

    adminApiRequest(`/admin/contact-messages/${messageId}`)
      .then((result) => {
        if (isCurrentRequest) {
          setContact(result);
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Unable to load this contact message.",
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
  }, [adminApiRequest, messageId, reloadKey]);

  const handleReply = useCallback(async (event) => {
    event.preventDefault();
    const replyMessage = reply.trim();

    if (!replyMessage) {
      setError("Enter a reply before sending.");
      return;
    }

    setIsSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const savedReply = await adminApiRequest(
        `/admin/contact-messages/${messageId}/reply`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reply_message: replyMessage }),
        },
      );

      setContact((currentContact) => (
        currentContact
          ? {
              ...currentContact,
              status: "replied",
              replies: [...(currentContact.replies || []), savedReply],
            }
          : currentContact
      ));
      setReply("");
      setSuccessMessage("Reply saved and sent to the customer's email.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to send this reply.",
      );
    } finally {
      setIsSaving(false);
    }
  }, [adminApiRequest, messageId, reply]);

  function retryContact() {
    setIsLoading(true);
    setError("");
    setReloadKey((key) => key + 1);
  }

  return (
    <div className="admin-contact-shell">
      <AdminNavbar />
      <main className="contact-details-page">
        <button
          type="button"
          className="contact-back-btn"
          onClick={() => navigate("/admin/contact-messages")}
        >
          ← Back to Messages
        </button>

        {error && (
          <div className="contact-details-error" role="alert">
            <p>{error}</p>
            {!contact && (
              <button
                type="button"
                className="contact-view-btn"
                onClick={retryContact}
              >
                Try again
              </button>
            )}
          </div>
        )}
        {successMessage && (
          <div className="contact-details-success" role="status">
            {successMessage}
          </div>
        )}

        {isLoading ? (
          <p className="contact-details-state" role="status">
            Loading customer message...
          </p>
        ) : contact ? (
          <>
            <div className="contact-details-header">
              <div>
                <span>MESSAGE DETAILS</span>
                <h1>Customer Inquiry</h1>
                <p>Review the customer message and send a response.</p>
              </div>

              <span
                className={`contact-details-status ${String(contact.status).toLowerCase() === "replied" ? "replied" : ""}`}
              >
                {String(contact.status || "new").charAt(0).toUpperCase()}
                {String(contact.status || "new").slice(1)}
              </span>
            </div>

            <div className="contact-details-grid">
              <div className="contact-original-card">
                <div className="contact-original-header">
                  <h2>Customer Message</h2>
                  <span>#{contact.id}</span>
                </div>

                <div className="contact-customer-info">
                  <div className="contact-avatar">
                    {contact.name?.charAt(0) || "?"}
                  </div>

                  <div>
                    <h3>{contact.name}</h3>
                    <p>{contact.email}</p>
                  </div>
                </div>

                <div className="contact-message-subject">
                  <label>Subject</label>
                  <h3>{contact.subject}</h3>
                </div>

                <div className="contact-message-content">
                  <label>Message</label>
                  <p>{contact.message}</p>
                </div>

                <div className="contact-message-date">
                  Received on: {formatDate(contact.created_at)}
                </div>
              </div>

              <div className="contact-reply-card">
                <h2>Reply to Customer</h2>
                <p>
                  Your reply will be sent to the customer&apos;s registered email.
                </p>

                <div className="contact-reply-email">
                  <span>TO</span>
                  <strong>{contact.email}</strong>
                </div>

                <form onSubmit={handleReply}>
                  <label htmlFor="contact-reply">Your Reply</label>
                  <textarea
                    id="contact-reply"
                    rows="8"
                    placeholder="Write your response here..."
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    maxLength={5000}
                    required
                    disabled={isSaving}
                  />

                  <button
                    type="submit"
                    className="contact-send-reply-btn"
                    disabled={isSaving}
                  >
                    {isSaving ? "Sending..." : "Send Reply →"}
                  </button>
                </form>
              </div>
            </div>

            <div className="contact-history-card">
              <h2>Reply History</h2>

              {Array.isArray(contact.replies) && contact.replies.length > 0 ? (
                contact.replies.map((item) => (
                  <div className="contact-history-item" key={item.id}>
                    <div className="contact-history-icon">↗</div>
                    <div>
                      <strong>Admin Reply</strong>
                      <p>{item.reply_message}</p>
                      <small>{formatDate(item.sent_at)}</small>
                    </div>
                  </div>
                ))
              ) : (
                <p className="contact-no-history">
                  No replies have been sent yet.
                </p>
              )}
            </div>
          </>
        ) : (
          <p className="contact-details-state">
            This contact message is unavailable.
          </p>
        )}
      </main>
    </div>
  );
}

function ContactDetails() {
  const { messageId } = useParams();
  return (
    <AdminContactAccess>
      <ContactDetailsContent key={messageId} />
    </AdminContactAccess>
  );
}

export default ContactDetails;
