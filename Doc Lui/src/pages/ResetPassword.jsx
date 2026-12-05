import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import logo from "../../assets/logo.jpg";
import { completePasswordReset, validatePasswordReset } from "../accounts";

function ResetPassword() {
  const [checkingLink, setCheckingLink] = useState(true);
  const [linkIsValid, setLinkIsValid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  useEffect(() => {
    let active = true;
    validatePasswordReset(token).then(valid => {
      if (!active) return;
      setLinkIsValid(valid);
      setCheckingLink(false);
    }).catch(sessionError => {
      if (!active) return;
      setError(sessionError instanceof Error ? sessionError.message : "Unable to check the reset link.");
      setCheckingLink(false);
    });

    return () => {
      active = false;
    };
  }, [token]);

  const submit = async event => {
    event.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      await completePasswordReset(password, token);
      navigate("/login.html?password=updated", { replace: true });
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : "Unable to update your password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-page mx-auto w-full max-w-md px-5 py-10">
      <section className="login-card rounded-3xl p-6 soft-shadow sm:p-8">
        <div className="login-brand">
          <img className="login-logo" src={logo} alt="Doc Lui Veterinary Clinic logo" />
          <strong className="login-brand-name">DOC LUI</strong>
          <span className="login-brand-caption">VETERINARY CLINIC</span>
        </div>
        <h1 className="login-title mt-2 text-2xl font-black">Set a new password</h1>
        <p className="login-description mt-1 text-sm">
          Choose a new password for your Doc Lui account.
        </p>

        {checkingLink && (
          <p className="login-status mt-4 rounded-lg px-3 py-2 text-sm" role="status">
            Checking your reset link...
          </p>
        )}
        {!checkingLink && !linkIsValid && (
          <div className="mt-4">
            <p className="login-error rounded-lg px-3 py-2 text-sm" role="alert">
              {error || "This password reset link is invalid or has expired."}
            </p>
            <button
              className="login-mode-toggle mt-4 text-sm font-bold"
              type="button"
              onClick={() => navigate("/login.html")}
            >
              Return to login
            </button>
          </div>
        )}
        {!checkingLink && linkIsValid && (
          <>
            {error && (
              <p className="login-error mt-4 rounded-lg px-3 py-2 text-sm" role="alert">
                {error}
              </p>
            )}
            <form className="login-form mt-5 grid gap-4" onSubmit={submit}>
              <label className="login-label text-sm font-bold">
                New password
                <input
                  className="login-input mt-1 w-full rounded-lg border px-3 py-2.5 font-normal"
                  type="password"
                  autoComplete="new-password"
                  minLength="8"
                  value={password}
                  onChange={event => setPassword(event.target.value)}
                  required
                />
              </label>
              <label className="login-label text-sm font-bold">
                Confirm new password
                <input
                  className="login-input mt-1 w-full rounded-lg border px-3 py-2.5 font-normal"
                  type="password"
                  autoComplete="new-password"
                  minLength="8"
                  value={confirmPassword}
                  onChange={event => setConfirmPassword(event.target.value)}
                  required
                />
              </label>
              <button className="login-submit rounded-lg px-4 py-3 text-sm font-bold" type="submit" disabled={busy}>
                {busy ? "Please wait..." : "Update password"}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}

export default ResetPassword;
