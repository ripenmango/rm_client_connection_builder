/**
 * Web Component entry point for the Ripen shell (architecture doc
 * Section 0.5: rm_client_connection_builder -> runtime.type
 * "web-component"). Mirrors rm_workflow_client's web-component-entry.tsx
 * exactly -- same Shadow DOM rationale, same CSS-URL-resolution gotcha
 * (see that file's docstring for the full explanation of why
 * `import.meta.url.replace(...)` is used instead of `new URL(...)`).
 *
 * Defines <rm-connection-builder>, which mounts the exact same App used
 * by the standalone build (main.tsx) inside a Shadow DOM tree attached to
 * itself.
 */
import { createRoot, type Root } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "./hooks/useTheme";
import { setUnauthorizedHandler } from "./lib/apiClient";
import { PortalContainerContext } from "./context/PortalContainerContext";

/** Minimal local copy of rm_client_core's RipenAppContext shape (Section
 * 16). Not imported from the shell repo -- apps stay decoupled from the
 * shell's source, they only need to structurally match the contract. */
interface RipenAppContext {
  auth: {
    getToken(): string | null;
    onSessionExpired?(): void;
  };
  tenant: { getTenantId(): string | null };
  navigate?: (appId: string, path?: string) => void;
}

const TAG_NAME = "rm-connection-builder";

// See rm_workflow_client's web-component-entry.tsx for the full story on
// why this is plain string manipulation, not `new URL("literal", ...)`
// (Vite build-time URL rewriting -- architecture doc Section 24a's
// tripwire list references this same gotcha).
const CSS_URL = import.meta.url.replace(/[^/]*$/, "rm-connection-builder.css");

class RmConnectionBuilderElement extends HTMLElement {
  private root: Root | null = null;
  private shadow: ShadowRoot | null = null;
  private _context: RipenAppContext | null = null;
  private internalNavigate: ((path: string) => void) | null = null;

  set context(value: RipenAppContext) {
    this._context = value;
  }

  get context(): RipenAppContext | null {
    return this._context;
  }

  /** Called by the shell (WebComponentLoader) to command this app's
   * internal routing from outside. Backed by App.tsx's RouterBridge,
   * captured in connectedCallback below. */
  navigateTo(path: string) {
    this.internalNavigate?.(path);
  }

  connectedCallback() {
    if (this.root) return; // already mounted -- StrictMode-safe

    setUnauthorizedHandler(() => this._context?.auth.onSessionExpired?.());

    this.shadow = this.attachShadow({ mode: "open" });

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = CSS_URL;
    this.shadow.appendChild(link);

    const mountPoint = document.createElement("div");
    mountPoint.style.height = "100%";
    mountPoint.style.width = "100%";
    this.shadow.appendChild(mountPoint);

    // Read the deep-link path/query off this element's own `initial-path`
    // attribute if the shell set one (e.g. when node config's "+ New
    // connection" action opens this app's tab via
    // `shell.navigateTo("connections", { query: { create: "slack" } })`
    // -- see architecture doc Section 0.5). Falls back to "/" for an
    // ordinary tab open.
    const initialPath = this.getAttribute("initial-path") || "/";

    this.root = createRoot(mountPoint);
    this.root.render(
      <PortalContainerContext.Provider value={this.shadow}>
        <ThemeProvider hostElement={this}>
          <App
            embedded
            initialPath={initialPath}
            onRouterReady={(navigate) => (this.internalNavigate = navigate)}
          />
        </ThemeProvider>
      </PortalContainerContext.Provider>,
    );
  }

  disconnectedCallback() {
    this.root?.unmount();
    this.root = null;
    this.internalNavigate = null;
    setUnauthorizedHandler(null);
  }
}

if (!customElements.get(TAG_NAME)) {
  customElements.define(TAG_NAME, RmConnectionBuilderElement);
}
