import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";
import { migrateLocalAppointments } from "./appointments";
import { apiRequest } from "./api";
import { clearStoredAccess, writeAccess } from "./access";

apiRequest("/auth/session")
  .then(({ user }) => {
    if (user) {
      writeAccess({ role: user.role, email: user.email, userId: user.id });
      return migrateLocalAppointments();
    }
    clearStoredAccess();
  })
  .then(() => window.dispatchEvent(new CustomEvent("doc-lui-access-changed")))
  .catch(error => {
    console.error("Unable to initialize the MySQL session:", error);
  });

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
