import { apiRequest } from "./api";

export const DEFAULT_SITE_CONTENT = {
  contact: {
    eyebrow: "Visit Doc Lui",
    heading: "We’re here for your pets.",
    naga_address: "Door 103, JPAD Building\nZone 2, Concepcion Grande\nNaga Branch",
    sipocot_address: "San Juan Ave.\nBrgy. North Centro\nSipocot Branch",
    phone: "0991 565 2323",
    business_hours: "9:00am - 4:00pm",
    clinic_name: "Doc Lui Veterinary Clinic",
    veterinarian: "Dr. Louie T. Escamillas, DVM",
    image_path: ""
  },
  faqs: [
    {
      id: "default-appointment",
      question: "Do I need an appointment?",
      answer: "Appointments are recommended so our team can prepare the right amount of care time for your pet."
    },
    {
      id: "default-grooming",
      question: "Which pets can you groom?",
      answer: "We provide grooming services for suitable dogs and cats. Availability may depend on coat, size, and temperament."
    },
    {
      id: "default-bring",
      question: "What should I bring?",
      answer: "Bring previous vaccination records, current medication information, and any laboratory or clinic notes when available."
    }
  ]
};

export async function fetchSiteContent() {
  const content = await apiRequest("/site-content");
  return {
    ...content,
    contact: {
      ...content.contact,
      business_hours: content.contact.business_hours?.trim() || DEFAULT_SITE_CONTENT.contact.business_hours
    }
  };
}

export async function saveContactContent(contact) {
  return apiRequest("/site-content/contact", { method: "PATCH", body: contact });
}

export async function createFaq(faq) {
  return apiRequest("/site-content/faqs", { method: "POST", body: faq });
}

export async function updateFaq(id, faq) {
  return apiRequest(`/site-content/faqs/${encodeURIComponent(id)}`, { method: "PATCH", body: faq });
}

export async function deleteFaq(id) {
  await apiRequest(`/site-content/faqs/${encodeURIComponent(id)}`, { method: "DELETE" });
}
