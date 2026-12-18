import { apiRequest } from "./api";

export function fetchPetOwners(search = "") {
  const query = new URLSearchParams({ search: search.trim() });
  return apiRequest(`/pet-owners?${query}`);
}

export function fetchPets({ search = "", ownerId = "" } = {}) {
  const query = new URLSearchParams({ search: search.trim(), ownerId });
  return apiRequest(`/pets?${query}`);
}

export function fetchMyPets() {
  return apiRequest("/my/pets");
}

export function savePet(pet, id = "") {
  return apiRequest(id ? `/pets/${encodeURIComponent(id)}` : "/pets", {
    method: id ? "PATCH" : "POST",
    body: pet
  });
}

export function fetchPetHealthRecords(petId) {
  return apiRequest(`/pets/${encodeURIComponent(petId)}/health-records`);
}

export function savePetHealthRecord(petId, record, recordId = "") {
  const path = `/pets/${encodeURIComponent(petId)}/health-records`;
  return apiRequest(recordId ? `${path}/${encodeURIComponent(recordId)}` : path, {
    method: recordId ? "PATCH" : "POST",
    body: record
  });
}
