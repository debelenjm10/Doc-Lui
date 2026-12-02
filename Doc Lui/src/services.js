import { supabase } from "./supabase";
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
  if (/^https?:\/\//i.test(imagePath)) return imagePath;

  const fileName = imagePath.split(/[\\/]/).pop()?.toLowerCase();
  if (serviceImages[fileName]) return serviceImages[fileName];

  const title = service.title.toLowerCase();
  if (title.includes("surg")) return surgery;
  if (title.includes("groom") || title.includes("board")) return grooming;
  if (title.includes("laboratory") || title.includes("ultrasound")) return ultrasound;
  return consultation;
}

export async function fetchServices() {
  const { data, error } = await supabase
    .from("services")
    .select("id, title, category, description, image_path, is_active, display_order")
    .eq("is_active", true)
    .order("display_order", { ascending: true })
    .order("title", { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? []).map(service => ({
    id: service.id,
    title: service.title,
    category: service.category ?? "",
    description: service.description ?? "",
    image: imageForService(service)
  }));
}
