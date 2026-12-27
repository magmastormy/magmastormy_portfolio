/**
 * Beat-by-beat wing controller, modelled on how real butterflies fly:
 *
 *  - every stroke is a little different (period and height jitter)
 *  - each stroke eases out of the bottom, pauses a hair at the top
 *    (wings near-clapped), then pushes down — all velocity-continuous
 *  - in flight it sometimes glides: wings held in a shallow V for a moment
 *  - perched, it slowly opens and closes its wings, resting flat in between
 *  - hindwings trail the forewings (a low-pass "follow-through")
 *
 * All segments start and end at the low angle with zero velocity, so any
 * sequence of segments joins smoothly even while the parameters blend.
 */

type Kind = "flap" | "glide" | "hold";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** What a particular butterfly's flight can change; the defaults are the site's own. */
type Manner = { period: number; glide: number; coast: number };

export class WingBeat {
  constructor(private how: Manner = { period: 0.38, glide: 0.17, coast: 1 }) {}

  private kind: Kind = "flap";
  private u = 0; // progress through the current segment, 0..1
  private len = 1; // period multiplier for flaps
  private height = 1; // stroke height multiplier for flaps
  private dur = 0.5; // seconds, for glides and holds
  private hind: number | null = null;

  /**
   * @param dt     seconds since last frame
   * @param flight 0 = resting, 1 = flying
   * @param perch  0 = splash breathing (tiny motion), 1 = perched in a corner (fuller open/close)
   */
  step(dt: number, flight: number, perch: number) {
    // envelope for the current state
    const restLo = 0;
    const restHi = lerp(9, 40, perch);
    const restPeriod = lerp(4.2, 3.1, perch);
    const lo = lerp(restLo, -14, flight);
    const hi = lerp(restHi, 68, flight);
    const period = Math.exp(lerp(Math.log(restPeriod), Math.log(this.how.period), flight));

    // if it is suddenly asked to fly, don't sit out a long rest
    if (this.kind === "hold" && flight > 0.4) this.u = 1;

    this.u += this.kind === "flap" ? dt / (period * this.len) : dt / this.dur;
    if (this.u >= 1) this.next(flight);

    let fore: number;
    const u = this.u;
    if (this.kind === "flap") {
      const top = lo + (hi * this.height - lo);
      const up = lerp(0.5, 0.56, flight); // share of the cycle spent rising
      const k = u < up ? (1 - Math.cos((Math.PI * u) / up)) / 2 : (1 + Math.cos((Math.PI * (u - up)) / (1 - up))) / 2;
      fore = lo + (top - lo) * k;
    } else if (this.kind === "glide") {
      const k = smoothstep(0, 0.3, u) * (1 - smoothstep(0.7, 1, u));
      fore = lo + (lerp(lo, hi, 0.3) - lo) * k;
    } else {
      fore = lo;
    }

    // hindwings follow through, slightly behind
    if (this.hind === null) this.hind = fore;
    this.hind += (fore - this.hind) * Math.min(1, dt * 20);

    return { fore, hind: this.hind };
  }

  private next(flight: number) {
    const last = this.kind;
    this.u = 0;
    const r = Math.random();
    if (flight > 0.55 && last === "flap" && r < this.how.glide) {
      this.kind = "glide";
      this.dur = (0.3 + Math.random() * 0.35) * this.how.coast;
    } else if (flight < 0.2 && last === "flap" && r < 0.6) {
      this.kind = "hold";
      this.dur = 0.6 + Math.random() * 1.8;
    } else {
      this.kind = "flap";
      this.len = 0.88 + Math.random() * 0.24;
      this.height = 0.9 + Math.random() * 0.18;
    }
  }
}
