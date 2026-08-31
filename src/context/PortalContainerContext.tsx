import { createContext, useContext } from "react";

/**
 * DOM node that Radix Portal-based primitives (Dialog, AlertDialog, ...)
 * should mount into, instead of their default `document.body`.
 *
 * Why this exists: when this app is mounted inside the Ripen shell as a
 * Web Component (see web-component-entry.tsx), Radix's Portal defaults
 * escape the Shadow DOM boundary entirely -- their content gets appended
 * to `document.body`, OUTSIDE the shadow root that holds this app's own
 * scoped <link rel="stylesheet">. Shadow DOM stylesheets don't apply to
 * light-DOM content, so a portalled Dialog/AlertDialog rendered with
 * ZERO of its CSS (no `fixed` positioning, no z-index, no background,
 * none of Tailwind's utility classes) -- effectively invisible, which is
 * why clicking "New Connection" looked like it did nothing. Passing the
 * shadow root itself as Radix's `container` prop keeps the portal's
 * output inside the same shadow tree as the stylesheet that styles it.
 *
 * `null` (the default, used by the standalone build -- see main.tsx,
 * which never provides this context) means "no override": Radix's
 * Portal falls back to its normal `document.body` behavior, which is
 * correct there since there's no shadow root to begin with.
 */
export const PortalContainerContext = createContext<Element | DocumentFragment | null>(null);

export function usePortalContainer() {
  return useContext(PortalContainerContext);
}
