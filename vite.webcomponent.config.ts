import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

/**
 * Production build for the Web Component entry (architecture doc Section
 * 0.5: rm_client_connection_builder -> runtime.type "web-component").
 * Mirrors rm_workflow_client's vite.webcomponent.config.ts exactly --
 * same Vite 5.4.x lib-mode CSS-naming quirk, same fix (see
 * scripts/rename-webcomponent-css.mjs).
 *
 * Output: dist-webcomponent/rm-connection-builder.js +
 * rm-connection-builder.css. Safe to <script type="module" src="..."> from
 * any origin that allows it (see rm_client_core's apps.config.ts
 * scriptUrl).
 *
 * Run: npm run build:webcomponent
 */
export default defineConfig({
  plugins: [react()],
  // Same reasoning as rm_workflow_client's equivalent config -- library-
  // mode builds don't auto-replace process.env.NODE_ENV the way the normal
  // app build does, and several bundled dependencies read it at module top
  // level. Without this, the bundle throws "ReferenceError: process is not
  // defined" before customElements.define() ever runs.
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist-webcomponent",
    lib: {
      entry: path.resolve(__dirname, "src/web-component-entry.tsx"),
      formats: ["es"],
      fileName: () => "rm-connection-builder.js",
      // cssFileName has no effect on Vite 5.4.x lib-mode builds -- see
      // rm_workflow_client's equivalent config comment. Fixed by
      // scripts/rename-webcomponent-css.mjs after the build.
    },
  },
});
