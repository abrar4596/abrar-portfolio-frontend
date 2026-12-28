/**
 * Shared contract between full-screen overlays (e.g. the mobile navigation
 * drawer) and controls that must step aside while one is open, such as the
 * floating "Connect" button.
 */
export const FULLSCREEN_OVERLAY_EVENT = "portfolio:fullscreen-overlay";

export type FullscreenOverlayDetail = { open: boolean };

export function setFullscreenOverlayOpen(open: boolean) {
  if (typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent<FullscreenOverlayDetail>(FULLSCREEN_OVERLAY_EVENT, {
      detail: { open },
    })
  );
}
