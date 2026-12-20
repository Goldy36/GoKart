import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: ".",
  plugins: [react()],
  server: { fs: { strict: true, allow: ["."] } },
  envPrefix: ["VITE_API_URL", "VITE_SOCKET_URL"],
  build: {
    outDir: "dist",
    emptyOutDir: true
  }
});
