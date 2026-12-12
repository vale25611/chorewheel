import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    // forward /api requests to Express so we do not need CORS in development
    proxy: { "/api": "http://localhost:3001" },
  },
});
