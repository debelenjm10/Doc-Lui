import { apiRequest } from "./api";
import { getCatalogImageUrl, isUploadedCatalogImage, removeCatalogImage, uploadCatalogImage } from "./catalogImages";
import consultation from "../assets/consultation.jpg";
import grooming from "../assets/pet-grooming.jpg";
import surgery from "../assets/surgery.jpg";
import ultrasound from "../assets/ultrasound.jpg";

const serviceImages = {
  "consultation.jpg": consultation,
  "pet-grooming.jpg": grooming,
  "surgery.jpg": surgery,
  "ultrasound.jpg": ultrasound
};

function imageForService(service) {
  const imagePath = service.image_path ?? "";
  if (imagePath === "none") return "";
  if (isUploadedCatalogImage(imagePath)) return getCatalogImageUrl(imagePath);
  if (/^https?:\/\//i.test(imagePath)) return imagePath;
  const fileName = imagePath.split(/[\\/]/).pop()?.toLowerCase();
  if (serviceImages[fileName]) return serviceImages[fileName];

  const title = service.title.toLowerCase();
  if (title.includes("surg")) return surgery;
  if (title.includes("groom") || title.includes("board")) return grooming;
  if (title.includes("laboratory") || title.includes("ultrasound")) return ultrasound;
  return consultation;
}

function mapService(service) {
  return {
    id: service.id,
    title: service.title,
    category: service.category ?? "",
    description: service.description ?? "",
    image_path: service.image_path ?? "",
    is_active: Boolean(service.is_active),
    display_order: service.display_order ?? 0,
    image: imageForService(service)
  };
}

export async function fetchServices({ includeInactive = false } = {}) {
  const query = includeInactive ? "?includeInactive=true" : "";
  const data = await apiRequest(`/services${query}`);
  return data.map(mapService);
}

export async function createService({ title, category, description, imageFile }) {
  const imagePath = await uploadCatalogImage(imageFile, "services");
  try {
    const data = await apiRequest("/services", {
      method: "POST",
      body: {
        title: title.trim(),
        category: category.trim(),
        description: description.trim(),
        image_path: imagePath
      }
    });
    return mapService(data);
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

export async function updateServiceAvailability(id, isActive) {
  const data = await apiRequest(`/services/${encodeURIComponent(id)}/availability`, {
    method: "PATCH",
    body: { is_active: isActive }
  });
  return mapService(data);
}

export async function updateService(id, service) {
  const data = await apiRequest(`/services/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: {
      title: service.title.trim(),
      category: service.category.trim(),
      description: service.description.trim(),
      image_path: service.image_path ?? ""
    }
  });
  return mapService(data);
}

export async function deleteService(id) {
  await apiRequest(`/services/${encodeURIComponent(id)}`, { method: "DELETE" });
  return "";
}
