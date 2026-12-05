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
    return "Supabase's account profile trigger failed. Run the updated supabase-profile-settings.sql in the SQL Editor, then try again. If the migration is already applied and the username is unique, check the Supabase Auth logs for the trigger error.";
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

function profileSchemaErrorMessage(error) {
  const message = String(error?.message ?? "");
  if (
    error?.code === "42703"
    || /profiles\.address.*does not exist|could not find .*address.*profiles/i.test(message)
  ) {
    return "The Supabase profiles table is missing its address column. Run supabase-profile-settings.sql in the Supabase SQL Editor.";
  }
  return message || "Unable to read or save your profile.";
}

export async function fetchAccountProfile() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(authErrorMessage(authError));
  if (!authData.user) throw new Error("Log in to view your profile settings.");

  const { data, error } = await supabase
    .from("profiles")
    .select("username, phone, address")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (error) throw new Error(profileSchemaErrorMessage(error));
  if (!data) throw new Error("Your profile could not be found.");

  return {
    userId: authData.user.id,
    username: data.username || authData.user.user_metadata?.username || "",
    email: normalize(authData.user.email ?? ""),
    phone: data.phone ?? "",
    address: data.address ?? ""
  };
}

export async function fetchBookingContactInfo() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(authErrorMessage(authError));
  if (!authData.user) throw new Error("Log in to load your booking contact details.");

  const { data, error } = await supabase
    .from("profiles")
    .select("username, phone")
    .eq("id", authData.user.id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Your profile could not be found.");

  return {
    username: data.username || authData.user.user_metadata?.username || "",
    phone: data.phone ?? "",
    email: normalize(authData.user.email ?? "")
  };
}

export async function saveAccountProfile({ username, email, phone, address, currentPassword, password }) {
  const cleanUsername = String(username ?? "").trim();
  const normalizedEmail = normalize(email);
  const cleanPhone = String(phone ?? "").trim();
  const cleanAddress = String(address ?? "").trim();
  const cleanCurrentPassword = String(currentPassword ?? "");
  const cleanPassword = String(password ?? "");

  if (!cleanUsername) throw new Error("Enter a username.");
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    throw new Error("Enter a valid email address.");
  }
  if (cleanPassword && cleanPassword.length < 8) {
    throw new Error("Your new password must have at least 8 characters.");
  }
  if (cleanPassword && !cleanCurrentPassword) {
    throw new Error("Enter your current password to change it.");
  }

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(authErrorMessage(authError));
  if (!authData.user) throw new Error("Log in again before saving your profile.");

  if (cleanPassword) {
    const { data: verifiedAuth, error: verificationError } = await supabase.auth.signInWithPassword({
      email: authData.user.email ?? "",
      password: cleanCurrentPassword
    });
    if (verificationError) throw new Error(authErrorMessage(verificationError));
    if (verifiedAuth.user?.id !== authData.user.id) throw new Error("Your current password is incorrect.");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .update({
      username: cleanUsername,
      normalized_username: normalize(cleanUsername),
      phone: cleanPhone,
      address: cleanAddress,
      updated_at: new Date().toISOString()
    })
    .eq("id", authData.user.id)
    .select("id")
    .maybeSingle();
  if (profileError) throw new Error(profileSchemaErrorMessage(profileError));
  if (!profile) throw new Error("Your profile could not be updated.");

  const authChanges = {};
  if (normalizedEmail !== normalize(authData.user.email ?? "")) authChanges.email = normalizedEmail;
  if (cleanPassword) authChanges.password = cleanPassword;

  let updatedUser = authData.user;
  if (Object.keys(authChanges).length > 0) {
    const { data, error } = await supabase.auth.updateUser(authChanges);
    if (error) {
      throw new Error(`Your username, phone, and address were saved, but the account email or password could not be updated: ${authErrorMessage(error)}`);
    }
    if (!data.user) {
      throw new Error("Your username, phone, and address were saved, but Supabase did not return the updated account.");
    }
    updatedUser = data.user;
  }

  return {
    userId: updatedUser.id,
    email: normalize(updatedUser.email ?? authData.user.email ?? ""),
    passwordChanged: Boolean(cleanPassword)
  };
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

  const { data: usernameAvailable, error: usernameError } = await supabase.rpc("is_username_available", {
    p_username: cleanUsername
  });
  if (usernameError) {
    if (usernameError.code === "PGRST202" || /is_username_available/i.test(usernameError.message ?? "")) {
      throw new Error("Run the updated supabase-profile-settings.sql in the SQL Editor to enable username validation.");
    }
    throw new Error(authErrorMessage(usernameError));
  }
  if (!usernameAvailable) throw new Error("That username is already in use. Please choose another one.");

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: { role: "client", username: cleanUsername, display_name: cleanUsername }
    }
  });
  if (error) throw new Error(authErrorMessage(error));
  if (!data.user) throw new Error("Unable to create the account.");

  return {
    role,
    username: cleanUsername,
    email: normalizedEmail,
    userId: data.user.id,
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

export async function authenticateAccount({ role, email, password }) {
  const normalizedEmail = normalize(String(email ?? ""));
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    throw new Error("Enter the email address registered to your account.");
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password
  });
  if (error) throw new Error("Email or password is incorrect.");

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
    throw new Error("Email or password is incorrect.");
  }

  return {
    role: profile.role,
    username: profile.username ?? "",
    email: normalize(data.user.email ?? ""),
    userId: data.user.id
  };
}
