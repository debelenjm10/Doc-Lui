import { apiRequest } from "./api";
import { clearStoredAccess } from "./access";

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

export async function fetchAccountProfile() {
  return apiRequest("/profile");
}

export async function fetchBookingContactInfo() {
  const profile = await fetchAccountProfile();
  return {
    username: profile.username ?? "",
    phone: profile.phone ?? "",
    email: normalize(profile.email)
  };
}

export async function saveAccountProfile({
  username,
  email,
  phone,
  address,
  currentPassword,
  password
}) {
  const cleanUsername = String(username ?? "").trim();
  const normalizedEmail = normalize(email);
  const cleanPassword = String(password ?? "");
  if (!cleanUsername) throw new Error("Enter a username.");
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    throw new Error("Enter a valid email address.");
  }
  if (cleanPassword && cleanPassword.length < 8) {
    throw new Error("Your new password must have at least 8 characters.");
  }
  if (cleanPassword && !currentPassword) {
    throw new Error("Enter your current password to change it.");
  }

  const updated = await apiRequest("/profile", {
    method: "PUT",
    body: { username: cleanUsername, email: normalizedEmail, phone, address, currentPassword, password }
  });
  return {
    userId: updated.id,
    email: normalize(updated.email),
    passwordChanged: updated.passwordChanged
  };
}

export async function createAccount({ role, username, email = "", password }) {
  if (role !== "client") throw new Error("Admin accounts are managed by the clinic owner.");
  const result = await apiRequest("/auth/signup", {
    method: "POST",
    body: { username: username.trim(), email: normalize(email), password }
  });
  return {
    role: result.user.role,
    username: result.user.username,
    email: result.user.email,
    userId: result.user.id,
    requiresEmailConfirmation: false
  };
}

export async function requestPasswordReset(identifier, role) {
  const result = await apiRequest("/auth/password-reset/request", {
    method: "POST",
    body: { identifier: normalize(identifier), role }
  });
  return result.message;
}

export async function validatePasswordReset(token) {
  if (!token) return false;
  const result = await apiRequest("/auth/password-reset/validate", {
    method: "POST",
    body: { token }
  });
  return result.valid;
}

export async function completePasswordReset(password, token) {
  await apiRequest("/auth/password-reset/complete", {
    method: "POST",
    body: { token, password }
  });
  clearStoredAccess();
}

export async function authenticateAccount({ role, email, password }) {
  const result = await apiRequest("/auth/login", {
    method: "POST",
    body: { role, identifier: normalize(email), password }
  });
  return {
    role: result.user.role,
    username: result.user.username,
    email: normalize(result.user.email),
    userId: result.user.id
  };
}
