import { supabase } from "./supabase";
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
    is_active: service.is_active,
    display_order: service.display_order ?? 0,
    image: imageForService(service)
  };
}

export async function fetchServices({ includeInactive = false } = {}) {
  let query = supabase
    .from("services")
    .select("id, title, category, description, image_path, is_active, display_order")
    .order("display_order", { ascending: true })
    .order("title", { ascending: true });

  if (!includeInactive) query = query.eq("is_active", true);
  const { data, error } = await query;

  if (error) throw new Error(error.message);

  return (data ?? []).map(mapService);
}

export async function createService({ title, category, description, imageFile }) {
  const imagePath = await uploadCatalogImage(imageFile, "services");
  try {
    const { data, error } = await supabase
      .from("services")
      .insert({
        title: title.trim(),
        category: category.trim(),
        description: description.trim(),
        image_path: imagePath,
        is_active: true
      })
      .select("id, title, category, description, image_path, is_active, display_order")
      .single();

    if (error) throw new Error(error.message);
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
  const { data, error } = await supabase
    .from("services")
    .update({ is_active: isActive, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id, title, category, description, image_path, is_active, display_order")
    .single();

  if (error) throw new Error(error.message);
  return mapService(data);
}

export async function deleteService(id) {
  const { data, error } = await supabase
    .from("services")
    .delete()
    .eq("id", id)
    .select("image_path")
    .single();

  if (error?.code === "23503") {
    throw new Error("This service is linked to existing appointments. Mark it not available instead of deleting it.");
  }
  if (error) throw new Error(error.message);

  try {
    await removeCatalogImage(data?.image_path);
    return "";
  } catch (cleanupError) {
    return cleanupError.message;
  }
}
