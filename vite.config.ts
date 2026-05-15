import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

const useHttps = process.env.VITE_HTTPS === "1";

export default defineConfig({
  plugins: useHttps ? [basicSsl(), react()] : [react()],
  server: {
    host: true,
    port: 5173,
    ...(useHttps ? { https: {} } : {}),
  },
});
