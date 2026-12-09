"use client";

import { useEffect } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { track } from "@vercel/analytics";
import { visits } from "@/lib/visits";

/**
 * Vercel Web Analytics (anonymous, cookie-free; only sends data once deployed).
 *
 * Personal application links: send a company its own link, e.g.
 *   https://<your-site>/?ref=bytedance
 * Every page they view is reported as /ref/bytedance/visit-N/<page>, so the
 * Vercel dashboard's Pages list shows which company came, and how many times
 * they came back — even if they return later by typing the plain address
 * (their browser remembers the ref). A custom "Ref visit" event is also sent,
 * for plans that show custom events.
 */
function withRef(event: BeforeSendEvent): BeforeSendEvent {
  const v = visits();
  if (!v.ref) return event;
  try {
    const url = new URL(event.url);
    url.searchParams.delete("ref");
    url.pathname = `/ref/${v.ref}/visit-${v.refVisits ?? 1}${url.pathname}`;
    return { ...event, url: url.toString() };
  } catch {
    return event;
  }
}

export function VisitAnalytics() {
  useEffect(() => {
    const v = visits();
    if (v.ref && v.fresh) track("Ref visit", { ref: v.ref, visit: v.refVisits ?? 1 });
  }, []);
  return <Analytics beforeSend={withRef} />;
}
