import { apiRequest } from "./api";
import { removeCatalogImage, uploadCatalogImage } from "./catalogImages";

export async function fetchMedicines() {
  const data = await apiRequest("/medicines");
  return data.map(medicine => ({ ...medicine, image_path: medicine.image_path ?? "" }));
}

export async function updateMedicineAvailability(id, availability) {
  return apiRequest(`/medicines/${encodeURIComponent(id)}/availability`, {
    method: "PATCH",
    body: { availability }
  });
}

export function fetchMedicineBatches(id) {
  return apiRequest(`/medicines/${encodeURIComponent(id)}/batches`);
}

export function updateMedicineBatch(medicineId, batchId, { batchCode, expiryDate }) {
  return apiRequest(
    `/medicines/${encodeURIComponent(medicineId)}/batches/${encodeURIComponent(batchId)}`,
    {
      method: "PATCH",
      body: { batch_code: batchCode.trim(), expiry_date: expiryDate }
    }
  );
}

export async function updateMedicine(id, medicine) {
  return apiRequest(`/medicines/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: {
      name: medicine.name.trim(),
      purpose: medicine.purpose.trim(),
      item_type: medicine.item_type ?? "medicine",
      image_path: medicine.image_path ?? ""
    }
  });
}

export async function createMedicine({ name, purpose, item_type = "medicine", imageFile }) {
  const imagePath = await uploadCatalogImage(imageFile, "medicines");
  try {
    return await apiRequest("/medicines", {
      method: "POST",
      body: { name: name.trim(), purpose: purpose.trim(), item_type, image_path: imagePath }
    });
  } catch (saveError) {
    if (imagePath) {
      try {
        await removeCatalogImage(imagePath);
      } catch (cleanupError) {
        throw new Error(`${saveError.message} Uploaded image cleanup failed: ${cleanupError.message}`);
      }
    }
    throw saveError;
  }
}

export async function deleteMedicine(id) {
  await apiRequest(`/medicines/${encodeURIComponent(id)}`, { method: "DELETE" });
  return "";
}
