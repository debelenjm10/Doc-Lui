import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  createAppointmentId,
  readAppointments,
  saveAppointment,
  writeLocalAppointments
} from "../appointments";
import { readAccess } from "../access";
import { fetchBookingContactInfo } from "../accounts";
import { fetchMyPets } from "../pets";
import { fetchServices } from "../services";

const emptyForm = {
  ownerName: "",
  phone: "",
  email: "",
  petId: "",
  petName: "",
  petType: "",
  service: "",
  serviceId: "",
  appointmentDate: "",
  appointmentTime: "9:00 AM",
  notes: ""
};

function loadBookingState(editingId, selectedService, access) {
  try {
    const appointments = readAppointments();
    const existing = editingId ? appointments.find(item => item.id === editingId) : null;
    const form = existing
      ? { ...emptyForm, ...existing }
      : {
        ...emptyForm,
        email: access?.role === "client" ? access.email : "",
        service: selectedService
      };

    for (const field of Object.keys(emptyForm)) {
      form[field] = form[field] == null ? emptyForm[field] : String(form[field]);
    }

    return {
      appointments,
      form,
      error: ""
    };
  } catch (error) {
    return {
      appointments: [],
      form: { ...emptyForm, service: selectedService },
      error: `Unable to load saved appointments: ${error.message}`
    };
  }
}

function todayString() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function RequiredMarker({ value }) {
  return String(value ?? "").trim()
    ? null
    : <span className="required-marker" aria-hidden="true">*</span>;
}

function PhoneRequiredMarker({ value }) {
  return /^09\d{9}$/.test(String(value ?? ""))
    ? null
    : <span className="required-marker" aria-hidden="true">*</span>;
}

function NotesRequiredMarker({ value }) {
  return String(value ?? "").trim().length >= 10
    ? null
    : <span className="required-marker" aria-hidden="true">*</span>;
}

