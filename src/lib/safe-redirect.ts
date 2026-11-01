/**
 * Only allow same-origin, relative paths as post-login destinations to prevent open redirects.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value) return fallback;
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return fallback;
  }
  if (!decoded.startsWith("/") || decoded.startsWith("//") || decoded.startsWith("/\\")) return fallback;
  if (/[\r\n]/.test(decoded) || decoded.includes("://")) return fallback;
  if (decoded.startsWith("/auth/") || decoded.startsWith("/login")) return fallback;
  return decoded;
}
