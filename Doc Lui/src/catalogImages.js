import { apiRequest } from "./api";

const imageExtensions = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
};
const uploadedImagePath = /^(services|medicines|contact)\/[0-9a-f-]{36}$/i;

export async function uploadCatalogImage(file, category) {
  if (!file) return "";
  if (!["services", "medicines", "contact"].includes(category)) {
    throw new Error("Invalid catalog image category.");
  }
  if (!imageExtensions[file.type] || file.size > 5 * 1024 * 1024) {
    throw new Error("Choose a supported image that is 5 MB or smaller.");
  }

  const form = new FormData();
  form.append("file", file);
  const result = await apiRequest(`/catalog-images/${category}`, { method: "POST", body: form });
  return result.path;
}

export function getCatalogImageUrl(path) {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  const match = String(path).match(uploadedImagePath);
  if (match) {
    const [category, id] = path.split("/");
    return `/api/catalog-images/${category}/${id}`;
  }
  return path;
}

export function isUploadedCatalogImage(path) {
  return uploadedImagePath.test(path ?? "");
}

export async function removeCatalogImage(path) {
  if (!isUploadedCatalogImage(path)) return;
  await apiRequest(`/catalog-images?${new URLSearchParams({ path })}`, { method: "DELETE" });
}
