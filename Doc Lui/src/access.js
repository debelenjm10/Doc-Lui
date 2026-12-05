import { apiRequest } from "./api";

const roleKey = "docLuiRole";
const clientEmailKey = "docLuiClientEmail";
const clientUserIdKey = "docLuiClientUserId";
const authVersionKey = "docLuiAuthVersion";

export function readAccess() {
  if (localStorage.getItem(authVersionKey) !== "2") return null;

  const role = localStorage.getItem(roleKey);
  if (role === "admin") return { role };
  if (role === "client") {
    return {
      role,
      email: localStorage.getItem(clientEmailKey) ?? "",
      userId: localStorage.getItem(clientUserIdKey) ?? ""
    };
  }
  return null;
}

export function writeAccess({ role, email = "", userId = "" }) {
  localStorage.setItem(roleKey, role);
  if (role === "client") {
    localStorage.setItem(clientEmailKey, email.trim().toLowerCase());
    if (userId) localStorage.setItem(clientUserIdKey, userId);
    else localStorage.removeItem(clientUserIdKey);
  } else {
    localStorage.removeItem(clientEmailKey);
    localStorage.removeItem(clientUserIdKey);
  }
  localStorage.setItem(authVersionKey, "2");
}

export async function clearAccess() {
  await apiRequest("/auth/logout", { method: "POST" });
  clearStoredAccess();
}

export function clearStoredAccess() {
  localStorage.removeItem(roleKey);
  localStorage.removeItem(clientEmailKey);
  localStorage.removeItem(clientUserIdKey);
  localStorage.removeItem(authVersionKey);
}
