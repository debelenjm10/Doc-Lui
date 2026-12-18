import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { refreshAppointments } from "../appointments";

function monthInputValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function dateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function AdminCalendar() {
  const [appointments, setAppointments] = useState([]);
  const [month, setMonth] = useState(() => monthInputValue(new Date()));
  const [selectedDate, setSelectedDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    refreshAppointments()
      .then(items => {
        if (active) setAppointments(items);
      })
      .catch(loadError => {
        if (active) setError(`Unable to load appointments: ${loadError.message}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const calendar = useMemo(() => {
    const [year, monthNumber] = month.split("-").map(Number);
    const monthIndex = monthNumber - 1;
    const firstWeekday = new Date(year, monthIndex, 1).getDay();
    const daysInMonth = new Date(year, monthNumber, 0).getDate();
    const appointmentsByDate = new Map();
    for (const appointment of appointments) {
      const key = String(appointment.appointmentDate ?? "");
      if (!key.startsWith(month)) continue;
      const dayItems = appointmentsByDate.get(key) ?? [];
      dayItems.push(appointment);
      appointmentsByDate.set(key, dayItems);
    }
    return {
      year,
      monthIndex,
      firstWeekday,
      daysInMonth,
      appointmentsByDate
    };
  }, [appointments, month]);

  const selectedAppointments = selectedDate
    ? calendar.appointmentsByDate.get(selectedDate) ?? []
    : [];
  const monthLabel = new Date(calendar.year, calendar.monthIndex, 1)
    .toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const cells = [
    ...Array.from({ length: calendar.firstWeekday }, (_, index) => ({ key: `blank-${index}` })),
    ...Array.from({ length: calendar.daysInMonth }, (_, index) => {
      const day = index + 1;
      const key = dateKey(calendar.year, calendar.monthIndex, day);
      return { key, day, appointments: calendar.appointmentsByDate.get(key) ?? [] };
    })
  ];

  const moveMonth = offset => {
    const date = new Date(calendar.year, calendar.monthIndex + offset, 1);
    setMonth(monthInputValue(date));
    setSelectedDate("");
  };

  return (
    <main className="admin-calendar-page px-5 py-8">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">ADMIN SCHEDULE</p>
          <h1>Appointment calendar</h1>
          <p>Browse client requests by date and open the appointment list to confirm or reschedule.</p>
        </div>
        <Link className="admin-primary-link" to="/requests.html">Manage requests</Link>
      </header>
      {error && <p className="admin-error mt-5" role="alert">{error}</p>}
      <section className="admin-calendar-card mt-6" aria-busy={loading}>
        <div className="calendar-toolbar">
          <div className="calendar-month-controls">
            <button type="button" aria-label="Previous month" onClick={() => moveMonth(-1)}>‹</button>
            <h2>{monthLabel}</h2>
            <button type="button" aria-label="Next month" onClick={() => moveMonth(1)}>›</button>
          </div>
          <input
            type="month"
            aria-label="Choose calendar month"
            value={month}
            onChange={event => {
              setMonth(event.target.value);
              setSelectedDate("");
            }}
          />
        </div>
        <div className="calendar-grid" role="grid" aria-label={`${monthLabel} appointments`}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(day => (
            <div className="calendar-weekday" role="columnheader" key={day}>{day}</div>
          ))}
          {cells.map(cell => cell.day ? (
            <button
              className={`calendar-day${cell.key === selectedDate ? " is-selected" : ""}${cell.appointments.length ? " has-appointments" : ""}`}
              type="button"
              role="gridcell"
              key={cell.key}
              aria-pressed={cell.key === selectedDate}
              aria-label={`${monthLabel} ${cell.day}, ${cell.appointments.length} appointments`}
              onClick={() => setSelectedDate(cell.key)}
            >
              <span>{cell.day}</span>
              {cell.appointments.length > 0 && <small>{cell.appointments.length} request{cell.appointments.length === 1 ? "" : "s"}</small>}
            </button>
          ) : (
            <div className="calendar-day calendar-day-empty" role="gridcell" key={cell.key} />
          ))}
        </div>
      </section>
      <section className="calendar-appointments mt-6" aria-live="polite">
        <h2>{selectedDate ? `Requests for ${selectedDate}` : "Select a date"}</h2>
        {!selectedDate ? (
          <p>Choose a day on the calendar to see its appointment requests.</p>
        ) : selectedAppointments.length === 0 ? (
          <p>No appointment requests for this date.</p>
        ) : (
          <div className="calendar-request-list">
            {selectedAppointments
              .slice()
              .sort((left, right) => String(left.appointmentTime).localeCompare(String(right.appointmentTime)))
              .map(appointment => (
                <article className="calendar-request-card" key={appointment.id}>
                  <div>
                    <strong>{appointment.appointmentTime} · {appointment.ownerName}</strong>
                    <p>{appointment.petName} ({appointment.petType}) · {appointment.service}</p>
                    <p>{appointment.email} · {appointment.status}</p>
                  </div>
                  <Link
                    to={`/requests.html?appointment=${encodeURIComponent(appointment.id)}#${encodeURIComponent(appointment.id)}`}
                  >
                    Open request
                  </Link>
                </article>
              ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default AdminCalendar;
