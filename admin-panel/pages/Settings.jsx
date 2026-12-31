import { useState } from "react";

export default function Settings() {
  const [profile, setProfile] = useState({
    name: "Admin User",
    email: "admin@example.com",
  });
  const [saved, setSaved] = useState(false);

  return (
    <>
      <div className="page-heading">
        <div>
          <h2>Settings</h2>
          <p>Manage your account settings.</p>
        </div>
      </div>
      <div className="panel settings-panel">
        <h3>Profile Settings</h3>
        <label>Full Name</label>
        <input
          value={profile.name}
          onChange={(e) => {
            setProfile({ ...profile, name: e.target.value });
            setSaved(false);
          }}
        />
        <label>Email Address</label>
        <input
          value={profile.email}
          onChange={(e) => {
            setProfile({ ...profile, email: e.target.value });
            setSaved(false);
          }}
        />
        <button className="primary-btn" onClick={() => setSaved(true)}>
          Save Changes
        </button>
        {saved && <p className="green">Settings saved locally.</p>}
      </div>
    </>
  );
}
