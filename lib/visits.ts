/**
 * Remembers visits in the visitor's own browser (localStorage) — nothing is
 * sent anywhere from here. Used to shorten the intro for returning visitors and
 * to remember a personal application link (?ref=company) across visits.
 *
 *   a visit   = a browser session (a new tab/window after the last one closed)
 *   ref       = the company in a personal link, e.g. /?ref=bytedance
 */

export type Visits = {
  count: number; // sessions so far, including this one
  first: number; // timestamp of the first visit
  last: number; // when the most recent visit started
  ref?: string; // the most recent personal-link company
  refVisits?: number; // sessions arriving with (or remembering) that ref
  introSeen?: boolean;
  /** true only on the first page load of this visit (not stored) */
  fresh?: boolean;
};

const KEY = "mgm:visits";
const SESSION = "mgm:session";

let cached: Visits | null = null;

/** Lowercase letters, digits and dashes only; anything else is ignored. */
export function cleanRef(raw: string | null): string | undefined {
  if (!raw) return undefined;
  const r = raw.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 40);
  return r || undefined;
}

function read(): Visits | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v.count === "number" ? (v as Visits) : null;
  } catch {
    return null;
  }
}

function write(v: Visits) {
  try {
    const { fresh: _fresh, ...keep } = v;
    void _fresh;
    localStorage.setItem(KEY, JSON.stringify(keep));
  } catch {
    // storage disabled: everything still works, it just won't be remembered
  }
}

/** Record this visit (once per session) and return the visit history. */
export function visits(): Visits {
  if (cached) return cached;
  if (typeof window === "undefined") return { count: 1, first: 0, last: 0 };

  const now = Date.now();
  const prev = read();
  const urlRef = cleanRef(new URLSearchParams(window.location.search).get("ref"));
  let fresh = false;
  try {
    fresh = !sessionStorage.getItem(SESSION);
    sessionStorage.setItem(SESSION, "1");
  } catch {
    fresh = !prev;
  }

  const v: Visits = prev
    ? { ...prev }
    : { count: 0, first: now, last: now };
  if (fresh) {
    v.last = now;
    v.count += 1;
    const ref = urlRef ?? v.ref;
    if (ref) {
      v.refVisits = ref === v.ref ? (v.refVisits ?? 0) + 1 : 1;
      v.ref = ref;
    }
  } else if (urlRef && urlRef !== v.ref) {
    v.ref = urlRef;
    v.refVisits = 1;
  }
  write(v);
  cached = { ...v, fresh };
  return cached;
}

/** Has this browser watched the full intro before? */
export function introSeen(): boolean {
  return !!visits().introSeen;
}

export function markIntroSeen() {
  const v = visits();
  if (v.introSeen) return;
  v.introSeen = true;
  write(v);
}
