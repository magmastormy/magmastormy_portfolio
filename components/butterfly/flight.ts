/**
 * Where the living butterfly is, shared with anything that wants to follow it
 * (the migration route in the margin). Updated by the butterfly's own frame
 * loop, so listeners cost nothing extra when nothing is moving.
 */
export const flight = {
  /** viewport position of the butterfly's body, px */
  x: 0,
  y: 0,
  /** 0 = splash (huge), 1 = perched beside the text */
  perched: 0,
};

type Listener = () => void;
const listeners = new Set<Listener>();

export function onFlight(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitFlight() {
  listeners.forEach((fn) => fn());
}

/**
 * The migration, told one stop at a time: the sections of any page are spread
 * across the journey in order, and the last stop (Contact) is where it is now.
 */
const JOURNEY = ["Chinhoyi · Zimbabwe", "Alberton · South Africa", "Wenzhou · China"];
const NOW = "Nanjing · next stop?";

export function placeFor(index: number, count: number): string | null {
  if (count < 1 || index < 0) return null;
  if (index === count - 1) return NOW;
  const k = count - 1; // stops before the last
  const at = k <= 1 ? 0 : Math.round((index * (JOURNEY.length - 1)) / (k - 1));
  const prevAt = index === 0 ? -1 : k <= 1 ? 0 : Math.round(((index - 1) * (JOURNEY.length - 1)) / (k - 1));
  return at === prevAt ? null : JOURNEY[at]; // a place is announced only the first time it is reached
}

/**
 * The site menu hangs from the butterfly. The menu is plain HTML that works on
 * its own; when the living butterfly is awake it lands on it (phones) or
 * carries it from section to section (larger screens).
 */
export const carried = {
  open: false,
  anchor: null as HTMLElement | null,
  /** press and hold with a mouse: the butterfly follows the cursor for a while */
  onHold: null as (() => void) | null,
};
