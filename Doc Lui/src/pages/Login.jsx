import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import logo from "../../assets/logo.jpg";
import { writeAccess } from "../access";
import { authenticateAccount, createAccount, requestPasswordReset } from "../accounts";

function PasswordField({ id, label, value, onChange, visible, onToggle, autoComplete }) {
  return (
    <div className="login-password-field">
      <label className="login-label text-sm font-bold" htmlFor={id}>
        {label}
      </label>
      <span className="login-password-control">
        <input
          id={id}
          className="login-input w-full rounded-lg border px-3 py-2.5 pr-12 font-normal"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength="8"
          value={value}
          onChange={onChange}
          required
        />
        <button
          className="login-password-toggle"
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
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

function Login({ modal = false, open = false, onClose = () => {}, onAuthenticated = () => {} }) {
  const [role, setRole] = useState("client");
  const [mode, setMode] = useState("login");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [clientPassword, setClientPassword] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [clientConfirmPassword, setClientConfirmPassword] = useState("");
  const [adminConfirmPassword, setAdminConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dialogRef = useRef(null);

  const password = role === "admin" ? adminPassword : clientPassword;
  const setPassword = role === "admin" ? setAdminPassword : setClientPassword;
  const confirmPassword = role === "admin" ? adminConfirmPassword : clientConfirmPassword;
  const setConfirmPassword = role === "admin" ? setAdminConfirmPassword : setClientConfirmPassword;
  const isClientSignup = role === "client" && mode === "signup";
  const isSignup = isClientSignup;
  const isRecovery = mode === "login" && recoveryMode;
  const passwordUpdated = searchParams.get("password") === "updated";

  useEffect(() => {
    if (!modal) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [modal, open]);

  const selectRole = nextRole => {
    setRole(nextRole);
    setMode("login");
    setRecoveryMode(false);
    setClientPassword("");
    setAdminPassword("");
    setAdminEmail("");
    setClientConfirmPassword("");
    setAdminConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError("");
    setStatus("");
  };

  const toggleSignupMode = () => {
    if (role !== "client") return;
    setMode(current => current === "signup" ? "login" : "signup");
    setRecoveryMode(false);
    setClientPassword("");
    setAdminPassword("");
    setClientConfirmPassword("");
    setAdminConfirmPassword("");
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError("");
    setStatus("");
  };

  const toggleRecoveryMode = () => {
    setRecoveryMode(current => !current);
    setMode("login");
    setError("");
    setStatus("");
  };

  const finishAuthentication = account => {
    writeAccess({ role: account.role, email: account.email, userId: account.userId });
    if (modal) {
      onAuthenticated();
      return;
    }
    navigate(account.role === "admin" ? "/requests.html" : "/index.html", {
      state: { authNotice: "You have successfully logged in." }
    });
  };

  const submit = async event => {
    event.preventDefault();
    setError("");

    if (isSignup && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      if (isRecovery) {
        await requestPasswordReset(role === "client" ? identifier : username, role);
        setStatus("If an account matches those details, a password reset email will be sent.");
        return;
      }

      if (isSignup) {
        const account = await createAccount({
          role,
          username,
          email,
          password
        });
        if (account.requiresEmailConfirmation) {
          setMode("login");
          setRecoveryMode(false);
          setIdentifier(account.email);
          setUsername("");
          setEmail("");
          setClientPassword("");
          setClientConfirmPassword("");
          setStatus("Account created, but this Supabase project still requires email confirmation. To allow clients to log in without a link, disable email confirmations in Supabase Auth settings.");
          return;
        }
        finishAuthentication(account);
        return;
      }

      const account = await authenticateAccount({
        role,
        email: role === "client" ? identifier : adminEmail,
        password
      });
      finishAuthentication(account);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to complete sign in.");
      setStatus("");
    } finally {
      setBusy(false);
    }
  };

  const loginCard = (
      <section className="login-card rounded-3xl p-6 soft-shadow sm:p-8">
        <div className="login-brand">
          <img className="login-logo" src={logo} alt="Doc Lui Veterinary Clinic logo" />
          <strong className="login-brand-name">DOC LUI</strong>
          <span className="login-brand-caption">VETERINARY CLINIC</span>
        </div>
        <h1 className="login-title mt-2 text-2xl font-black">Welcome back</h1>
        <p className="login-description mt-1 text-sm">Log in with the email address registered to your account.</p>

        <div className="login-role-switch mt-5 grid grid-cols-2 rounded-xl p-1" aria-label="Choose account type">
          <button
            className={role === "client" ? "active" : ""}
            type="button"
            aria-pressed={role === "client"}
            onClick={() => selectRole("client")}
          >
            Client
          </button>
          <button
            className={role === "admin" ? "active" : ""}
            type="button"
            aria-pressed={role === "admin"}
            onClick={() => selectRole("admin")}
          >
            Admin
          </button>
        </div>

        {error && (
          <p className="login-error mt-4 rounded-lg px-3 py-2 text-sm" role="alert">
            {error}
          </p>
        )}
        {status && (
          <p className="login-success mt-4 rounded-lg px-3 py-2 text-sm" role="status">
            {status}
          </p>
        )}
        {!status && passwordUpdated && (
          <p className="login-success mt-4 rounded-lg px-3 py-2 text-sm" role="status">
            Your password was updated. Log in with your new password.
          </p>
        )}
        <form className="login-form mt-5 grid gap-4" onSubmit={submit}>
          {isSignup && (
            <>
              <label className="login-label text-sm font-bold">
                Username <span className="required-marker" aria-hidden="true">*</span>
                <input
                  className="login-input mt-1 w-full rounded-lg border px-3 py-2.5 font-normal"
                  autoComplete="username"
                  value={username}
                  onChange={event => setUsername(event.target.value)}
                  required
                />
              </label>
              {isClientSignup && (
                <label className="login-label text-sm font-bold">
                  Email
                  <input
                    className="login-input mt-1 w-full rounded-lg border px-3 py-2.5 font-normal"
                    type="email"
                    autoComplete="email"
                    placeholder="juandelacruz@gmail.com"
                    value={email}
                    onChange={event => setEmail(event.target.value)}
                    required
                  />
                </label>
              )}
            </>
          )}

          {role === "client" && mode === "login" && (
            <label className="login-label text-sm font-bold">
              {isRecovery ? "Email or username" : "Email"}
              <input
                className="login-input mt-1 w-full rounded-lg border px-3 py-2.5 font-normal"
                type={isRecovery ? "text" : "email"}
                autoComplete={isRecovery ? "username" : "email"}
                placeholder={isRecovery ? "Enter your email or username" : "juandelacruz@gmail.com"}
                value={identifier}
                onChange={event => setIdentifier(event.target.value)}
                required
              />
            </label>
          )}

          {role === "admin" && mode === "login" && (
            <label className="login-label text-sm font-bold">
              {isRecovery ? "Email or username" : "Email"}
              <input
                className="login-input mt-1 w-full rounded-lg border px-3 py-2.5 font-normal"
                type={isRecovery ? "text" : "email"}
                autoComplete={isRecovery ? "username" : "email"}
                placeholder={isRecovery ? "Enter your email or username" : "juandelacruz@gmail.com"}
                value={isRecovery ? username : adminEmail}
                onChange={event => {
                  if (isRecovery) setUsername(event.target.value);
                  else setAdminEmail(event.target.value);
                }}
                required
              />
            </label>
          )}

          {!isRecovery && (
            <PasswordField
              id="login-password"
              label="Password"
              value={password}
              onChange={event => setPassword(event.target.value)}
              visible={showPassword}
              onToggle={() => setShowPassword(current => !current)}
              autoComplete={isSignup ? "new-password" : "current-password"}
            />
          )}

          {isSignup && (
            <PasswordField
              id="login-confirm-password"
              label="Confirm password"
              value={confirmPassword}
              onChange={event => setConfirmPassword(event.target.value)}
              visible={showConfirmPassword}
              onToggle={() => setShowConfirmPassword(current => !current)}
              autoComplete="new-password"
            />
          )}

          <button className="login-submit rounded-lg px-4 py-3 text-sm font-bold" type="submit" disabled={busy}>
            {busy
              ? "Please wait..."
              : isRecovery
                ? "Send reset link"
                : isSignup
                    ? "Create client account"
                    : "Log in"}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {mode === "login" && (
            <button className="login-mode-toggle text-sm font-bold" type="button" onClick={toggleRecoveryMode}>
              {isRecovery ? "Back to login" : "Forgot password?"}
            </button>
          )}
          {role === "client" && !isRecovery && (
            <button className="login-mode-toggle text-sm font-bold" type="button" onClick={toggleSignupMode}>
              {mode === "signup"
                ? "Already have an account? Log in"
                : "New client? Create an account"}
            </button>
          )}
        </div>

      </section>
  );

  if (modal) {
    return (
      <dialog
        className="login-dialog"
        id="login-dialog"
        ref={dialogRef}
        aria-labelledby="login-dialog-title"
        onClose={onClose}
        onClick={event => {
          if (event.target === event.currentTarget) onClose();
        }}
        onCancel={event => {
          event.preventDefault();
          onClose();
        }}
      >
        <div className="login-dialog-header">
          <h2 id="login-dialog-title">Log in</h2>
          <button className="login-dialog-close" type="button" onClick={onClose} aria-label="Close login">
            ×
          </button>
        </div>
        <div className="login-dialog-content">{loginCard}</div>
      </dialog>
    );
  }

  return (
    <main className="login-page mx-auto w-full max-w-md px-5 py-10">
      {loginCard}
    </main>
  );
}

export default Login;
