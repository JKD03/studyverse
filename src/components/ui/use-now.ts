"use client";

import { useEffect, useState } from "react";

/** Current time, ticking each second while active. 0 until mounted so server and client markup match. */
export function useNow(active: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock starts on the client only
    setNow(Date.now());
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}
