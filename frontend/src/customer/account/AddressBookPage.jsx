import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { CustomerLayout, AccountLinks, RequestError, addressFields, emptyAddress } from "./AccountShared";


function AddressBookPage() {
    const { customerApiRequest } = useAuth();
    const [addresses, setAddresses] = useState([]);
    const [form, setForm] = useState(emptyAddress);
    const [editingId, setEditingId] = useState(null);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);

    const loadAddresses = useCallback(async () => {
        try {
            setAddresses(await customerApiRequest("/address/"));
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load addresses.");
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadAddresses();
    }, [loadAddresses]);

    function retryAddresses() {
        setIsLoading(true);
        setError("");
        loadAddresses();
    }

    function editAddress(address) {
        setEditingId(address.id);
        setForm({
            ...address,
            landmark: address.landmark || "",
        });
        setMessage("");
        setError("");
    }

    function resetForm() {
        setEditingId(null);
        setForm(emptyAddress);
    }

    async function saveAddress(event) {
        event.preventDefault();
        setIsSaving(true);
        setError("");
        setMessage("");
        const requestBody = {
            ...form,
            landmark: form.landmark || null,
        };

        try {
            await customerApiRequest(
                editingId ? `/address/update/${editingId}` : "/address/add",
                {
                    method: editingId ? "PUT" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(requestBody),
                },
            );
            resetForm();
            setMessage(editingId ? "Address updated." : "Address added.");
            await loadAddresses();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to save this address.");
        } finally {
            setIsSaving(false);
        }
    }

    async function deleteAddress(address) {
        if (!window.confirm(`Delete the address for ${address.full_name}?`)) {
            return;
        }

        setError("");
        setMessage("");
        try {
            await customerApiRequest(`/address/delete/${address.id}`, { method: "DELETE" });
            if (editingId === address.id) {
                resetForm();
            }
            setMessage("Address deleted.");
            await loadAddresses();
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to delete this address.");
        }
    }

    return (
        <CustomerLayout title="Your addresses">
            <AccountLinks />
            <RequestError message={error} onRetry={retryAddresses} />
            {message && <p className="customer-account-success" role="status">{message}</p>}
            <div className="customer-account-columns">
                <section className="customer-account-panel">
                    <div className="customer-panel-heading">
                        <h2>Saved addresses</h2>
                        <span>{addresses.length}</span>
                    </div>
                    {isLoading ? (
                        <p className="customer-account-state" role="status">Loading addresses...</p>
                    ) : addresses.length ? (
                        <div className="customer-address-list">
                            {addresses.map((address) => (
                                <article className="customer-address-card" key={address.id}>
                                    <div>
                                        <strong>{address.full_name}</strong>
                                        {address.is_default && <span className="customer-default-badge">Default</span>}
                                    </div>
                                    <p>{address.house_number}, {address.street}{address.landmark ? `, ${address.landmark}` : ""}</p>
                                    <p>{address.city}, {address.state} {address.pincode}, {address.country}</p>
                                    <p>{address.phone_number}</p>
                                    <div className="customer-inline-actions">
                                        <button type="button" className="icon-text" onClick={() => editAddress(address)}>
                                            <AppIcon icon={Pencil} size={13} /> Edit
                                        </button>
                                        <button type="button" className="icon-text" onClick={() => deleteAddress(address)}>
                                            <AppIcon icon={Trash2} size={13} /> Delete
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : error ? null : (
                        <p className="customer-account-state">No saved addresses yet.</p>
                    )}
                </section>

                <form className="customer-account-panel customer-address-form" onSubmit={saveAddress}>
                    <h2>{editingId ? "Edit address" : "Add address"}</h2>
                    <div className="customer-address-fields">
                        {addressFields.map((field) => (
                            <label key={field.name}>
                                <span>{field.label}</span>
                                <input
                                    name={field.name}
                                    type={field.name === "phone_number" || field.name === "pincode" ? "tel" : "text"}
                                    value={form[field.name]}
                                    required={Boolean(field.required)}
                                    minLength={field.name === "phone_number" ? 10 : undefined}
                                    maxLength={field.name === "phone_number" ? 15 : field.name === "pincode" ? 10 : undefined}
                                    onChange={(event) => setForm((current) => ({
                                        ...current,
                                        [field.name]: event.target.value,
                                    }))}
                                />
                            </label>
                        ))}
                    </div>
                    <label className="customer-checkbox-row">
                        <input
                            type="checkbox"
                            checked={form.is_default}
                            onChange={(event) => setForm((current) => ({
                                ...current,
                                is_default: event.target.checked,
                            }))}
                        />
                        <span>Set as default address</span>
                    </label>
                    <div className="customer-inline-actions">
                        <button type="submit" disabled={isSaving}>
                            <AppIcon icon={editingId ? Save : Plus} size={14} />
                            {isSaving ? "Saving..." : editingId ? "Save changes" : "Add address"}
                        </button>
                        {editingId && (
                            <button type="button" className="customer-secondary-button" onClick={resetForm}>
                                <AppIcon icon={X} size={14} /> Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </CustomerLayout>
    );
}

export default AddressBookPage;
