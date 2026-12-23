import type { ReactNode } from "react";

/** Remounts when you move between sections, so each page rises gently into place. */
export default function AppTemplate({ children }: { children: ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
