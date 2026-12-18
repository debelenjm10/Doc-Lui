import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import cat from "../../assets/cat.jpg";
import dog from "../../assets/dog.jpg";
import {
  cancelRemoteAppointment,
  deleteRemoteAppointment,
  readAppointments,
  refreshAppointments,
  updateRemoteAppointmentStatus,
  writeLocalAppointments
} from "../appointments";
import { readAccess } from "../access";

function loadRequests() {
  try {
    return { appointments: readAppointments(), error: "" };
  } catch (error) {
    return { appointments: [], error: `Unable to load saved appointments: ${error.message}` };
  }
}

function todayString() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function appointmentTimeMinutes(value) {
  const match = String(value ?? "").match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 0;
  let hours = Number(match[1]) % 12;
  if (match[3].toUpperCase() === "PM") hours += 12;
  return hours * 60 + Number(match[2]);
}

function formatRequestTimestamp(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function Requests() {
  const [searchParams] = useSearchParams();
  const focusedAppointmentId = searchParams.get("appointment") || decodeURIComponent(String(window.location.hash ?? "").slice(1));
  const access = readAccess();
  const [initialState] = useState(loadRequests);
  const [appointments, setAppointments] = useState(initialState.appointments);
  const [error, setError] = useState(initialState.error);
  const [notice, setNotice] = useState("");
  const [rescheduleTimes, setRescheduleTimes] = useState({});
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [dateSort, setDateSort] = useState("soonest");
  const [savingAppointmentId, setSavingAppointmentId] = useState(null);
  const [cancellingAppointmentId, setCancellingAppointmentId] = useState(null);
  const [pendingCancellation, setPendingCancellation] = useState(null);
  const [cancelError, setCancelError] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const cancelDialogRef = useRef(null);
  const deleteDialogRef = useRef(null);

  useEffect(() => {
    refreshAppointments()
      .then(setAppointments)
      .catch(saveError => setError(saveError.message));
  }, []);

  useEffect(() => {
    if (!focusedAppointmentId) return;
    setStatusFilter("All");
    setSearchTerm("");
  }, [focusedAppointmentId]);

  useEffect(() => {
    if (!focusedAppointmentId || appointments.length === 0) return;
    const frame = window.requestAnimationFrame(() => {
      const card = document.getElementById(`request-${focusedAppointmentId}`);
      card?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [appointments, focusedAppointmentId]);

  useEffect(() => {
    const dialog = cancelDialogRef.current;
    if (pendingCancellation && dialog && !dialog.open) dialog.showModal();
  }, [pendingCancellation]);

  useEffect(() => {
    const dialog = deleteDialogRef.current;
    if (pendingDelete && dialog && !dialog.open) dialog.showModal();
  }, [pendingDelete]);

  if (!access) return <Navigate to="/login.html" replace />;
  const isAdmin = access.role === "admin";
  const roleAppointments = isAdmin
    ? appointments
    : appointments.filter(item =>
      (access.userId && item.clientId === access.userId)
      || String(item.email ?? "").trim().toLowerCase() === access.email
    );
  const normalizedSearch = searchTerm.trim().toLowerCase();
  const visibleAppointments = roleAppointments
    .filter(item => {
      if (isAdmin && statusFilter !== "All" && (item.status || "Pending") !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return [
        item.ownerName,
        item.petName,
        item.petType,
        item.email,
        item.service
      ].some(value => String(value ?? "").toLowerCase().includes(normalizedSearch));
    })
    .sort((left, right) => {
      const dateOrder = String(left.appointmentDate ?? "").localeCompare(String(right.appointmentDate ?? ""));
      const timeOrder = appointmentTimeMinutes(left.appointmentTime) - appointmentTimeMinutes(right.appointmentTime);
      const direction = isAdmin && dateSort === "soonest" ? 1 : -1;
      return (dateOrder || timeOrder) * direction;
    });

  const updateAppointmentStatus = async (appointment, status, changes = {}) => {
    if (!isAdmin || savingAppointmentId) return;
    setSavingAppointmentId(appointment.id);
    setError("");
    setNotice("");
    try {
      const response = await updateRemoteAppointmentStatus(appointment.id, {
        status,
        appointmentDate: changes.appointmentDate ?? appointment.appointmentDate,
        appointmentTime: changes.appointmentTime ?? appointment.appointmentTime
      });
      const updated = {
        ...appointment,
        ...changes,
        status: response.status,
        adminMessage: status === "Accepted"
          ? "Your appointment request has been accepted."
          : status === "Declined"
            ? "This appointment request could not be accepted. Please contact the clinic to choose another time."
            : "The clinic has rescheduled your visit to the date and time shown."
      };
      const next = appointments.map(item => item.id === appointment.id ? updated : item);
      setAppointments(next);
      let message = response.notification?.message || "Appointment status updated.";
      try {
        writeLocalAppointments(next);
      } catch (cacheError) {
        message += ` Browser cache update failed: ${cacheError.message}`;
      }
      setNotice(message);
    } catch (saveError) {
      setError(`Unable to update the appointment: ${saveError.message}`);
    } finally {
      setSavingAppointmentId(null);
    }
  };

  const openCancelConfirmation = appointment => {
    if (appointment.status !== "Pending" || appointment.appointmentDate < todayString() || cancellingAppointmentId) return;
    setCancelError("");
    setPendingCancellation(appointment);
  };

  const closeCancelConfirmation = () => {
    if (cancellingAppointmentId) return;
    cancelDialogRef.current?.close();
    setPendingCancellation(null);
    setCancelError("");
  };

  const cancelClientAppointment = async () => {
    const appointment = pendingCancellation;
    if (
      !appointment
      || appointment.status !== "Pending"
      || appointment.appointmentDate < todayString()
      || cancellingAppointmentId
    ) return;
    setCancellingAppointmentId(appointment.id);
    setError("");
    setNotice("");
    setCancelError("");
    try {
      const response = await cancelRemoteAppointment(appointment.id);
      const updated = {
        ...appointment,
        status: response.status,
        adminMessage: "Cancelled by client."
      };
      const next = appointments.map(item => item.id === appointment.id ? updated : item);
      setAppointments(next);
      let message = response.notification?.message || "Appointment request cancelled.";
      try {
        writeLocalAppointments(next);
      } catch (cacheError) {
        message += ` Browser cache update failed: ${cacheError.message}`;
      }
      setNotice(message);
      setPendingCancellation(null);
      cancelDialogRef.current?.close();
    } catch (saveError) {
      setCancelError(`Unable to cancel the appointment: ${saveError.message}`);
    } finally {
      setCancellingAppointmentId(null);
    }
  };

  const deleteAppointment = async () => {
    if (!pendingDelete || deleting) return;
    const id = pendingDelete.id;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteRemoteAppointment(id);
      const next = appointments.filter(item => item.id !== id);
      setAppointments(next);
      setError("");
      setPendingDelete(null);
      deleteDialogRef.current?.close();
      try {
        writeLocalAppointments(next);
      } catch (cacheError) {
        setError(`Appointment was deleted, but the browser cache could not be updated: ${cacheError.message}`);
      }
    } catch (saveError) {
      setDeleteError(`Unable to delete the appointment: ${saveError.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const decideAppointment = (appointment, status) => {
    updateAppointmentStatus(appointment, status);
  };

  const rescheduleAppointment = appointment => {
    const slot = rescheduleTimes[appointment.id] ?? {
      date: appointment.appointmentDate,
      time: appointment.appointmentTime
    };
    if (!slot.date || !slot.time || slot.date < todayString()) {
      setError("Choose a valid date and time before rescheduling.");
      return;
    }
    if (slot.date === appointment.appointmentDate && slot.time === appointment.appointmentTime) {
      setError("Choose a different date or time before rescheduling.");
      return;
    }
    updateAppointmentStatus(appointment, "Rescheduled", {
      appointmentDate: slot.date,
      appointmentTime: slot.time
    });
  };

  if (!isAdmin && !access.email) return <Navigate to="/login.html" replace />;

  return (
    <main className="requests-page mx-auto w-full max-w-6xl px-5 py-10">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="requests-eyebrow text-xs font-black uppercase tracking-[.2em]">
            {isAdmin ? "Admin / owner" : "Client portal"}
          </p>
          <h1 className="requests-title mt-2 text-3xl font-black">
            {isAdmin ? "Appointment requests" : "My appointment history"}
          </h1>
        </div>
      </div>

      {isAdmin ? (
        <div className="request-filters mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)]">
          <label className="min-w-0 text-xs font-bold">
            Filter by status
            <select
              className="request-reschedule-input mt-1 w-full rounded-lg border px-3 py-2"
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
            >
              {["All", "Pending", "Accepted", "Rescheduled", "Declined", "Cancelled"].map(status => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
          <label className="min-w-0 text-xs font-bold">
            Search requests
            <input
              className="request-reschedule-input mt-1 w-full rounded-lg border px-3 py-2"
              type="search"
              value={searchTerm}
              onChange={event => setSearchTerm(event.target.value)}
              placeholder="Owner, pet, email, service"
            />
          </label>
          <label className="min-w-0 text-xs font-bold">
            Sort by appointment date
            <select
              className="request-reschedule-input mt-1 w-full rounded-lg border px-3 py-2"
              value={dateSort}
              onChange={event => setDateSort(event.target.value)}
            >
              <option value="soonest">Soonest first</option>
              <option value="latest">Latest first</option>
            </select>
          </label>
        </div>
      ) : (
        <p className="requests-empty-message mt-4 text-sm">
          Pending requests can be edited, and future pending requests can be cancelled here. Contact the clinic to change accepted or rescheduled visits.
        </p>
      )}

      {isAdmin && (
        <p className="requests-empty-message mt-3 text-sm" role="status">
          Showing {visibleAppointments.length} of {roleAppointments.length} appointment requests.
        </p>
      )}

      {notice && <p className="request-client-message mt-4 rounded-xl px-4 py-3 text-sm font-bold" role="status">{notice}</p>}
      {error && <p className="requests-error mt-5 rounded-xl px-4 py-3 text-sm font-bold" role="alert">{error}</p>}

      <div className="mt-7 grid gap-4 md:grid-cols-2">
        {visibleAppointments.map(appointment => {
          const index = roleAppointments.findIndex(item => item.id === appointment.id);
          const petType = String(appointment.petType ?? "").trim().toLowerCase();
          const petImage = petType === "cat" ? cat : petType === "dog" ? dog : null;
          const status = appointment.status || "Pending";
          const requestedAt = formatRequestTimestamp(appointment.createdAt);
          const canAdminReschedule = ["Pending", "Accepted", "Rescheduled"].includes(status);
          const canClientCancel = !isAdmin
            && status === "Pending"
            && appointment.appointmentDate >= todayString();
          const canClientDelete = !isAdmin
            && ["Cancelled", "Accepted", "Rescheduled", "Declined"].includes(status);
          const rescheduleSlot = rescheduleTimes[appointment.id] ?? {
            date: appointment.appointmentDate,
            time: appointment.appointmentTime
          };
          return (
            <article
              id={`request-${appointment.id}`}
              className={`request-card overflow-hidden rounded-2xl border soft-shadow${focusedAppointmentId === appointment.id ? " request-card-focused" : ""}`}
              key={appointment.id}
            >
              <div className="grid sm:grid-cols-[120px_minmax(0,1fr)]">
                {petImage ? (
                  <img
                    className="request-pet-image h-36 w-full object-cover sm:h-full sm:min-h-[220px]"
                    src={petImage}
                    alt={`${petType} named ${appointment.petName}`}
                  />
                ) : (
                  <div className="request-pet-placeholder flex h-36 items-center justify-center text-4xl sm:h-full sm:min-h-[220px]" aria-label={`${appointment.petType} pet`}>
                    🐾
                  </div>
                )}
                <div className="min-w-0 p-5">
                  <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="request-service break-words text-xs font-bold uppercase tracking-wider">{appointment.service}</p>
                      <h2 className="request-card-title mt-1 text-lg font-bold">Request #{index + 1}</h2>
                    </div>
                    <span className={`request-status status-${status.toLowerCase()} max-w-full shrink-0 whitespace-normal break-words rounded-full px-2.5 py-1 text-xs font-bold`}>{status}</span>
                  </div>
                  <div className="request-details mt-2 space-y-1 break-words text-sm">
                    <p><strong>Owner:</strong> {appointment.ownerName}</p>
                    <p><strong>Pet:</strong> {appointment.petName}</p>
                    <p><strong>Pet type:</strong> {appointment.petType}</p>
                    <p>{appointment.appointmentDate} at {appointment.appointmentTime}</p>
                    {requestedAt && <p><strong>Requested on:</strong> {requestedAt}</p>}
                    {isAdmin && <p><strong>Email:</strong> {appointment.email}</p>}
                    {appointment.notes && (
                      <p className="request-notes mt-2 rounded-lg px-3 py-2 leading-5">
                        <strong>Notes:</strong> {appointment.notes}
                      </p>
                    )}
                  </div>
                  {!isAdmin && appointment.adminMessage && (
                    <p className={`request-client-message status-${status.toLowerCase()} mt-3 rounded-lg px-3 py-2 text-sm`} role="status">
                      {appointment.adminMessage}
                    </p>
                  )}
                  {isAdmin ? (
                    <div className="request-admin-actions mt-4">
                      <div className="flex flex-wrap gap-2">
                        {status === "Pending" && (
                          <>
                            <button
                              className="request-accept rounded-lg px-3 py-2 text-xs font-bold"
                              type="button"
                              disabled={savingAppointmentId === appointment.id}
                              onClick={() => decideAppointment(appointment, "Accepted")}
                            >
                              Accept
                            </button>
                            <button
                              className="request-decline rounded-lg px-3 py-2 text-xs font-bold"
                              type="button"
                              disabled={savingAppointmentId === appointment.id}
                              onClick={() => decideAppointment(appointment, "Declined")}
                            >
                              Decline
                            </button>
                          </>
                        )}
                        <button
                          className="request-delete rounded-lg px-3 py-2 text-xs font-bold"
                          type="button"
                          aria-label={`Delete appointment request for ${appointment.petName || "this pet"}`}
                          title="Delete appointment"
                          onClick={() => {
                            setDeleteError("");
                            setPendingDelete(appointment);
                          }}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                          </svg>
                        </button>
                      </div>
                      {canAdminReschedule && (
                        <div className="request-reschedule-form mt-3 grid grid-cols-1 items-end gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
                          <label className="min-w-0 text-xs font-bold">
                            New date
                            <input
                              className="request-reschedule-input mt-1 w-full min-w-0 rounded-lg border px-2 py-2"
                              type="date"
                              min={todayString()}
                              value={rescheduleSlot.date ?? ""}
                              onChange={event => setRescheduleTimes(current => ({
                                ...current,
                                [appointment.id]: { ...rescheduleSlot, date: event.target.value }
                              }))}
                            />
                          </label>
                          <label className="min-w-0 text-xs font-bold">
                            New time
                            <select
                              className="request-reschedule-input mt-1 w-full min-w-0 rounded-lg border px-2 py-2"
                              value={rescheduleSlot.time ?? ""}
                              onChange={event => setRescheduleTimes(current => ({
                                ...current,
                                [appointment.id]: { ...rescheduleSlot, time: event.target.value }
                              }))}
                            >
                              {["9:00 AM", "10:00 AM", "11:00 AM", "1:00 PM", "2:00 PM", "3:00 PM", "4:00 PM"].map(time => (
                                <option key={time}>{time}</option>
                              ))}
                            </select>
                          </label>
                          <button
                            className="request-reschedule w-full whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold sm:col-span-2 xl:col-span-1 xl:w-auto"
                            type="button"
                            disabled={savingAppointmentId === appointment.id}
                            onClick={() => rescheduleAppointment(appointment)}
                          >
                            {savingAppointmentId === appointment.id ? "Saving..." : "Reschedule"}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {(appointment.status === "Pending" || !appointment.status) && (
                        <Link
                          className="request-edit rounded-lg border px-3 py-2 text-xs font-bold hover:border-green-500"
                          to={`/booking.html?edit=${encodeURIComponent(appointment.id)}`}
                        >
                          Edit request
                        </Link>
                      )}
                      {canClientCancel && (
                        <button
                          className="request-decline rounded-lg px-3 py-2 text-xs font-bold"
                          type="button"
                          disabled={cancellingAppointmentId === appointment.id}
                          onClick={() => openCancelConfirmation(appointment)}
                        >
                          {cancellingAppointmentId === appointment.id ? "Cancelling..." : "Cancel request"}
                        </button>
                      )}
                      {canClientDelete && (
                        <button
                          className="request-delete rounded-lg px-3 py-2 text-xs font-bold"
                          type="button"
                          aria-label={`Delete appointment request for ${appointment.petName || "this pet"}`}
                          onClick={() => {
                            setDeleteError("");
                            setPendingDelete(appointment);
                          }}
                        >
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                          </svg>
                          Delete request
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
        {visibleAppointments.length === 0 && !error && (
          <div className="requests-empty rounded-2xl border border-dashed p-8 text-center md:col-span-2">
            <p className="requests-empty-title font-bold">
              {roleAppointments.length > 0 ? "No requests match these filters" : "No appointments yet"}
            </p>
            <p className="requests-empty-message mt-1 text-sm">
              {roleAppointments.length > 0
                ? "Try changing the status filter or search terms."
                : isAdmin
                ? "Client booking requests will appear here."
                : "Book a visit with this email address to see your requests here."}
            </p>
          </div>
        )}
      </div>
      <dialog
        className="request-delete-dialog"
        ref={deleteDialogRef}
        aria-labelledby="request-delete-title"
        aria-describedby="request-delete-description"
        onCancel={event => {
          if (deleting) {
            event.preventDefault();
            return;
          }
          setPendingDelete(null);
          setDeleteError("");
        }}
        onClose={() => {
          setPendingDelete(null);
          setDeleteError("");
        }}
      >
        {pendingDelete && (
          <div className="request-delete-dialog-content">
            <h2 id="request-delete-title">Delete appointment request?</h2>
            <p id="request-delete-description">
              This will permanently delete the request for {pendingDelete.petName || "this pet"}. This action cannot be undone.
            </p>
            {deleteError && <p className="request-delete-dialog-error" role="alert">{deleteError}</p>}
            <div className="request-delete-dialog-actions">
              <button
                className="request-delete-cancel"
                type="button"
                disabled={deleting}
                onClick={() => {
                  deleteDialogRef.current?.close();
                  setPendingDelete(null);
                  setDeleteError("");
                }}
              >
                Cancel
              </button>
              <button
                className="request-delete-confirm"
                type="button"
                disabled={deleting}
                onClick={deleteAppointment}
              >
                {deleting ? "Deleting..." : "Delete request"}
              </button>
            </div>
          </div>
        )}
      </dialog>
      <dialog
        className="logout-confirm-dialog request-cancel-dialog"
        ref={cancelDialogRef}
        aria-labelledby="request-cancel-title"
        aria-describedby="request-cancel-description"
        onCancel={event => {
          event.preventDefault();
          closeCancelConfirmation();
        }}
        onClick={event => {
          if (event.target === event.currentTarget) closeCancelConfirmation();
        }}
        onClose={() => {
          setPendingCancellation(null);
          setCancelError("");
        }}
      >
        {pendingCancellation && (
          <>
            <button
              className="logout-confirm-close"
              type="button"
              aria-label="Close cancellation confirmation"
              onClick={closeCancelConfirmation}
              disabled={Boolean(cancellingAppointmentId)}
            >
              ×
            </button>
            <div className="logout-confirm-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <circle cx="12" cy="12" r="9" />
                <path d="m9 9 6 6m0-6-6 6" />
              </svg>
            </div>
            <h2 id="request-cancel-title">Cancel appointment request?</h2>
            <p id="request-cancel-description">
              Cancel the pending request for {pendingCancellation.petName || "this pet"}? It will remain in your appointment history as Cancelled.
            </p>
            {cancelError && <p className="logout-confirm-error" role="alert">{cancelError}</p>}
            <div className="logout-confirm-actions">
              <button
                className="logout-confirm-cancel"
                type="button"
                onClick={closeCancelConfirmation}
                disabled={Boolean(cancellingAppointmentId)}
              >
                Keep request
              </button>
              <button
                className="logout-confirm-submit"
                type="button"
                onClick={cancelClientAppointment}
                disabled={Boolean(cancellingAppointmentId)}
              >
                {cancellingAppointmentId ? "Cancelling..." : "Cancel request"}
              </button>
            </div>
          </>
        )}
      </dialog>
    </main>
  );
}

export default Requests;
