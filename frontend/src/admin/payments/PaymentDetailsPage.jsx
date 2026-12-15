import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download, RefreshCw } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { downloadFile } from "../../services/download_file";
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

function PaymentDetailsPage() {
    const { orderId } = useParams();
    const { adminApiRequest } = useAuth();
    const [payment, setPayment] = useState(null);
    const [receipt, setReceipt] = useState(null);
    const [error, setError] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isDownloading, setIsDownloading] = useState(false);

    const loadPayment = useCallback(async () => {
        setIsLoading(true);
        setError("");
        try {
            const details = await adminApiRequest(`/admin/payments/${orderId}`);
            setPayment(details);
            setReceipt(details.payment_status === "paid"
                ? await adminApiRequest(`/admin/payments/${orderId}/receipt`)
                : null);
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Unable to load payment details.");
        } finally {
            setIsLoading(false);
        }
    }, [adminApiRequest, orderId]);

    useEffect(() => {
        loadPayment();
    }, [loadPayment]);

    async function downloadReceipt() {
        if (!payment) return;
        setIsDownloading(true);
        setError("");
        try {
            const file = await adminApiRequest(
                `/admin/payments/${orderId}/receipt/pdf`,
                { responseType: "blob" },
            );
            downloadFile(file, `Nexora_Receipt_${payment.order_number}.pdf`);
        } catch (requestError) {
            setError(requestError instanceof Error
                ? requestError.message
                : "Unable to download this receipt.");
        } finally {
            setIsDownloading(false);
        }
    }

    return (
        <div className="admin-payments-page">
            <AdminNavbar />
            <main className="admin-payments-content">
                <div className="admin-payments-breadcrumb">
                    <Link to="/admin/dashboard">Dashboard</Link>
                    <span aria-hidden="true">/</span>
                    <Link to="/admin/payments">Payments</Link>
                    <span aria-hidden="true">/</span>
                    <strong>Details</strong>
                </div>

                <header className="admin-payment-details-heading">
                    <div>
                        <span>PAYMENT DETAILS</span>
                        <h1>{payment?.order_number || "Payment details"}</h1>
                    </div>
                    <Link className="admin-payment-back-link" to="/admin/payments">
                        <AppIcon icon={ArrowLeft} size={14} /> Back to payments
                    </Link>
                </header>

                {error && (
                    <div className="admin-payments-error" role="alert">
                        <p>{error}</p>
                        <button type="button" onClick={loadPayment}>
                            <AppIcon icon={RefreshCw} size={14} /> Try again
                        </button>
                    </div>
                )}

                {isLoading ? (
                    <p className="admin-payments-state" role="status">Loading payment details...</p>
                ) : payment ? (
                    <section className="admin-payments-panel admin-payment-details">
                        <header>
                            <div>
                                <span>ORDER {payment.order_id}</span>
                                <h2>{payment.order_number}</h2>
                            </div>
                            {receipt && (
                                <button type="button" disabled={isDownloading} onClick={downloadReceipt}>
                                    <AppIcon icon={Download} size={14} />
                                    {isDownloading ? "Preparing..." : "Download receipt"}
                                </button>
                            )}
                        </header>
                        <dl>
                            <div><dt>Payment status</dt><dd>{formatStatus(payment.payment_status)}</dd></div>
                            <div><dt>Payment method</dt><dd>{formatStatus(payment.payment_method)}</dd></div>
                            <div><dt>Order status</dt><dd>{formatStatus(payment.order_status)}</dd></div>
                            <div><dt>Customer ID</dt><dd>{payment.customer_id}</dd></div>
                            <div><dt>Created</dt><dd>{formatDate(payment.created_at)}</dd></div>
                            <div><dt>Updated</dt><dd>{formatDate(payment.updated_at)}</dd></div>
                            <div><dt>Subtotal</dt><dd>{formatPrice(payment.subtotal)}</dd></div>
                            <div><dt>Shipping</dt><dd>{formatPrice(payment.shipping_charge)}</dd></div>
                            <div><dt>COD handling</dt><dd>{formatPrice(payment.cod_handling_charge)}</dd></div>
                            <div><dt>Discount</dt><dd>{formatPrice(payment.discount)}</dd></div>
                            <div><dt>Total</dt><dd>{formatPrice(payment.total_amount)}</dd></div>
                        </dl>
                        {receipt && (
                            <div className="admin-payment-receipt">
                                <h3>Receipt {receipt.receipt_number}</h3>
                                <p>{receipt.customer.name} · {receipt.customer.email || "No email"}</p>
                                <p>{receipt.customer.phone} · {receipt.products.length} product line(s)</p>
                            </div>
                        )}
                    </section>
                ) : null}
            </main>
        </div>
    );
}

export default PaymentDetailsPage;
