import { apiRequest } from "./api";

export function fetchInventory() {
  return apiRequest("/inventory");
}

export function fetchInventoryTransactions() {
  return apiRequest("/inventory/transactions");
}

export function fetchInventoryTransaction(id) {
  return apiRequest(`/inventory/transactions/${encodeURIComponent(id)}`);
}

export function recordDispensing({ medicineId, quantity }) {
  return apiRequest("/inventory/dispensings", {
    method: "POST",
    body: { medicineId, quantity }
  });
}

export function recordRestock({ medicineId, quantity, batchCode = "", expiryDate = "" }) {
  return apiRequest("/inventory/restocks", {
    method: "POST",
    body: { medicineId, quantity, batchCode, expiryDate }
  });
}
