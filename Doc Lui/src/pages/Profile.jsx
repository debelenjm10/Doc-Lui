import { useEffect, useRef, useState } from "react";
import { readAccess, writeAccess } from "../access";
import { fetchAccountProfile, saveAccountProfile } from "../accounts";

const emptyProfile = { username: "", email: "", phone: "", address: "" };

function ProfilePasswordField({ id, label, value, onChange, visible, onToggle, autoComplete, placeholder, minLength }) {
  return (
    <div className="profile-password-field">
      <label htmlFor={id}>{label}</label>
      <span className="profile-password-control">
        <input
          id={id}
          className="profile-dialog-input w-full rounded-lg border py-3 pl-3 pr-12 text-sm font-normal"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />
        <button
          className="profile-password-toggle"
          type="button"
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={onToggle}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="m3 3 18 18" />}
          </svg>
        </button>
      </span>
    </div>
  );
}

function Profile({ open, onClose }) {
  const [profile, setProfile] = useState(emptyProfile);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [visiblePasswords, setVisiblePasswords] = useState({ current: false, new: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError("");
    setStatus("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setVisiblePasswords({ current: false, new: false, confirm: false });
    fetchAccountProfile()
      .then(setProfile)
      .catch(loadError => setError(loadError.message))
      .finally(() => setLoading(false));
  }, [open]);

  const updateField = event => {
    const { name, value } = event.target;
    setProfile(current => ({ ...current, [name]: value }));
  };

  const submit = async event => {
    event.preventDefault();
    setError("");
    setStatus("");
    if (newPassword !== confirmPassword) {
      setError("The new password and confirmation do not match.");
      return;
    }
    if (newPassword && !currentPassword) {
      setError("Enter your current password to change it.");
      return;
    }

    setSaving(true);
    try {
      const updatedProfile = await saveAccountProfile({
        ...profile,
        currentPassword,
        password: newPassword
      });
      const access = readAccess();
      if (access) {
        writeAccess({
          role: access.role,
          email: updatedProfile.email,
          userId: updatedProfile.userId
        });
      }
      setProfile(current => ({ ...current, email: updatedProfile.email }));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setVisiblePasswords({ current: false, new: false, confirm: false });
      setStatus(updatedProfile.passwordChanged
        ? "Password updated. You will stay logged in; use your new password the next time you log in."
        : "Changes saved. If you changed your email, check that inbox for a confirmation link.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "profile-dialog-input w-full rounded-lg border px-3 py-3 text-sm font-normal";

  return (
    <dialog
      className="profile-dialog"
      ref={dialogRef}
      aria-labelledby="profile-dialog-title"
      onClose={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="profile-dialog-header">
        <h2 id="profile-dialog-title">Profile Settings</h2>
        <button className="profile-dialog-close" type="button" onClick={onClose} aria-label="Close profile settings">
          ×
        </button>
      </div>
      <div className="profile-dialog-content">
        <h1>Profile Settings</h1>
        <p className="profile-dialog-description">Manage your personal information and account settings.</p>

        {error && <p className="profile-dialog-error" role="alert">{error}</p>}
        {status && <p className="profile-dialog-success" role="status">{status}</p>}
        {loading ? (
          <p className="profile-dialog-description" role="status">Loading profile...</p>
        ) : (
          <form className="profile-dialog-form" onSubmit={submit}>
            <label>
              Username
              <input
                className={inputClass}
                name="username"
                autoComplete="username"
                value={profile.username}
                onChange={updateField}
                required
              />
            </label>
            <label>
              Email Address
              <input
                className={inputClass}
                name="email"
                type="email"
                autoComplete="email"
                value={profile.email}
                onChange={updateField}
                required
              />
            </label>
            <label>
              Phone Number
              <input
                className={inputClass}
                name="phone"
                type="tel"
                autoComplete="tel"
                value={profile.phone}
                onChange={updateField}
              />
            </label>
            <label>
              Address
              <textarea
                className={inputClass}
                name="address"
                rows="3"
                autoComplete="street-address"
                value={profile.address}
                onChange={updateField}
              />
            </label>

            <div className="profile-password-section">
              <h3>Change Password</h3>
              <ProfilePasswordField
                id="profile-current-password"
                label="Current Password"
                autoComplete="current-password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={event => setCurrentPassword(event.target.value)}
                visible={visiblePasswords.current}
                onToggle={() => setVisiblePasswords(current => ({ ...current, current: !current.current }))}
              />
              <ProfilePasswordField
                id="profile-new-password"
                label="New Password"
                autoComplete="new-password"
                placeholder="Enter new password"
                minLength="8"
                value={newPassword}
                onChange={event => setNewPassword(event.target.value)}
                visible={visiblePasswords.new}
                onToggle={() => setVisiblePasswords(current => ({ ...current, new: !current.new }))}
              />
              <ProfilePasswordField
                id="profile-confirm-password"
                label="Confirm New Password"
                autoComplete="new-password"
                placeholder="Confirm new password"
                minLength="8"
                value={confirmPassword}
                onChange={event => setConfirmPassword(event.target.value)}
                visible={visiblePasswords.confirm}
                onToggle={() => setVisiblePasswords(current => ({ ...current, confirm: !current.confirm }))}
              />
            </div>

            <div className="profile-dialog-actions">
              <button className="profile-dialog-cancel" type="button" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button className="profile-dialog-save" type="submit" disabled={saving}>
                {saving ? "Saving Changes..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}

export default Profile;
