import { supabase } from "./supabase";

const appointmentKey = "docLuiAppointments";

export function readAppointments() {
  try {
    const saved = localStorage.getItem(appointmentKey);
    if (saved === null) return [];

    const appointments = JSON.parse(saved);
    if (!Array.isArray(appointments)) {
      throw new Error("Saved appointments are not in the expected format.");
    }

    return appointments;
  } catch (error) {
    throw new Error(
      error instanceof Error ? error.message : "Unable to read saved appointments."
    );
  }
}

export function writeLocalAppointments(appointments) {
  localStorage.setItem(appointmentKey, JSON.stringify(appointments));
}

export function writeAppointments(appointments) {
  writeLocalAppointments(appointments);
  return syncAppointments(appointments);
}

export async function syncAppointments(appointments) {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return;

  const existingIds = appointments.map(item => item.id);
  if (existingIds.length > 0) {
    const { error } = await supabase
      .from("appointments")
      .upsert(
        appointments.map(item => ({
          id: item.id,
          owner_name: item.ownerName ?? "",
          phone: item.phone ?? "",
          email: item.email ?? "",
          pet_name: item.petName ?? "",
          pet_type: item.petType ?? "",
          service: item.service ?? "",
          appointment_date: item.appointmentDate ?? "",
          appointment_time: item.appointmentTime ?? "",
          notes: item.notes ?? "",
          status: item.status ?? "Pending",
          admin_message: item.adminMessage ?? "",
          created_at: item.createdAt ?? new Date().toISOString()
        })),
        { onConflict: "id" }
      );
    if (error) throw new Error(error.message);
  }
}

export async function refreshAppointments() {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return readAppointments();

  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  const appointments = (data ?? []).map(item => ({
    id: item.id,
    ownerName: item.owner_name,
    phone: item.phone,
    email: item.email,
    petName: item.pet_name,
    petType: item.pet_type,
    service: item.service,
    appointmentDate: item.appointment_date,
    appointmentTime: item.appointment_time,
    notes: item.notes,
    status: item.status,
    adminMessage: item.admin_message,
    createdAt: item.created_at
  }));
  writeLocalAppointments(appointments);
  return appointments;
}

export async function migrateLocalAppointments() {
  const saved = localStorage.getItem(appointmentKey);
  if (!saved) return;

  let appointments;
  try {
    appointments = JSON.parse(saved);
  } catch {
    return;
  }
  if (!Array.isArray(appointments) || appointments.length === 0) return;

  await syncAppointments(appointments);
  const migrated = await refreshAppointments();
  if (migrated.length > 0) {
    localStorage.removeItem("docLuiAppointmentsMigrated");
  }
}

export async function deleteRemoteAppointment(id) {
  const { error } = await supabase
    .from("appointments")
    .delete()
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export function createAppointmentId() {
  return globalThis.crypto?.randomUUID?.() ?? String(Date.now());
}
