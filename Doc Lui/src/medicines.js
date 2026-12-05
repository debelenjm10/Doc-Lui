import { supabase } from "./supabase";
import { removeCatalogImage, uploadCatalogImage } from "./catalogImages";

const medicineColumns = "id, name, purpose, availability, display_order";

function isMissingImagePathColumn(error) {
  return ["42703", "PGRST204"].includes(error?.code)
    && /image_path/i.test(error.message ?? "");
}

async function verifyMedicineAdminSession() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw new Error(`Unable to verify your admin session: ${authError.message}`);
  if (!authData.user) throw new Error("Your admin session has expired. Log out and sign in again.");

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .maybeSingle();

  if (profileError) throw new Error(`Unable to verify your admin role: ${profileError.message}`);
  if (profile?.role !== "admin") {
    throw new Error("Your signed-in Supabase profile is not an admin. Verify its role in Supabase.");
  }
}

export async function fetchMedicines() {
  let { data, error } = await supabase
    .from("medicines")
    .select(`${medicineColumns}, image_path`)
    .order("display_order", { ascending: true })
    .order("name", { ascending: true });

  if (isMissingImagePathColumn(error)) {
    ({ data, error } = await supabase
      .from("medicines")
      .select(medicineColumns)
      .order("display_order", { ascending: true })
      .order("name", { ascending: true }));
  }

  if (error) throw new Error(error.message);
  return (data ?? []).map(medicine => ({ ...medicine, image_path: medicine.image_path ?? "" }));
}

export async function updateMedicineAvailability(id, availability) {
  const { data, error } = await supabase
    .from("medicines")
    .update({ availability, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select(medicineColumns)
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function createMedicine({ name, purpose, imageFile }) {
  await verifyMedicineAdminSession();
  const imagePath = await uploadCatalogImage(imageFile, "medicines");
  try {
    const { data, error } = await supabase
      .from("medicines")
      .insert({
        name: name.trim(),
        purpose: purpose.trim(),
        availability: "available",
        ...(imagePath ? { image_path: imagePath } : {})
      })
      .select(`${medicineColumns}${imagePath ? ", image_path" : ""}`)
      .single();

    if (error?.code === "42501" || /row-level security/i.test(error?.message ?? "")) {
      throw new Error("Supabase blocked the medicine insert. Run the updated supabase-medicines.sql and verify your signed-in profile has the admin role.");
    }
    if (error) throw new Error(error.message);
    return data;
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

export async function deleteMedicine(id, imagePath = "") {
  const { error } = await supabase
    .from("medicines")
    .delete()
    .eq("id", id);

  if (error) throw new Error(error.message);

  try {
    await removeCatalogImage(imagePath);
    return "";
  } catch (cleanupError) {
    return cleanupError.message;
  }
}
