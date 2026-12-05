import "dotenv/config";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import cookieParser from "cookie-parser";
import express from "express";
import multer from "multer";
import mysql from "mysql2/promise";
import nodemailer from "nodemailer";

const root = dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3001);
const sessionCookie = "doclui_session";
const sessionLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const imageTypes = new Set(["image/avif", "image/gif", "image/jpeg", "image/png", "image/webp"]);
const mysqlHost = String(process.env.MYSQL_HOST ?? "").trim().toLowerCase();
const isLocalMysqlHost = ["localhost", "127.0.0.1", "::1"].includes(mysqlHost);
const pool = mysql.createPool({
  host: process.env.MYSQL_HOST,
  port: Number(process.env.MYSQL_PORT || 3306),
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE || "doc_lui",
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  allowPublicKeyRetrieval: process.env.NODE_ENV !== "production" && isLocalMysqlHost
});

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function normalize(value) {
  return String(value ?? "").trim().toLowerCase();
}

function requireText(value, label, maxLength) {
  const text = String(value ?? "").trim();
  if (!text || text.length > maxLength) {
    throw new HttpError(400, `Enter a valid ${label}.`);
  }
  return text;
}

function createSmtpTransporter() {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD || !SMTP_FROM) {
    throw new HttpError(503, "Email delivery is not configured. Set the SMTP variables on the server.");
  }
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000
  });
}

async function sendAppointmentNotification(appointment, status, appointmentDate, appointmentTime) {
  if (!appointment.owner_email) {
    return { sent: false, message: "Appointment updated, but the client has no email address on file." };
  }

  const statusMessages = {
    Accepted: {
      subject: "Your Doc Lui appointment request was accepted",
      message: "Your appointment request has been accepted."
    },
    Declined: {
      subject: "Update on your Doc Lui appointment request",
      message: "Your appointment request could not be accepted. Please contact the clinic to choose another time."
    },
    Rescheduled: {
      subject: "Your Doc Lui appointment was rescheduled",
      message: "The clinic has rescheduled your visit."
    },
    Cancelled: {
      subject: "Your Doc Lui appointment request was cancelled",
      message: "Your appointment request has been cancelled."
    }
  };
  const content = statusMessages[status];
  if (!content) throw new Error(`Unsupported appointment notification status: ${status}`);

  try {
    const transporter = createSmtpTransporter();
    await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to: appointment.owner_email,
      subject: content.subject,
      text: [
        `Hello ${appointment.owner_name || "there"},`,
        "",
        content.message,
        `Pet: ${appointment.pet_name}`,
        `Service: ${appointment.service_name}`,
        `Date: ${appointmentDate}`,
        `Time: ${appointmentTime}`,
        "",
        "Doc Lui Veterinary Clinic"
      ].join("\n")
    });
    return { sent: true, message: "Client notification email sent." };
  } catch (error) {
    if (error instanceof HttpError && error.status === 503) {
      return {
        sent: false,
        message: "Appointment updated, but SMTP is not configured, so no client email was sent."
      };
    }
    console.error("Unable to send appointment notification email.", error);
    return {
      sent: false,
      message: "Appointment updated, but the client email could not be sent. Check SMTP settings and server logs."
    };
  }
}

function publicUser(user) {
  return {
    id: user.id,
    role: user.role,
    email: user.email,
    username: user.username
  };
}

function setSessionCookie(res, token) {
  res.cookie(sessionCookie, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: sessionLifetimeMs
  });
}

async function loadUser(req, res, next) {
  try {
    const token = req.cookies[sessionCookie];
    if (!token) {
      req.user = null;
      return next();
    }

    const [rows] = await pool.execute(
      `SELECT p.id, p.username, p.email, p.role
       FROM web_sessions s
       JOIN profiles p ON p.id = s.profile_id
       WHERE s.token_hash = ? AND s.expires_at > CURRENT_TIMESTAMP`,
      [hashToken(token)]
    );
    req.user = rows[0] ?? null;
    if (!req.user) res.clearCookie(sessionCookie, { path: "/" });
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) return next(new HttpError(401, "Log in to continue."));
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) return next(new HttpError(401, "Log in to continue."));
  if (req.user.role !== "admin") return next(new HttpError(403, "Administrator access is required."));
  return next();
}

