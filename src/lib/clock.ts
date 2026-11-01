/**
 * Request-time clock. Server Components render once per request, so reading the time
 * during render is intentional there; client code calls it only from handlers and effects.
 */
export function nowMs(): number {
  return Date.now();
}
