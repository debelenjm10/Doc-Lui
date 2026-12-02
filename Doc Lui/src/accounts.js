import { supabase } from "./supabase";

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

export async function createAccount({ role, username, email = "", password }) {
  if (role !== "client") {
    throw new Error("Admin accounts are managed by the clinic owner.");
  }

  const cleanUsername = username.trim();
  const normalizedUsername = normalize(cleanUsername);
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
  if (error) throw new Error(error.message);
  if (!data.user) throw new Error("Unable to create the account.");

  return { role, username: cleanUsername, email: normalizedEmail };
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