async function createSession(user, res) {
  const token = randomBytes(32).toString("hex");
  await pool.execute(
    "INSERT INTO web_sessions (token_hash, profile_id, expires_at) VALUES (?, ?, ?)",
    [hashToken(token), user.id, new Date(Date.now() + sessionLifetimeMs)]
  );
  setSessionCookie(res, token);
}

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(loadUser);

app.get("/api/health", async (req, res) => {
  await pool.query("SELECT 1");
  res.json({ ok: true, database: "mysql" });
});

app.get("/api/auth/session", (req, res) => {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

app.post("/api/auth/signup", async (req, res) => {
  const username = requireText(req.body.username, "username", 80);
  const email = normalize(req.body.email);
  const password = String(req.body.password ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  if (password.length < 8 || password.length > 200) {
    throw new HttpError(400, "Use a password with at least 8 characters.");
  }

  const user = {
    id: randomUUID(),
    username,
    email,
    role: "client"
  };
  try {
    await pool.execute(
      `INSERT INTO profiles
        (id, username, normalized_username, email, role, password_hash)
       VALUES (?, ?, ?, ?, 'client', ?)`,
      [user.id, username, normalize(username), email, await bcrypt.hash(password, 12)]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw new HttpError(409, "That username or email is already registered.");
    }
    throw error;
  }
  await createSession(user, res);
  res.status(201).json({ user: publicUser(user) });
});

app.post("/api/auth/login", async (req, res) => {
  const identifier = normalize(req.body.identifier);
  const password = String(req.body.password ?? "");
  const role = req.body.role;
  if (!identifier || !password || !["client", "admin"].includes(role)) {
    throw new HttpError(400, "Enter your account details.");
  }

  const [rows] = await pool.execute(
    `SELECT id, username, email, role, password_hash
     FROM profiles
     WHERE (email = ? OR normalized_username = ?) AND role = ?
     LIMIT 1`,
    [identifier, identifier, role]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, "Email or password is incorrect.");
  }
  await createSession(user, res);
  res.json({ user: publicUser(user) });
});

app.post("/api/auth/logout", async (req, res) => {
  const token = req.cookies[sessionCookie];
  if (token) await pool.execute("DELETE FROM web_sessions WHERE token_hash = ?", [hashToken(token)]);
  res.clearCookie(sessionCookie, { path: "/" });
  res.json({ ok: true });
});

app.get("/api/profile", requireAuth, async (req, res) => {
  const [rows] = await pool.execute(
    "SELECT username, email, phone, address FROM profiles WHERE id = ?",
    [req.user.id]
  );
  if (!rows[0]) throw new HttpError(404, "Your profile could not be found.");
  res.json({ ...rows[0], userId: req.user.id });
});

app.put("/api/profile", requireAuth, async (req, res) => {
  const username = requireText(req.body.username, "username", 80);
  const email = normalize(req.body.email);
  const phone = String(req.body.phone ?? "").trim().slice(0, 40);
  const address = String(req.body.address ?? "").trim().slice(0, 500);
  const currentPassword = String(req.body.currentPassword ?? "");
  const password = String(req.body.password ?? "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new HttpError(400, "Enter a valid email address.");
  }

  const [rows] = await pool.execute(
    "SELECT password_hash FROM profiles WHERE id = ?",
    [req.user.id]
  );
  if (!rows[0]) throw new HttpError(404, "Your profile could not be found.");
  if (password) {
    if (password.length < 8 || password.length > 200) {
      throw new HttpError(400, "Use a password with at least 8 characters.");
    }
    if (!(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      throw new HttpError(401, "Your current password is incorrect.");
    }
  }

  const passwordHash = password ? await bcrypt.hash(password, 12) : rows[0].password_hash;
  try {
    await pool.execute(
      `UPDATE profiles
       SET username = ?, normalized_username = ?, email = ?, phone = ?, address = ?, password_hash = ?
       WHERE id = ?`,
      [username, normalize(username), email, phone, address, passwordHash, req.user.id]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      throw new HttpError(409, "That username or email is already in use.");
    }
    throw error;
  }
  const [updated] = await pool.execute(
    "SELECT id, username, email, role FROM profiles WHERE id = ?",
    [req.user.id]
  );
  res.json({ ...publicUser(updated[0]), passwordChanged: Boolean(password) });
});

app.post("/api/auth/password-reset/request", async (req, res) => {
  const identifier = normalize(req.body.identifier);
  const role = req.body.role;
  if (!identifier || !["client", "admin"].includes(role)) {
    throw new HttpError(400, "Enter the email address or username for your account.");
  }
  const [rows] = await pool.execute(
    `SELECT id, email FROM profiles
     WHERE (email = ? OR normalized_username = ?) AND role = ?
     LIMIT 1`,
    [identifier, identifier, role]
  );
  if (!rows[0]) {
    res.json({ message: "If an account matches those details, a password reset email will be sent." });
    return;
  }

  const transporter = createSmtpTransporter();
  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await pool.execute("DELETE FROM password_resets WHERE profile_id = ?", [rows[0].id]);
  await pool.execute(
    "INSERT INTO password_resets (token_hash, profile_id, expires_at) VALUES (?, ?, ?)",
    [tokenHash, rows[0].id, expiresAt]
  );

  const appUrl = process.env.APP_URL || "http://localhost:5173/Doc-Lui/";
  const resetUrl = new URL(`reset-password.html?token=${encodeURIComponent(token)}`, appUrl.endsWith("/") ? appUrl : `${appUrl}/`);
  try {
    await transporter.sendMail({
      from: SMTP_FROM,
      to: rows[0].email,
      subject: "Reset your Doc Lui password",
      text: `Use this link within one hour to reset your password: ${resetUrl}`
    });
  } catch (error) {
    await pool.execute("DELETE FROM password_resets WHERE token_hash = ?", [tokenHash]);
    throw new HttpError(502, `Unable to send the password-reset email: ${error.message}`);
  }
  res.json({ message: "If an account matches those details, a password reset email will be sent." });
});

app.post("/api/auth/password-reset/validate", async (req, res) => {
  const token = String(req.body.token ?? "");
  if (!token) {
    res.json({ valid: false });
    return;
  }
  const [rows] = await pool.execute(
    "SELECT token_hash FROM password_resets WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP",
    [hashToken(token)]
  );
  res.json({ valid: Boolean(rows[0]) });
});

app.post("/api/auth/password-reset/complete", async (req, res) => {
  const token = String(req.body.token ?? "");
  const password = String(req.body.password ?? "");
  if (password.length < 8 || password.length > 200) {
    throw new HttpError(400, "Use a password with at least 8 characters.");
  }
  const tokenHash = hashToken(token);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      "SELECT profile_id FROM password_resets WHERE token_hash = ? AND expires_at > CURRENT_TIMESTAMP FOR UPDATE",
      [tokenHash]
    );
    if (!rows[0]) throw new HttpError(400, "This password reset link is invalid or has expired.");
    await connection.execute(
      "UPDATE profiles SET password_hash = ? WHERE id = ?",
      [await bcrypt.hash(password, 12), rows[0].profile_id]
    );
    await connection.execute("DELETE FROM password_resets WHERE profile_id = ?", [rows[0].profile_id]);
    await connection.execute("DELETE FROM web_sessions WHERE profile_id = ?", [rows[0].profile_id]);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.clearCookie(sessionCookie, { path: "/" });
  res.json({ ok: true });
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

app.post("/api/catalog-images/:category", requireAdmin, imageUpload.single("file"), async (req, res) => {
  const { category } = req.params;
  const file = req.file;
  if (!["services", "medicines"].includes(category)) throw new HttpError(400, "Invalid catalog image category.");
  if (!file || !imageTypes.has(file.mimetype)) {
    throw new HttpError(400, "Choose a supported image that is 5 MB or smaller.");
  }
  const id = randomUUID();
  await pool.execute(
    "INSERT INTO catalog_images (id, category, mime_type, image_data) VALUES (?, ?, ?, ?)",
    [id, category, file.mimetype, file.buffer]
  );
  res.status(201).json({ path: `${category}/${id}` });
});

app.get("/api/catalog-images/:category/:id", async (req, res) => {
  if (!["services", "medicines"].includes(req.params.category)) throw new HttpError(404, "Image not found.");
  const [rows] = await pool.execute(
    "SELECT mime_type, image_data FROM catalog_images WHERE id = ? AND category = ?",
    [req.params.id, req.params.category]
  );
  if (!rows[0]) throw new HttpError(404, "Image not found.");
  res.type(rows[0].mime_type).set("Cache-Control", "public, max-age=3600").send(rows[0].image_data);
});

app.delete("/api/catalog-images", requireAdmin, async (req, res) => {
  const match = String(req.query.path ?? "").match(/^(services|medicines)\/([0-9a-f-]{36})$/i);
  if (match) {
    await pool.execute("DELETE FROM catalog_images WHERE category = ? AND id = ?", [match[1], match[2]]);
  }
  res.json({ ok: true });
});

app.get("/api/services", async (req, res) => {
  const includeInactive = req.query.includeInactive === "true" && req.user?.role === "admin";
  const [rows] = await pool.execute(
    `SELECT id, title, category, description, image_path, is_active, display_order
     FROM services ${includeInactive ? "" : "WHERE is_active = TRUE"}
     ORDER BY display_order, title`
  );
  res.json(rows);
});

app.post("/api/services", requireAdmin, async (req, res) => {
  const title = requireText(req.body.title, "service name", 120);
  const category = requireText(req.body.category, "service category", 80);
  const description = requireText(req.body.description, "service description", 1000);
  const imagePath = String(req.body.image_path ?? "").slice(0, 100);
  const id = randomUUID();
  try {
    await pool.execute(
      `INSERT INTO services (id, title, category, description, image_path)
       VALUES (?, ?, ?, ?, ?)`,
      [id, title, category, description, imagePath]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") throw new HttpError(409, "A service with that name already exists.");
    throw error;
  }
  const [rows] = await pool.execute("SELECT * FROM services WHERE id = ?", [id]);
  res.status(201).json(rows[0]);
});

app.patch("/api/services/:id/availability", requireAdmin, async (req, res) => {
  if (typeof req.body.is_active !== "boolean") throw new HttpError(400, "Choose a valid availability.");
  const [result] = await pool.execute("UPDATE services SET is_active = ? WHERE id = ?", [req.body.is_active, req.params.id]);
  if (!result.affectedRows) throw new HttpError(404, "Service not found.");
  const [rows] = await pool.execute("SELECT * FROM services WHERE id = ?", [req.params.id]);
  res.json(rows[0]);
});

app.delete("/api/services/:id", requireAdmin, async (req, res) => {
  const [rows] = await pool.execute("SELECT image_path FROM services WHERE id = ?", [req.params.id]);
  if (!rows[0]) throw new HttpError(404, "Service not found.");
  try {
    await pool.execute("DELETE FROM services WHERE id = ?", [req.params.id]);
  } catch (error) {
    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      throw new HttpError(409, "This service is linked to existing appointments. Mark it not available instead of deleting it.");
    }
    throw error;
  }
  await deleteCatalogImage(rows[0].image_path);
  res.json({ ok: true });
});

app.get("/api/medicines", async (req, res) => {
  const [rows] = await pool.execute(
    "SELECT id, name, purpose, image_path, availability, display_order FROM medicines ORDER BY display_order, name"
  );
  res.json(rows);
});

app.post("/api/medicines", requireAdmin, async (req, res) => {
  const name = requireText(req.body.name, "medicine name", 120);
  const purpose = requireText(req.body.purpose, "medicine purpose", 1000);
  const imagePath = String(req.body.image_path ?? "").slice(0, 100);
  const id = randomUUID();
  try {
    await pool.execute(
      "INSERT INTO medicines (id, name, purpose, image_path) VALUES (?, ?, ?, ?)",
      [id, name, purpose, imagePath]
    );
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") throw new HttpError(409, "A medicine with that name already exists.");
    throw error;
  }
  const [rows] = await pool.execute(
    "SELECT id, name, purpose, image_path, availability, display_order FROM medicines WHERE id = ?",
    [id]
  );
  res.status(201).json(rows[0]);
});

app.patch("/api/medicines/:id/availability", requireAdmin, async (req, res) => {
  if (!["available", "out_of_stock"].includes(req.body.availability)) {
    throw new HttpError(400, "Choose a valid availability.");
  }
  const [result] = await pool.execute(
    "UPDATE medicines SET availability = ? WHERE id = ?",
    [req.body.availability, req.params.id]
  );
  if (!result.affectedRows) throw new HttpError(404, "Medicine not found.");
  const [rows] = await pool.execute(
    "SELECT id, name, purpose, image_path, availability, display_order FROM medicines WHERE id = ?",
    [req.params.id]
  );
  res.json(rows[0]);
});

app.delete("/api/medicines/:id", requireAdmin, async (req, res) => {
  const [rows] = await pool.execute("SELECT image_path FROM medicines WHERE id = ?", [req.params.id]);
  if (!rows[0]) throw new HttpError(404, "Medicine not found.");
  await pool.execute("DELETE FROM medicines WHERE id = ?", [req.params.id]);
  await deleteCatalogImage(rows[0].image_path);
  res.json({ ok: true });
});

async function deleteCatalogImage(path) {
  const match = String(path ?? "").match(/^(services|medicines)\/([0-9a-f-]{36})$/i);
  if (match) {
    await pool.execute("DELETE FROM catalog_images WHERE category = ? AND id = ?", [match[1], match[2]]);
  }
}

function sqlTime(value) {
  const text = String(value ?? "").trim();
  const displayTime = text.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (displayTime) {
    let hours = Number(displayTime[1]) % 12;
    if (displayTime[3].toUpperCase() === "PM") hours += 12;
    return `${String(hours).padStart(2, "0")}:${displayTime[2]}:00`;
  }
  if (/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(text)) {
    return text.length === 5 ? `${text}:00` : text;
  }
  throw new HttpError(400, "Enter a valid appointment time.");
}

function validSqlDate(value) {
  const text = String(value ?? "");
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!match) return false;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return date.toISOString().slice(0, 10) === text;
}

function localDateString() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

app.get("/api/appointments", requireAuth, async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT id, client_id, owner_name, owner_phone, owner_email, pet_name, pet_type,
            service_id, service_name, appointment_date, appointment_time, notes,
            status, admin_message, created_at
     FROM appointments ${req.user.role === "admin" ? "" : "WHERE client_id = ?"}
     ORDER BY created_at DESC`,
    req.user.role === "admin" ? [] : [req.user.id]
  );
  res.json(rows);
});

app.patch("/api/appointments/:id/status", requireAdmin, async (req, res) => {
  const id = String(req.params.id ?? "");
  const status = String(req.body.status ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, "Enter a valid appointment ID.");
  if (!["Accepted", "Declined", "Rescheduled"].includes(status)) {
    throw new HttpError(400, "Choose a supported appointment status.");
  }

  const connection = await pool.getConnection();
  let appointment;
  let appointmentDate;
  let appointmentTime;
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT id, owner_name, owner_email, pet_name, service_name, appointment_date, appointment_time, status
       FROM appointments WHERE id = ? FOR UPDATE`,
      [id]
    );
    appointment = rows[0];
    if (!appointment) throw new HttpError(404, "Appointment not found.");
    if (["Declined", "Cancelled"].includes(appointment.status)) {
      throw new HttpError(409, "This appointment request is already closed.");
    }
    if (["Accepted", "Declined"].includes(status) && appointment.status !== "Pending") {
      throw new HttpError(409, "Only pending requests can be accepted or declined.");
    }

    appointmentDate = String(appointment.appointment_date);
    appointmentTime = String(appointment.appointment_time);
    if (status === "Rescheduled") {
      const requestedDate = String(req.body.appointment_date ?? "");
      if (!validSqlDate(requestedDate) || requestedDate < localDateString()) {
        throw new HttpError(400, "Choose a valid date that is not in the past.");
      }
      appointmentDate = requestedDate;
      appointmentTime = sqlTime(req.body.appointment_time);
      if (
        appointmentDate === String(appointment.appointment_date)
        && appointmentTime === String(appointment.appointment_time)
      ) {
        throw new HttpError(400, "Choose a different date or time before rescheduling.");
      }
    }
    await connection.execute(
      "UPDATE appointments SET status = ?, appointment_date = ?, appointment_time = ?, admin_message = ? WHERE id = ?",
      [
        status,
        appointmentDate,
        appointmentTime,
        status === "Accepted"
          ? "Your appointment request has been accepted."
          : status === "Declined"
            ? "This appointment request could not be accepted. Please contact the clinic to choose another time."
            : "The clinic has rescheduled your visit to the date and time shown.",
        id
      ]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  const notification = await sendAppointmentNotification(
    appointment,
    status,
    appointmentDate,
    appointmentTime
  );
  res.json({ ok: true, status, appointmentDate, appointmentTime, notification });
});

app.patch("/api/appointments/:id/cancel", requireAuth, async (req, res) => {
  if (req.user.role !== "client") {
    throw new HttpError(403, "Only clients can cancel their appointment requests.");
  }
  const id = String(req.params.id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, "Enter a valid appointment ID.");

  const connection = await pool.getConnection();
  let appointment;
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      `SELECT id, owner_name, owner_email, pet_name, service_name, appointment_date,
              appointment_time, status
       FROM appointments WHERE id = ? AND client_id = ? FOR UPDATE`,
      [id, req.user.id]
    );
    appointment = rows[0];
    if (!appointment) throw new HttpError(404, "Appointment not found.");
    if (appointment.status !== "Pending") {
      throw new HttpError(409, "Only pending requests can be cancelled online. Contact the clinic about confirmed appointments.");
    }
    if (String(appointment.appointment_date) < localDateString()) {
      throw new HttpError(409, "Past appointments cannot be cancelled online.");
    }

    await connection.execute(
      "UPDATE appointments SET status = 'Cancelled', admin_message = 'Cancelled by client.' WHERE id = ?",
      [id]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  const notification = await sendAppointmentNotification(
    appointment,
    "Cancelled",
    String(appointment.appointment_date),
    String(appointment.appointment_time)
  );
  res.json({ ok: true, status: "Cancelled", notification });
});

app.put("/api/appointments", requireAuth, async (req, res) => {
  if (!Array.isArray(req.body.appointments) || req.body.appointments.length > 200) {
    throw new HttpError(400, "Submit a valid appointment list.");
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    for (const appointment of req.body.appointments) {
      const id = String(appointment.id ?? "");
      const ownerClientId = String(appointment.client_id ?? "");
      if (!/^[0-9a-f-]{36}$/i.test(id)) throw new HttpError(400, "An appointment has an invalid ID.");
      if (req.user.role !== "admin" && ownerClientId && ownerClientId !== req.user.id) continue;

      const serviceId = String(appointment.service_id ?? "");
      const [serviceRows] = await connection.execute(
        "SELECT title FROM services WHERE id = ?",
        [serviceId]
      );
      if (!serviceRows[0]) throw new HttpError(400, "Choose a service from the current catalog.");
      const date = String(appointment.appointment_date ?? "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
        throw new HttpError(400, "Enter a valid appointment date.");
      }

      const [existingRows] = await connection.execute(
        "SELECT id, client_id, status FROM appointments WHERE id = ? FOR UPDATE",
        [id]
      );
      const existing = existingRows[0];
      if (existing && req.user.role !== "admin" && existing.client_id !== req.user.id) {
        throw new HttpError(403, "You cannot update another client's appointment.");
      }
      if (existing && req.user.role !== "admin" && existing.status !== "Pending") {
        throw new HttpError(403, "Only pending appointments can be edited by a client.");
      }

      const common = [
        String(appointment.owner_name ?? "").trim().slice(0, 160),
        String(appointment.owner_phone ?? "").trim().slice(0, 40),
        req.user.role === "admin"
          ? normalize(appointment.owner_email).slice(0, 254)
          : req.user.email,
        String(appointment.pet_name ?? "").trim().slice(0, 120),
        String(appointment.pet_type ?? "").trim().slice(0, 40),
        serviceId,
        serviceRows[0].title,
        date,
        sqlTime(appointment.appointment_time),
        String(appointment.notes ?? "").trim().slice(0, 2000)
      ];

      if (existing) {
        if (req.user.role === "admin") {
          await connection.execute(
            `UPDATE appointments SET owner_name = ?, owner_phone = ?, owner_email = ?,
             pet_name = ?, pet_type = ?, service_id = ?, service_name = ?, appointment_date = ?,
             appointment_time = ?, notes = ? WHERE id = ?`,
            [...common, id]
          );
        } else {
          await connection.execute(
            `UPDATE appointments SET owner_name = ?, owner_phone = ?, owner_email = ?,
             pet_name = ?, pet_type = ?, service_id = ?, service_name = ?, appointment_date = ?,
             appointment_time = ?, notes = ? WHERE id = ?`,
            [...common, id]
          );
        }
      } else {
        const clientId = req.user.role === "admin" ? ownerClientId : req.user.id;
        if (!/^[0-9a-f-]{36}$/i.test(clientId)) {
          throw new HttpError(400, "An appointment must be linked to a client account.");
        }
        await connection.execute(
          `INSERT INTO appointments
           (id, client_id, owner_name, owner_phone, owner_email, pet_name, pet_type,
            service_id, service_name, appointment_date, appointment_time, notes, status, admin_message, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            clientId,
            ...common,
            req.user.role === "admin" ? String(appointment.status ?? "Pending").slice(0, 40) : "Pending",
            req.user.role === "admin" ? String(appointment.admin_message ?? "").slice(0, 1000) : "",
            appointment.created_at ? new Date(appointment.created_at) : new Date()
          ]
        );
      }
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  res.json({ ok: true });
});

app.delete("/api/appointments/:id", requireAdmin, async (req, res) => {
  const [result] = await pool.execute("DELETE FROM appointments WHERE id = ?", [req.params.id]);
  if (!result.affectedRows) throw new HttpError(404, "Appointment not found.");
  res.json({ ok: true });
});

if (process.env.NODE_ENV === "production") {
  const dist = resolve(root, "dist");
  app.use("/Doc-Lui", express.static(dist));
  app.get("/", (req, res) => res.redirect("/Doc-Lui/"));
  app.use((req, res, next) => {
    if (req.path.startsWith("/Doc-Lui/")) return res.sendFile(resolve(dist, "index.html"));
    return next();
  });
}

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ error: "Choose an image that is 5 MB or smaller." });
  }
  const status = error instanceof HttpError ? error.status : 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    error: status === 500 ? "The server could not complete the request." : error.message
  });
});

async function provisionAdministrator() {
  const username = String(process.env.BOOTSTRAP_ADMIN_USERNAME ?? "").trim();
  const email = normalize(process.env.BOOTSTRAP_ADMIN_EMAIL);
  const password = String(process.env.BOOTSTRAP_ADMIN_PASSWORD ?? "");
  const configured = [username, email, password].filter(Boolean).length;
  if (configured === 0) return;
  if (configured !== 3 || password.length < 8) {
    throw new Error("Set BOOTSTRAP_ADMIN_USERNAME, BOOTSTRAP_ADMIN_EMAIL, and an 8+ character BOOTSTRAP_ADMIN_PASSWORD together.");
  }
  const [rows] = await pool.execute("SELECT id FROM profiles WHERE role = 'admin' LIMIT 1");
  if (rows[0]) return;
  await pool.execute(
    `INSERT INTO profiles
      (id, username, normalized_username, email, role, password_hash)
     VALUES (?, ?, ?, ?, 'admin', ?)`,
    [randomUUID(), username, normalize(username), email, await bcrypt.hash(password, 12)]
  );
  console.log("Created the initial MySQL administrator account.");
}

try {
  if (!process.env.MYSQL_HOST || !process.env.MYSQL_USER || !process.env.MYSQL_PASSWORD) {
    throw new Error("Configure MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, and MYSQL_DATABASE in .env.");
  }
  await pool.query("SELECT 1");
  await provisionAdministrator();
  app.listen(port, () => {
    console.log(`Doc Lui API listening on http://localhost:${port}`);
  });
} catch (error) {
  console.error("Unable to start the MySQL API:", error.message);
  process.exitCode = 1;
}
