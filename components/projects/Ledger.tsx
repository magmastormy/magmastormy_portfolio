"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A signed ledger you can try to cheat. Every receipt is signed together with
 * the signature before it (ECDSA, with a key made in this browser), so changing
 * one amount breaks that receipt and every one after it.
 */

type Money = "USD" | "ZiG";
type Row = { n: number; to: string; cur: Money; amount: string; time: string; seal: string };
const SHOPS: { to: string; cur: Money; amount: string }[] = [
  { to: "Fresh bread", cur: "USD", amount: "1.20" },
  { to: "Kombi fare", cur: "ZiG", amount: "26.00" },
  { to: "Tomatoes", cur: "USD", amount: "2.00" },
];
const START: Record<Money, number> = { USD: 40, ZiG: 600 };
const MAX = 6;
const show = (cur: Money, v: string) => (cur === "USD" ? `$${v}` : `ZiG ${v}`);
const bytes = (r: Omit<Row, "seal">, before: string) => new TextEncoder().encode([r.n, r.to, r.cur, r.amount, r.time, before].join("|"));
const algo = { name: "ECDSA", hash: "SHA-256" };

export function Ledger() {
  const keys = useRef<CryptoKeyPair | null>(null);
  const signed = useRef<Row[]>([]);
  const busy = useRef(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [bad, setBad] = useState<boolean[]>([]);
  const [ok, setOk] = useState(true);

  const pay = useCallback(async (shop: (typeof SHOPS)[number]) => {
    if (busy.current || signed.current.length >= MAX || !keys.current) return;
    busy.current = true;
    const all = signed.current, r = { ...shop, n: all.length + 1, time: new Date().toLocaleTimeString("en-GB") };
    const raw = await crypto.subtle.sign(algo, keys.current.privateKey, bytes(r, all[all.length - 1]?.seal ?? "first"));
    const seal = Array.from(new Uint8Array(raw), (b) => b.toString(16).padStart(2, "0")).join("");
    signed.current = [...all, { ...r, seal }];
    setRows((now) => [...now, { ...r, seal }]);
    busy.current = false;
  }, []);
  const again = useCallback(async () => {
    signed.current = []; setRows([]); setBad([]);
    await pay(SHOPS[0]); await pay(SHOPS[1]); await pay(SHOPS[2]);
  }, [pay]);

  useEffect(() => {
    let gone = false;
    if (!globalThis.crypto?.subtle) { setOk(false); return; }
    void crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]).then((k) => { if (gone) return; keys.current = k as CryptoKeyPair; void again(); });
    return () => { gone = true; };
  }, [again]);

  // check every signature again whenever anything on the paper changes
  useEffect(() => {
    let gone = false;
    (async () => {
      const out: boolean[] = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], sig = Uint8Array.from(r.seal.match(/../g)!, (x) => parseInt(x, 16));
        const good = !out[i - 1] && (await crypto.subtle.verify(algo, keys.current!.publicKey, sig, bytes(r, rows[i - 1]?.seal ?? "first")));
        out.push(!good);
      }
      if (!gone) setBad(out);
    })();
    return () => { gone = true; };
  }, [rows]);

  const first = bad.indexOf(true), left = (cur: Money) => START[cur] - rows.reduce((s, r) => s + (r.cur === cur ? +signed.current[r.n - 1]?.amount || 0 : 0), 0);
  if (!ok) return <div className="toy toy-ledger"><p className="lg-none">This one needs a secure (https) page to make its signing key.</p></div>;
  return (
    <div className="toy toy-ledger" data-broken={first >= 0}>
      <div className="lg-wallet">
        <p><span>US dollars</span><b>{left("USD").toFixed(2)}</b></p>
        <p><span>ZiG</span><b>{left("ZiG").toFixed(2)}</b></p>
        <div className="lg-pay">
          {SHOPS.map((s) => <button key={s.to} type="button" disabled={rows.length >= MAX} onClick={() => void pay(s)}>{s.to}<span>{show(s.cur, s.amount)}</span></button>)}
        </div>
      </div>
      <div className="lg-roll">
        <ol>
          {rows.map((r, i) => (
            <li key={r.seal} data-bad={!!bad[i]}>
              <span className="lg-n">{String(r.n).padStart(3, "0")}</span>
              <span className="lg-to">{r.to}<small>{r.seal.slice(0, 20)}…</small></span>
              <label><span className="sr-only">Amount paid for {r.to}, receipt {r.n}</span>{r.cur === "USD" ? "$" : "ZiG"}<input value={r.amount} inputMode="decimal" maxLength={7} size={Math.max(4, r.amount.length)} onChange={(e) => setRows((all) => all.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} /></label>
              <span className="lg-ok">{bad[i] ? "broken" : "genuine"}</span>
            </li>
          ))}
        </ol>
        <p className="lg-say" aria-live="polite">
          {first < 0 ? "Now cheat: change any amount on the paper." : first < rows.length - 1 ? `Caught. Receipt ${first + 1} was changed, so everything after it stops adding up too.` : `Caught. Receipt ${first + 1} was changed after it was signed.`}
          {(first >= 0 || rows.length >= MAX) && <button type="button" onClick={() => void again()}>Fresh paper</button>}
        </p>
      </div>
    </div>
  );
}
