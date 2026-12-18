import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "/Doc-Lui/",
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:3001"
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.replace(/\\/g, "/");
          if (normalizedId.includes("/node_modules/")) return "vendor";
        }
      },
      input: {
        home: resolve(__dirname, "index.html"),
        services: resolve(__dirname, "services.html"),
        medicines: resolve(__dirname, "medicines.html"),
        booking: resolve(__dirname, "booking.html"),
        requests: resolve(__dirname, "requests.html"),
        inventory: resolve(__dirname, "inventory.html"),
        adminPets: resolve(__dirname, "admin-pets.html"),
        adminCalendar: resolve(__dirname, "admin-calendar.html"),
        adminContent: resolve(__dirname, "admin-content.html"),
        contact: resolve(__dirname, "contact.html"),
        login: resolve(__dirname, "login.html"),
        resetPassword: resolve(__dirname, "reset-password.html"),
      },
    },
  },
});