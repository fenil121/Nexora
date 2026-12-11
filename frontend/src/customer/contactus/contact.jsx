
import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/Navbar/Navbar";
import { useAuth } from "../../context/auth_context";
import "./contact.css";

const Contact = () => {
  const { customerApiRequest, isLoading, status, user } = useAuth();
  const [formData, setFormData] = useState({
    subject: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const isCustomer = status === "authenticated" && user?.role === "customer";

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setSuccessMessage("");
    setErrorMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMessage("");
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await customerApiRequest("/contact/submit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });
      setFormData({ subject: "", message: "" });
      setSuccessMessage("Your message has been submitted successfully!");
    } catch (error) {
      setErrorMessage(
        error instanceof TypeError
          ? "Unable to reach the server. Please try again."
          : error instanceof Error
            ? error.message
            : "Unable to submit your message. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="contact-page">
      <Navbar />
      <section className="contact-hero">
        <span className="contact-tag">WE ARE HERE FOR YOU</span>
        <h1>Get in Touch</h1>
        <p>
          Have a question or need assistance?
          We'd love to hear from you.
        </p>
      </section>

      <div className="contact-container">
        <div className="contact-info">
          <h2>Let's Talk</h2>
          <p>
            Your experience matters to us.
            Send us your questions and our team
            will get back to you.
          </p>

          <div className="contact-info-item">
            <span className="contact-icon">✉</span>
            <div>
              <h4>Email Support</h4>
              <p>Our support team is here to help.</p>
            </div>
          </div>

          <div className="contact-info-item">
            <span className="contact-icon">♡</span>
            <div>
              <h4>Customer Care</h4>
              <p>We value every customer.</p>
            </div>
          </div>

          <div className="contact-info-item">
            <span className="contact-icon">✦</span>
            <div>
              <h4>Quick Assistance</h4>
              <p>We aim to respond as soon as possible.</p>
            </div>
          </div>
        </div>

        <div className="contact-form-card">
          <h2>Send Us a Message</h2>
          <p className="contact-form-subtitle">
            Fill in the details below.
          </p>

          {successMessage && (
            <div className="contact-success" role="status">
              {successMessage}
            </div>
          )}

          {errorMessage && (
            <div className="contact-error" role="alert">
              {errorMessage}
            </div>
          )}

          {!isLoading && !isCustomer && (
            <div className="contact-form-notice">
              Sign in with a customer account to send us a message.{" "}
              <Link
                to="/customer/login"
                state={{ from: { pathname: "/contactus" } }}
              >
                Sign in
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <label htmlFor="contact-name">Full Name</label>
            <input
              type="text"
              placeholder="Your name"
              id="contact-name"
              disabled
              value={user?.name || ""}
            />

            <label htmlFor="contact-email">Email Address</label>
            <input
              type="email"
              placeholder="Your registered email"
              id="contact-email"
              disabled
              value={user?.email || ""}
            />

            <label htmlFor="contact-subject">Subject</label>
            <input
              type="text"
              id="contact-subject"
              name="subject"
              placeholder="Enter message subject"
              value={formData.subject}
              onChange={handleChange}
              required
              minLength={3}
              maxLength={200}
              disabled={!isCustomer || isSubmitting}
            />

            <label htmlFor="contact-message">Your Message</label>
            <textarea
              id="contact-message"
              name="message"
              placeholder="Write your message here..."
              rows="6"
              value={formData.message}
              onChange={handleChange}
              required
              minLength={10}
              maxLength={5000}
              disabled={!isCustomer || isSubmitting}
            />

            <button
              type="submit"
              className="contact-submit-btn"
              disabled={!isCustomer || isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit Message"} <span>→</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Contact;
