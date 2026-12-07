"use client";

import { useEffect, useState } from "react";

/** The current time where I am, updated every few seconds. */
export function LocalTime({ zone = "Asia/Shanghai" }: { zone?: string }) {
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 10_000);
    return () => window.clearInterval(id);
  }, [zone]);

  return <span className="tabular-nums">{now ?? "--:--"}</span>;
}
