import { supabase } from "./supabase";

const appointmentKey = "docLuiAppointments";
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeEmail(value) {
  return String(value ?? "").trim().toLowerCase();
}

function toDatabaseTime(value) {
  const time = String(value ?? "").trim();
  const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return time;

  let hours = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hours += 12;
  return `${String(hours).padStart(2, "0")}:${match[2]}:00`;
}

function fromDatabaseTime(value) {
  const match = String(value ?? "").match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value ?? "";

  const hour = Number(match[1]);
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${match[2]} ${suffix}`;
}

function mapAppointment(item) {
  return {
    id: item.id,
    clientId: item.client_id,
    ownerName: item.owner_name,
    phone: item.owner_phone ?? item.phone ?? "",
    email: item.owner_email ?? item.email ?? "",
    petName: item.pet_name,
    petType: item.pet_type,
    serviceId: item.service_id,
    service: item.service_name ?? item.service ?? "",
    appointmentDate: item.appointment_date,
    appointmentTime: fromDatabaseTime(item.appointment_time),
    notes: item.notes,
    status: item.status,
    adminMessage: item.admin_message,
    createdAt: item.created_at
  };
}

function appointmentFingerprint(item) {
  const createdAt = Date.parse(item.createdAt ?? "");
  return [
    normalizeEmail(item.email),
    String(item.ownerName ?? "").trim().toLowerCase(),
    String(item.petName ?? "").trim().toLowerCase(),
    String(item.petType ?? "").trim().toLowerCase(),
    Number.isNaN(createdAt) ? item.createdAt ?? "" : createdAt
  ].join("\u001f");
}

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

export async function writeAppointments(appointments) {
  const normalized = appointments.map(item => ({
    ...item,
    id: uuidPattern.test(String(item.id ?? "")) ? item.id : createAppointmentId()
  }));
  await syncAppointments(normalized);
  writeLocalAppointments(normalized);
  return normalized;
}

export async function syncAppointments(appointments) {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    throw new Error("Your session has expired. Log in again before saving appointments.");
  }
  if (appointments.length === 0) return;

  const user = sessionData.session.user;
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw new Error(profileError.message);
  const isAdmin = profile?.role === "admin";
  const serviceIds = new Map();
  const needsServiceLookup = appointments.some(item => !item.serviceId);
  if (needsServiceLookup) {
    const { data, error } = await supabase.from("services").select("id, title");
    if (error) throw new Error(error.message);
    for (const service of data ?? []) {
      serviceIds.set(service.title.trim().toLowerCase(), service.id);
    }
  }

  const rows = appointments.flatMap(item => {
    const clientId = item.clientId
      || (normalizeEmail(item.email) === normalizeEmail(user.email) ? user.id : null);
    if (!isAdmin && clientId !== user.id) return [];
    if (!clientId) {
      throw new Error("This appointment is not linked to a client account. Sign in again and retry.");
    }

    const serviceId = item.serviceId
      || serviceIds.get(String(item.service ?? "").trim().toLowerCase());
    if (!serviceId) {
      throw new Error(`The service "${item.service ?? ""}" is not available in the service catalog.`);
    }

    return [{
      id: item.id,
      client_id: clientId,
      owner_name: item.ownerName ?? "",
      owner_phone: item.phone ?? "",
      owner_email: normalizeEmail(item.email),
      pet_name: item.petName ?? "",
      pet_type: item.petType ?? "",
      service_id: serviceId,
      service_name: item.service ?? "",
      appointment_date: item.appointmentDate ?? "",
      appointment_time: toDatabaseTime(item.appointmentTime),
      notes: item.notes ?? "",
      status: item.status ?? "Pending",
      admin_message: item.adminMessage ?? "",
      created_at: item.createdAt ?? new Date().toISOString(),
      updated_at: new Date().toISOString()
    }];
  });

  if (rows.length === 0) {
    throw new Error("No appointments from this account could be saved. Check that you are signed in to the correct account.");
  }
  const { data, error } = await supabase
    .from("appointments")
    .upsert(rows, { onConflict: "id" })
    .select("id");
  if (error) throw new Error(error.message);
  const savedIds = new Set((data ?? []).map(item => item.id));
  if (rows.some(item => !savedIds.has(item.id))) {
    throw new Error("The database did not confirm that all appointments were saved. Check your account permissions and try again.");
  }
}

export async function refreshAppointments() {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) {
    throw new Error("Your session has expired. Log in again to view saved appointments.");
  }

  const { data, error } = await supabase
    .from("appointments")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  const appointments = (data ?? []).map(mapAppointment);
  writeLocalAppointments(appointments);
  return appointments;
}

export async function migrateLocalAppointments() {
  const saved = localStorage.getItem(appointmentKey);
  if (!saved) return;

  const localAppointments = JSON.parse(saved);
  if (!Array.isArray(localAppointments) || localAppointments.length === 0) return;

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return;

  const remoteAppointments = await refreshAppointments();
  const remoteById = new Map(remoteAppointments.map(item => [String(item.id), item]));
  const remoteByFingerprint = new Map(
    remoteAppointments.map(item => [appointmentFingerprint(item), item])
  );
  const matchedRemoteIds = new Set();
  const mergedAppointments = localAppointments.map(local => {
    const remote = remoteById.get(String(local.id))
      ?? remoteByFingerprint.get(appointmentFingerprint(local));
    if (!remote) return local;

    matchedRemoteIds.add(String(remote.id));
    return {
      ...local,
      ...remote,
      id: remote.id,
      clientId: remote.clientId ?? local.clientId,
      serviceId: remote.serviceId ?? local.serviceId
    };
  });

  for (const remote of remoteAppointments) {
    if (!matchedRemoteIds.has(String(remote.id))) mergedAppointments.push(remote);
  }

  await writeAppointments(mergedAppointments);
}

export async function deleteRemoteAppointment(id) {
  const { error } = await supabase
    .from("appointments")
    .delete()
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export function createAppointmentId() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  if (!cryptoApi?.getRandomValues) {
    throw new Error("Secure random UUID generation is not available in this browser.");
  }

  const bytes = cryptoApi.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
