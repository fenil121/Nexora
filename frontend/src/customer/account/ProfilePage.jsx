import { useCallback, useEffect, useState } from "react";
import { LogOut, Pencil, Save, X } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { useAuth } from "../../context/auth_context";
import { CustomerLayout, AccountLinks, RequestError } from "./AccountShared";


function ProfilePage() {
    const { customerApiRequest, logout, updateUser, user } = useAuth();
    const [profile, setProfile] = useState(user);
    const [form, setForm] = useState({
        name: user?.name || "",
        phone_number: user?.phone_number || "",
    });
    const [error, setError] = useState("");
    const [saveError, setSaveError] = useState("");
    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    const loadProfile = useCallback(async () => {
        try {
            const result = await customerApiRequest("/auth/me");
            setProfile(result);
            setForm({
                name: result.name || "",
                phone_number: result.phone_number || "",
            });
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to load your profile.");
        } finally {
            setIsLoading(false);
        }
    }, [customerApiRequest]);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    function retryProfile() {
        setIsLoading(true);
        setError("");
        loadProfile();
    }

    function startEditing() {
        setForm({
            name: profile.name || "",
            phone_number: profile.phone_number || "",
        });
        setIsEditing(true);
        setSaveError("");
        setMessage("");
    }

    function cancelEditing() {
        setIsEditing(false);
        setSaveError("");
        setForm({
            name: profile.name || "",
            phone_number: profile.phone_number || "",
        });
    }

    async function saveProfile(event) {
        event.preventDefault();
        setIsSaving(true);
        setSaveError("");
        setMessage("");

        try {
            const result = await customerApiRequest("/auth/profile", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: form.name,
                    phone_number: form.phone_number.trim() || null,
                }),
            });
            setProfile(result.user);
            setForm({
                name: result.user.name || "",
                phone_number: result.user.phone_number || "",
            });
            updateUser(result.user);
            setIsEditing(false);
            setMessage("Profile updated successfully.");
        } catch (requestError) {
            setSaveError(requestError instanceof Error ? requestError.message : "Unable to update your profile.");
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <CustomerLayout title="My profile">
            <AccountLinks />
            <RequestError message={error} onRetry={retryProfile} />
            {isLoading ? (
                <p className="customer-account-state" role="status">Loading profile...</p>
            ) : profile ? (
                <section className="customer-account-panel customer-profile-panel">
                    {message && <p className="customer-account-success" role="status">{message}</p>}
                    {saveError && <p className="customer-account-error" role="alert">{saveError}</p>}
                    {isEditing ? (
                        <form className="customer-profile-form" onSubmit={saveProfile}>
                            <label>
                                Name
                                <input
                                    type="text"
                                    value={form.name}
                                    minLength={2}
                                    maxLength={100}
                                    required
                                    onChange={(event) => setForm((current) => ({
                                        ...current,
                                        name: event.target.value,
                                    }))}
                                />
                            </label>
                            <label>
                                Email
                                <input type="email" value={profile.email || ""} readOnly />
                            </label>
                            <label>
                                Phone number
                                <input
                                    type="tel"
                                    value={form.phone_number}
                                    minLength={form.phone_number ? 7 : undefined}
                                    maxLength={20}
                                    onChange={(event) => setForm((current) => ({
                                        ...current,
                                        phone_number: event.target.value,
                                    }))}
                                />
                            </label>
                            <div className="customer-profile-actions">
                                <button type="submit" disabled={isSaving}>
                                    <AppIcon icon={Save} size={14} />
                                    {isSaving ? "Saving..." : "Save changes"}
                                </button>
                                <button
                                    type="button"
                                    className="customer-secondary-button"
                                    disabled={isSaving}
                                    onClick={cancelEditing}
                                >
                                    <AppIcon icon={X} size={14} /> Cancel
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <dl>
                                <div><dt>Name</dt><dd>{profile.name || "—"}</dd></div>
                                <div><dt>Email</dt><dd>{profile.email || "—"}</dd></div>
                                <div><dt>Phone</dt><dd>{profile.phone_number || "Not added"}</dd></div>
                            </dl>
                            <button type="button" className="icon-text" onClick={startEditing}>
                                <AppIcon icon={Pencil} size={14} /> Edit profile
                            </button>
                        </>
                    )}
                    <button type="button" className="customer-secondary-button icon-text" onClick={logout}>
                        <AppIcon icon={LogOut} size={14} /> Sign out
                    </button>
                </section>
            ) : null}
        </CustomerLayout>
    );
}

export default ProfilePage;
