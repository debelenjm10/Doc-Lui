import { supabase } from "./supabase";

const bucketName = "catalog-images";
const imageExtensions = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
};
const uploadedImagePath = /^(services|medicines)\//;

export async function uploadCatalogImage(file, category) {
  if (!file) return "";
  if (!["services", "medicines"].includes(category)) {
    throw new Error("Invalid catalog image category.");
  }
  const extension = imageExtensions[file.type];
  if (!extension || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a supported image that is 5 MB or smaller.");
  }

  const path = `${category}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from(bucketName).upload(path, file, {
    cacheControl: "3600",
    contentType: file.type,
    upsert: false
  });

  if (error?.code === "42501" || /row-level security/i.test(error?.message ?? "")) {
    throw new Error(`Supabase blocked the ${category} image upload. Run supabase-catalog-images.sql and verify the signed-in profile has the admin role.`);
  }
  if (error) throw new Error(error.message);
  return path;
}

export function getCatalogImageUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return supabase.storage.from(bucketName).getPublicUrl(path).data.publicUrl;
}

export function isUploadedCatalogImage(path) {
  return uploadedImagePath.test(path ?? "");
}

export async function removeCatalogImage(path) {
  if (!isUploadedCatalogImage(path)) return;
  const { error } = await supabase.storage.from(bucketName).remove([path]);
  if (error) throw new Error(error.message);
}
