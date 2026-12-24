"use client";

import { useEffect, useRef } from "react";
import { markup } from "./markup";
import { startTable } from "./startTable";
import "./table.css";
import "../passport/passport.css";
import "./hello.css";
import "./finder.css";

/** The home page: a naturalist's table, seen from above. */
export function Table({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => (ref.current ? startTable(ref.current) : undefined), []);
  return <div ref={ref} className={`table-root splashing ${className}`} dangerouslySetInnerHTML={{ __html: markup }} />;
}
