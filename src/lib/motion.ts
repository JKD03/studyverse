/**
 * Whether movement should stop, in one place. The profile's "Reduce motion" always wins; otherwise
 * this device's own choice (Settings > Motion, data-motion="full"); otherwise the OS setting.
 * globals.css follows the same order. Browser only.
 */
export function prefersReducedMotion() {
  const choice = document.documentElement.dataset.motion;
  if (choice === "reduced") return true;
  if (choice === "full") return false;
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const KEY = "sv-motion-device";
export const deviceWantsFullMotion = () => {
  try { return localStorage.getItem(KEY) === "full"; } catch { return false; }
};

/** Remembers this device's choice and applies it, without overriding the profile's "Reduce motion". */
export function applyDeviceMotion(full: boolean) {
  const d = document.documentElement;
  try { if (full) localStorage.setItem(KEY, "full"); else localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
  if (d.dataset.motion === "reduced") return;
  if (full) d.dataset.motion = "full"; else delete d.dataset.motion;
}
