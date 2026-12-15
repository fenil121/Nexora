import { Link } from "react-router-dom";
import { Settings } from "lucide-react";
import AppIcon from "../../components/AppIcon";
import { CustomerLayout, AccountLinks } from "./AccountShared";


function SettingsPage() {
    return (
        <CustomerLayout title="Settings">
            <AccountLinks />
            <section className="customer-account-panel customer-settings-panel">
                <AppIcon icon={Settings} size={38} />
                <h2>Account settings</h2>
                <p>Settings options will be available here when they are ready.</p>
                <Link to="/account">Back to profile</Link>
            </section>
        </CustomerLayout>
    );
}

export default SettingsPage;
