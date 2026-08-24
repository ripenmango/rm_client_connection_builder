import { createContext, useContext } from 'react';

/**
 * True when this app is running inside the Ripen shell as a web component
 * (see web-component-entry.tsx), false in the standalone build. Same
 * pattern as rm_workflow_client's EmbeddedContext.tsx -- consumed by
 * AppLayout to hide its own sidebar/sign-out UI when embedded.
 */
const EmbeddedContext = createContext(false);

export const EmbeddedProvider = EmbeddedContext.Provider;

export function useEmbedded(): boolean {
  return useContext(EmbeddedContext);
}
