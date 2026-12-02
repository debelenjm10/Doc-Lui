import { supabase } from "./supabase";
import { clearStoredAccess } from "./access";

const accountKey = "docLuiAccounts";

export function readAccounts() {
  const saved = localStorage.getItem(accountKey);
  if (!saved) return [];
  try {
    const accounts = JSON.parse(saved);
    return Array.isArray(accounts) ? accounts : [];
  } catch {
    return [];
  }
}

function normalize(value) {
  return value.trim().toLowerCase();
}

function authErrorMessage(error) {
  const message = String(error?.message ?? "");
  const normalizedMessage = message.toLowerCase();

  if (normalizedMessage.includes("email rate limit exceeded") || normalizedMessage.includes("rate limit")) {
    return "Too many email requests were made. Please wait before trying again.";
  }
  if (normalizedMessage.includes("database error saving new user")) {
    return "Supabase could not save the new account profile. Please try again later or contact the clinic.";
  }
  if (
    error?.code === "23505"
    || normalizedMessage.includes("duplicate key")
    || normalizedMessage.includes("unique constraint")
  ) {
    return "That username is already in use. Please choose another one.";
  }
  if (normalizedMessage.includes("already registered")) {
    return "An account with that email already exists. Try logging in instead.";
  }

  return message || "Unable to complete the account request.";
}

export async function createAccount({ role, username, email = "", password }) {
  if (role !== "client") {
    throw new Error("Admin accounts are managed by the clinic owner.");
  }

  const cleanUsername = username.trim();
  const normalizedEmail = normalize(email);
  if (!cleanUsername || password.length < 8) {
    throw new Error("Enter a username and a password with at least 8 characters.");
  }
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    throw new Error("Enter an email address for your account.");
  }

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: { role: "client", username: cleanUsername }
    }
  });
  if (error) throw new Error(authErrorMessage(error));
  if (!data.user) throw new Error("Unable to create the account.");

  return {
    role,
    username: cleanUsername,
    email: normalizedEmail,
    requiresEmailConfirmation: !data.session
  };
}

export async function requestPasswordReset(identifier, role) {
  const normalizedIdentifier = normalize(identifier);
  if (!normalizedIdentifier) {
    throw new Error("Enter the email address or username for your account.");
  }

  let email = normalizedIdentifier;
  if (!normalizedIdentifier.includes("@")) {
    const { data, error } = await supabase.rpc("resolve_login_email", {
      p_login_identifier: normalizedIdentifier,
      p_account_role: role
    });
    if (error) throw new Error(authErrorMessage(error));
    email = data ?? "";
  }

  if (email) {
    const redirectTo = new URL(
      `${import.meta.env.BASE_URL}reset-password.html`,
      window.location.origin
    ).toString();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw new Error(authErrorMessage(error));
  }
}

export async function completePasswordReset(password) {
  const { data, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw new Error(authErrorMessage(sessionError));
  if (!data.session) {
    throw new Error("This password reset link is invalid or has expired. Request a new one.");
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new Error(authErrorMessage(error));

  clearStoredAccess();
  const { error: signOutError } = await supabase.auth.signOut();
  if (signOutError) {
    throw new Error(`Your password was updated, but sign-out failed: ${authErrorMessage(signOutError)}`);
  }
}

export async function authenticateAccount({ role, identifier, password }) {
  const normalizedIdentifier = normalize(identifier);
  let signInEmail = normalizedIdentifier;

  if (!normalizedIdentifier.includes("@")) {
    const { data, error } = await supabase.rpc("resolve_login_email", {
      p_login_identifier: normalizedIdentifier,
      p_account_role: role
    });
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Username or password is incorrect.");
    signInEmail = data;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: signInEmail,
    password
  });
  if (error) throw new Error("Username or password is incorrect.");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role, username")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profileError) {
    await supabase.auth.signOut();
    throw new Error(profileError.message);
  }

  if (!profile || profile.role !== role) {
    await supabase.auth.signOut();
    throw new Error("Username or password is incorrect.");
  }

  return {
    role: profile.role,
    username: profile.username ?? "",
    email: normalize(data.user.email ?? "")
  };
}
