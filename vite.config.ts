import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8083,
    hmr: {
      overlay: false,
    },
    proxy: {
      // Forwards to rm_workflow_store, the root Django process hosting
      // rm_auth_tenant, rm_workflow, AND rm_connection as installed apps
      // under one URL conf/one port (see rm_workflow_store/config/urls.py
      // -- "api/connections/" -> rm_connection.api.urls, mounted alongside
      // "api/rm_auth_tenant/" and "api/workflow/"). Same single proxy rule
      // as rm_workflow_client's vite.config.ts -- same origin for
      // everything, no CORS config needed on the backend. See
      // VITE_API_BASE_URL in .env if this needs to point elsewhere (e.g. a
      // deployed backend).
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
