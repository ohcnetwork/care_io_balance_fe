import { useState } from "react";

/**
 * The class on the plug's root element. The production stylesheet is scoped
 * to it (`scripts/postcss-scope-plugin.ts`), so the plug's utilities apply
 * only below an element that carries it.
 */
export const PLUG_ROOT_CLASS = "care-io-balance-fe";

let portalHost: HTMLElement | null = null;

/**
 * The element that holds portalled UI, such as a Select popup.
 *
 * Base UI portals to `document.body`, outside the plug root, where the scoped
 * stylesheet does not apply. This host carries the root class, so the popup
 * keeps its styles. It still sits below <html>, so CARE's theme classes
 * (`.dark`, `[data-theme]`) apply to it as they do to the rest of the page.
 */
export function getPortalContainer(): HTMLElement | undefined {
  if (typeof document === "undefined") return undefined;
  if (portalHost?.isConnected) return portalHost;
  portalHost = document.createElement("div");
  // `contents` keeps the host from making a box of its own.
  portalHost.className = `${PLUG_ROOT_CLASS} contents`;
  portalHost.dataset.slot = "plug-portal-root";
  document.body.append(portalHost);
  return portalHost;
}

export function usePortalContainer(): HTMLElement | undefined {
  const [container] = useState(getPortalContainer);
  return container;
}
