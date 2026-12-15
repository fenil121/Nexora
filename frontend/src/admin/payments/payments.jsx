import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CreditCard, RefreshCw } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import AdminNavbar from "../navbar/navbar";
import "./payments.css";

function formatPrice(value) {
    const amount = Number(value);
    return Number.isFinite(amount)
        ? new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(amount)
        : "—";
}

function formatStatus(value = "") {
    return value
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function AdminPaymentsPage() {
    const { adminApiRequest } = useAuth();
    const [payments, setPayments] = useState([]);
    const [summary, setSummary] = useState(null);
    const [paymentMethod, setPaymentMethod] = useState("");
    const [paymentStatus, setPaymentStatus] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);

    const loadPayments = useCallback(async () => {
        setIsLoading(true);
        setError("");
        const paymentParams = new URLSearchParams();
        if (paymentMethod) paymentParams.set("payment_method", paymentMethod);
        if (paymentStatus) paymentParams.set("payment_status", paymentStatus);
        const summaryParams = new URLSearchParams();
        if (startDate) summaryParams.set("start_date", startDate);
        if (endDate) summaryParams.set("end_date", endDate);

        try {
            const [paymentResults, summaryResult] = await Promise.all([
                adminApiRequest(`/admin/payments?${paymentParams.toString()}`),
                adminApiRequest(`/admin/payment-summary?${summaryParams.toString()}`),
            ]);
            setPayments(paymentResults);
            setSummary(summaryResult);
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Unable to load payment information.");
        } finally {
            setIsLoading(false);
        }
    }, [adminApiRequest, endDate, paymentMethod, paymentStatus, startDate]);

    useEffect(() => {
        loadPayments();
    }, [loadPayments, reloadKey]);

    return (
        <div className="admin-payments-page">
            <AdminNavbar />
            <main className="admin-payments-content">
                <div className="admin-payments-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Payments</strong>
                </div>
                <header className="admin-payments-heading">
                    <div>
                        <span>STORE OPERATIONS</span>
                        <h1>Payments</h1>
                        <p>Review payment status, summaries, and paid receipts.</p>
                    </div>
                    <AppIcon icon={CreditCard} size={24} />
                </header>

                {error && (
                    <div className="admin-payments-error" role="alert">
                        <p>{error}</p>
                        <button
                            type="button"
                            onClick={() => setReloadKey((key) => key + 1)}
                        >
                            <AppIcon icon={RefreshCw} size={14} /> Try again
                        </button>
                    </div>
                )}

                <section className="admin-payment-summary" aria-label="Payment summary">
                    <article><span>Total orders</span><strong>{summary?.total_orders ?? "—"}</strong></article>
                    <article><span>Paid orders</span><strong>{summary?.paid_orders ?? "—"}</strong></article>
                    <article><span>Pending amount</span><strong>{formatPrice(summary?.pending_amount)}</strong></article>
                    <article><span>Paid amount</span><strong>{formatPrice(summary?.total_paid_amount)}</strong></article>
                    <article><span>Online paid</span><strong>{formatPrice(summary?.online_paid_amount)}</strong></article>
                </section>

                <section className="admin-payments-panel">
                    <div className="admin-payments-filters">
                        <label>
                            <span>Payment method</span>
                            <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                                <option value="">All methods</option>
                                <option value="cod">Cash on delivery</option>
                                <option value="online">Online</option>
                            </select>
                        </label>
                        <label>
                            <span>Payment status</span>
                            <select value={paymentStatus} onChange={(event) => setPaymentStatus(event.target.value)}>
                                <option value="">All statuses</option>
                                <option value="pending">Pending</option>
                                <option value="paid">Paid</option>
                            </select>
                        </label>
                        <label>
                            <span>From</span>
                            <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
                        </label>
                        <label>
                            <span>To</span>
                            <input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
                        </label>
                    </div>

                    {isLoading ? (
                        <p className="admin-payments-state" role="status">Loading payments...</p>
                    ) : error ? null : payments.length ? (
                        <div className="admin-payments-table-wrap">
                            <table className="admin-payments-table">
                                <thead>
                                    <tr>
                                        <th>Order</th>
                                        <th>Method</th>
                                        <th>Status</th>
                                        <th>Total</th>
                                        <th>Date</th>
                                        <th>Details</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {payments.map((payment) => (
                                        <tr key={payment.order_id}>
                                            <td><strong>{payment.order_number}</strong></td>
                                            <td>{formatStatus(payment.payment_method)}</td>
                                            <td><span className="admin-payment-status">{formatStatus(payment.payment_status)}</span></td>
                                            <td>{formatPrice(payment.total_amount)}</td>
                                            <td>{formatDate(payment.created_at)}</td>
                                            <td>
                                                <Link to={`/admin/payments/${payment.order_id}`}>
                                                    View <AppIcon icon={ArrowRight} size={13} />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="admin-payments-state">No payments match these filters.</p>
                    )}
                </section>
            </main>
        </div>
    );
}

export default AdminPaymentsPage;
