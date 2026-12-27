"use client";

import { useEffect } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { pageview, track } from "@vercel/analytics";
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
 *
 * Clicks that matter (the CV, email, GitHub, LinkedIn...) are reported the same
 * way, as pages called /clicked/<what>, because the free plan has no custom
 * events. They add to the page view total, not to the visitor count.
 */
function withRef(event: BeforeSendEvent): BeforeSendEvent {
  // a butterfly sent as a link lives after the #, and stays between the two people
  event = { ...event, url: event.url.split("#")[0] };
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

/** What a link is, in one word, if it is one worth counting. */
function clicked(a: HTMLAnchorElement): string | null {
  if (a.protocol === "mailto:") return "email";
  if (a.pathname.endsWith(".pdf")) return "cv";
  if (!a.protocol.startsWith("http") || a.host === window.location.host) return null;
  return a.hostname.replace(/^www\./, "").split(".")[0]; // github, linkedin, instagram...
}

export function VisitAnalytics() {
  useEffect(() => {
    const v = visits();
    if (v.ref && v.fresh) track("Ref visit", { ref: v.ref, visit: v.refVisits ?? 1 });
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>("a[href]");
      const what = a && clicked(a);
      if (what) pageview({ path: `/clicked/${what}` });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return <Analytics beforeSend={withRef} />;
}
