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

export async function createMedicine({ name, purpose, imageFile }) {
  const imagePath = await uploadCatalogImage(imageFile, "medicines");
  try {
    return await apiRequest("/medicines", {
      method: "POST",
      body: { name: name.trim(), purpose: purpose.trim(), image_path: imagePath }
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
