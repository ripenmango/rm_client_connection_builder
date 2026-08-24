import { Toaster as Sonner } from "sonner";
import { BrowserRouter, MemoryRouter, Routes, Route, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider } from "@/hooks/useAuth";
import { EmbeddedProvider } from "@/context/EmbeddedContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./components/AppLayout";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

/**
 * Must render inside the Router (BrowserRouter/MemoryRouter) to reach
 * useNavigate(). Hands that navigate function out via onReady so code
 * outside React -- specifically web-component-entry.tsx's custom element
 * -- can command this app's internal routing from the shell's unified
 * sidebar. Same pattern as rm_workflow_client's RouterBridge (App.tsx).
 */
function RouterBridge({ onReady }: { onReady?: (navigate: (path: string) => void) => void }) {
  const navigate = useNavigate();
  useEffect(() => {
    onReady?.((path) => navigate(path));
  }, [navigate, onReady]);
  return null;
}

interface AppProps {
  /**
   * True when mounted inside the Ripen shell as a web component (see
   * src/web-component-entry.tsx). Switches routing from BrowserRouter to
   * MemoryRouter -- the shell keeps every open tab's app mounted
   * simultaneously (just hidden), so a router tied to the real
   * window.location would fight with other open tabs and with the
   * shell's own top-level URL. MemoryRouter gives this app its own
   * isolated in-memory history instead. Also hides AppLayout's own
   * sidebar/sign-out (see EmbeddedContext) -- the shell provides unified
   * navigation and account controls instead.
   *
   * Note: `initialEntries` below seeds the in-memory history from
   * `initialPath` so the `?create=<provider>` deep link (Section 0.5's
   * cross-app navigation contract) survives the embedded mount -- the
   * shell hands this app a path+query, not just a bare "/".
   */
  embedded?: boolean;
  /** Only meaningful when embedded -- see RouterBridge above. */
  onRouterReady?: (navigate: (path: string) => void) => void;
  /** Only meaningful when embedded -- the path (with query string) the
   * shell wants this app to open at, e.g. "/?create=slack". Defaults to
   * "/" for an ordinary tab open with no deep link. */
  initialPath?: string;
}

const App = ({ embedded = false, onRouterReady, initialPath = "/" }: AppProps = {}) => {
  const routes = (
    <EmbeddedProvider value={embedded}>
      <RouterBridge onReady={onRouterReady} />
      <Routes>
        <Route path="/auth" element={<Auth />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Index />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </EmbeddedProvider>
  );

  return (
    <>
      <Sonner />
      {embedded ? (
        <MemoryRouter initialEntries={[initialPath]}>
          <AuthProvider>{routes}</AuthProvider>
        </MemoryRouter>
      ) : (
        <BrowserRouter>
          <AuthProvider>{routes}</AuthProvider>
        </BrowserRouter>
      )}
    </>
  );
};

export default App;