function Booking({ modal = false, open = false, onClose = () => {} }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const dialogRef = useRef(null);
  const editingId = searchParams.get("edit");
  const requestedService = searchParams.get("service");
  const access = readAccess();
  const [initialState] = useState(() => loadBookingState(editingId, requestedService, access));
  const [appointments, setAppointments] = useState(initialState.appointments);
  const [form, setForm] = useState(initialState.form);
  const [storageError, setStorageError] = useState(initialState.error);
  const [saveError, setSaveError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);
  const [services, setServices] = useState([]);
  const [pets, setPets] = useState([]);
  const [petsLoading, setPetsLoading] = useState(false);
  const [petsError, setPetsError] = useState("");
  const selectedService = services.find(item =>
    item.id === form.serviceId || item.title === form.service
  ) ?? services[0];

  useEffect(() => {
    if (!modal) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [modal, open]);

  useEffect(() => {
    fetchServices()
      .then(items => {
        setServices(items);
        setForm(current => {
          const service = items.find(item =>
            item.id === current.serviceId || item.title === current.service
          );
          return service
            ? { ...current, serviceId: service.id, service: service.title }
            : current;
        });
      })
      .catch(error => setStorageError(`Unable to load services: ${error.message}`));
  }, []);

  useEffect(() => {
    if (access?.role !== "client") return undefined;
    let active = true;
    setPetsLoading(true);
    fetchMyPets()
      .then(items => {
        if (active) setPets(items);
      })
      .catch(error => {
        if (active) setPetsError(`Unable to load your pet profiles: ${error.message}`);
      })
      .finally(() => {
        if (active) setPetsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [access?.role]);

  useEffect(() => {
    if (editingId || access?.role !== "client") return undefined;
    let active = true;
    fetchBookingContactInfo()
      .then(profile => {
        if (!active) return;
        setForm(current => ({
          ...current,
          ownerName: current.ownerName.trim() ? current.ownerName : profile.username,
          phone: current.phone.trim() ? current.phone : profile.phone,
          email: current.email.trim() ? current.email : profile.email
        }));
      })
      .catch(error => {
        if (active) setProfileError(`Unable to load your profile details: ${error.message}`);
      });
    return () => {
      active = false;
    };
  }, [access?.role, editingId]);

  useEffect(() => {
    if (!saved) return undefined;
    const timer = window.setTimeout(() => navigate("/requests.html", { replace: true }), 700);
    return () => window.clearTimeout(timer);
  }, [saved, navigate]);

  const updateField = event => {
    const { name, value } = event.target;
    setForm(current => ({ ...current, [name]: value }));
    setFormError("");
    if (name === "appointmentDate" || name === "appointmentTime") setSaveError("");
  };

  const handleSubmit = async event => {
    event.preventDefault();
    if (!/^09\d{9}$/.test(form.phone)) {
      setFormError("Enter exactly 11 digits starting with 09.");
      event.currentTarget.elements.phone.focus();
      return;
    }
    if (form.notes.trim().length < 10) {
      setFormError("Please enter at least 10 characters in Notes.");
      event.currentTarget.elements.notes.focus();
      return;
    }
    if (!selectedService) {
      setFormError("Choose an available service.");
      return;
    }

    try {
      const id = editingId || createAppointmentId();
      const previous = appointments.find(item => item.id === id);
      const record = {
        ...form,
        service: selectedService.title,
        serviceId: selectedService.id,
        email: form.email.trim().toLowerCase(),
        id,
        status: previous?.status || "Pending",
        createdAt: previous?.createdAt || new Date().toISOString()
      };
      const savedAppointment = await saveAppointment(record);
      const updatedAppointments = editingId
        ? appointments.map(item => item.id === id ? savedAppointment : item)
        : [...appointments, savedAppointment];
      writeLocalAppointments(updatedAppointments);
      setAppointments(updatedAppointments);
      setSaveError("");
      setStorageError("");
      setSaved(true);
    } catch (error) {
      setSaveError(`Unable to save the appointment: ${error.message}`);
    }
  };

  const inputClass = "booking-input mt-2 w-full rounded-xl border px-3 py-3 font-normal outline-none focus:border-green-500";

  const bookingPage = (
    <main className="booking-page mx-auto max-w-6xl px-5 py-9">
      <div className="booking-card grid overflow-hidden rounded-[2rem] soft-shadow lg:grid-cols-[.72fr_1.28fr]">
        <aside className="relative hidden min-h-[560px] overflow-hidden lg:block">
          <img
            className="absolute inset-0 h-full w-full object-cover"
            src={selectedService?.image}
            alt={selectedService?.title ?? "Veterinary service"}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-green-950/90 via-green-950/20 to-transparent" />
          <div className="absolute bottom-0 p-8 text-white">
            <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur">Appointment request</span>
            <h2 className="mt-3 text-3xl font-black">Let us care for your pet.</h2>
            <p className="mt-2 text-sm leading-6 text-green-50">
              Share the details below. Your request will be saved and available in your appointment list.
            </p>
          </div>
          {saved && !modal && (
            <div className="booking-side-loader" role="status" aria-live="polite">
              <div className="booking-spinner" />
              <p className="text-sm font-bold">Saving appointment...</p>
            </div>
          )}
        </aside>

        <section className="p-6 sm:p-8">
          <p className="booking-eyebrow text-xs font-black uppercase tracking-[.2em]">Online booking</p>
          <h1 className="booking-title mt-2 text-3xl font-black">
            {editingId ? "Update appointment" : "Schedule a visit"}
          </h1>
          <p className="booking-help mt-2 text-sm">Fields marked with * are required.</p>

          {storageError && (
            <p className="booking-error mt-4 rounded-xl px-4 py-3 text-sm font-bold" role="alert">
              {storageError}
            </p>
          )}
          {saveError && (
            <p className="booking-error mt-4 rounded-xl px-4 py-3 text-sm font-bold" role="alert">
              {saveError}
            </p>
          )}
          {profileError && (
            <p className="booking-error mt-4 rounded-xl px-4 py-3 text-sm font-bold" role="alert">
              {profileError} You can still enter your details manually.
            </p>
          )}
          {formError && (
            <p className="booking-error mt-4 rounded-xl px-4 py-3 text-sm font-bold" role="alert">
              {formError}
            </p>
          )}
          {saved && (
            <p className="booking-success mt-4 rounded-xl px-4 py-3 text-sm font-bold" role="status">
              Appointment saved successfully!
            </p>
          )}

          <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
            <label className="text-sm font-bold">
              Owner name <RequiredMarker value={form.ownerName} />
              <input className={inputClass} name="ownerName" placeholder="Juan Dela Cruz" value={form.ownerName} onChange={updateField} required />
            </label>
            <label className="text-sm font-bold">
              Phone number <PhoneRequiredMarker value={form.phone} />
              <input
                className={inputClass}
                name="phone"
                type="tel"
                placeholder="09XX XXX XXXX"
                pattern="09[0-9]{9}"
                title="Enter exactly 11 digits starting with 09"
                value={form.phone}
                onChange={updateField}
                required
              />
            </label>
            <label className="text-sm font-bold">
              Email address <RequiredMarker value={form.email} />
              <input
                className={inputClass}
                name="email"
                type="email"
                placeholder="juan.delacruz@gmail.com"
                value={form.email}
                onChange={updateField}
                readOnly={access?.role === "client"}
                required
              />
            </label>
            {access?.role === "client" && (
              <label className="text-sm font-bold">
                Saved pet profile (optional)
                <select
                  className={inputClass}
                  name="petId"
                  value={form.petId}
                  onChange={event => {
                    const petId = event.target.value;
                    const pet = pets.find(item => item.id === petId);
                    setForm(current => ({
                      ...current,
                      petId,
                      ...(pet ? { petName: pet.name, petType: pet.species } : {})
                    }));
                    setFormError("");
                  }}
                >
                  <option value="">No linked pet (enter details manually)</option>
                  {pets.map(pet => (
                    <option key={pet.id} value={pet.id}>{pet.name} · {pet.species}</option>
                  ))}
                </select>
                {petsLoading && <span className="mt-1 block text-xs font-normal">Loading pet profiles...</span>}
                {petsError && <span className="mt-1 block text-xs font-normal" role="alert">{petsError}</span>}
              </label>
            )}
            <label className="text-sm font-bold">
              Pet name <RequiredMarker value={form.petName} />
              <input className={inputClass} name="petName" placeholder="Example: Brownie" value={form.petName} onChange={updateField} readOnly={Boolean(form.petId)} required />
            </label>
            <label className="text-sm font-bold">
              Pet type <RequiredMarker value={form.petType} />
              <select className={inputClass} name="petType" value={form.petType} onChange={updateField} disabled={Boolean(form.petId)} required>
                <option value="" disabled>Select</option>
                <option>Dog</option>
                <option>Cat</option>
                {form.petType && !["Dog", "Cat"].includes(form.petType) && <option>{form.petType}</option>}
              </select>
            </label>
            <label className="text-sm font-bold">
              Service <RequiredMarker value={form.service} />
              <select
                className={inputClass}
                name="serviceId"
                value={form.serviceId}
                onChange={event => {
                  const service = services.find(item => item.id === event.target.value);
                  setForm(current => ({
                    ...current,
                    serviceId: event.target.value,
                    service: service?.title ?? ""
                  }));
                  setFormError("");
                }}
                required
              >
                <option value="" disabled>Select a service</option>
                {services.map(service => (
                  <option key={service.id} value={service.id}>{service.title}</option>
                ))}
              </select>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-bold">
                Date <RequiredMarker value={form.appointmentDate} />
                <input className={inputClass} name="appointmentDate" type="date" min={todayString()} value={form.appointmentDate} onChange={updateField} required />
              </label>
              <label className="text-sm font-bold">
                Time <RequiredMarker value={form.appointmentTime} />
                <select className={inputClass} name="appointmentTime" value={form.appointmentTime} onChange={updateField} required>
                  {["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"].map(time => (
                    <option key={time}>{time}</option>
                  ))}
                </select>
              </label>
            </div>

            <label className="text-sm font-bold sm:col-span-2">
              Notes <NotesRequiredMarker value={form.notes} />
              <textarea
                className={inputClass}
                name="notes"
                rows="3"
                minLength="10"
                placeholder="Symptoms, grooming preferences, or special requests..."
                value={form.notes}
                onChange={updateField}
                required
              />
            </label>

            <div className="flex items-center gap-3 sm:col-span-2">
              <button
                className="booking-submit rounded-xl px-5 py-3 text-sm font-bold disabled:opacity-70"
                type="submit"
                disabled={saved || Boolean(storageError) || Boolean(saveError)}
              >
                {saved ? "Request saved" : editingId ? "Save changes" : "Request appointment"}
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );

  if (!modal) return bookingPage;
  return (
    <dialog
      className="booking-dialog"
      ref={dialogRef}
      aria-labelledby="booking-dialog-title"
      onClose={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) onClose();
      }}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="booking-dialog-header">
        <h2 id="booking-dialog-title">Book a Visit</h2>
        <button className="booking-dialog-close" type="button" onClick={onClose} aria-label="Close booking">
          ×
        </button>
      </div>
      {bookingPage}
    </dialog>
  );
}

export default Booking;
