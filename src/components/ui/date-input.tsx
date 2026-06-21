"use client";

import { useRef, useState, useEffect } from "react";

interface Props {
  value:    string; // YYYY-MM-DD or ""
  onChange: (value: string) => void;
  className?: string;
}

function splitISO(iso: string) {
  if (!iso) return { d: "", m: "", y: "" };
  const [y = "", m = "", d = ""] = iso.split("-");
  return { d, m, y };
}

export function DateInput({ value, onChange, className }: Props) {
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef  = useRef<HTMLInputElement>(null);

  const [d, setD] = useState(() => splitISO(value).d);
  const [m, setM] = useState(() => splitISO(value).m);
  const [y, setY] = useState(() => splitISO(value).y);

  // Sync when parent resets or sets the value externally (shortcuts, etc.)
  useEffect(() => {
    const { d: nd, m: nm, y: ny } = splitISO(value);
    setD(nd); setM(nm); setY(ny);
  }, [value]);

  function emit(day: string, mon: string, year: string) {
    if (day && mon && year && year.length === 4) {
      const dd = day.padStart(2, "0");
      const mm = mon.padStart(2, "0");
      const n  = parseInt(dd), mo = parseInt(mm), yr = parseInt(year);
      if (n >= 1 && n <= 31 && mo >= 1 && mo <= 12 && yr >= 2000) {
        onChange(`${year}-${mm}-${dd}`);
      }
    } else if (!day && !mon && !year) {
      onChange("");
    }
  }

  function handleDay(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value.replace(/\D/g, "").slice(0, 2);
    setD(v);
    emit(v, m, y);
    if (v.length === 2) monthRef.current?.focus();
  }

  function handleMonth(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value.replace(/\D/g, "").slice(0, 2);
    setM(v);
    emit(d, v, y);
    if (v.length === 2) yearRef.current?.focus();
  }

  function handleYear(e: React.ChangeEvent<HTMLInputElement>) {
    const v = e.target.value.replace(/\D/g, "").slice(0, 4);
    setY(v);
    emit(d, m, v);
  }

  function handleClear() {
    setD(""); setM(""); setY("");
    onChange("");
  }

  const base = "bg-transparent text-center text-slate-100 focus:outline-none placeholder:text-slate-600 font-mono tabular-nums";

  return (
    <div className={`flex items-center gap-1 input-field py-3 ${className ?? ""}`}>
      <input
        type="text"
        inputMode="numeric"
        value={d}
        onChange={handleDay}
        placeholder="DD"
        maxLength={2}
        className={base}
        style={{ width: "2.2rem" }}
      />
      <span className="text-slate-600 select-none font-bold">/</span>
      <input
        ref={monthRef}
        type="text"
        inputMode="numeric"
        value={m}
        onChange={handleMonth}
        placeholder="MM"
        maxLength={2}
        className={base}
        style={{ width: "2.2rem" }}
      />
      <span className="text-slate-600 select-none font-bold">/</span>
      <input
        ref={yearRef}
        type="text"
        inputMode="numeric"
        value={y}
        onChange={handleYear}
        placeholder="AAAA"
        maxLength={4}
        className={base}
        style={{ width: "3.2rem" }}
      />
      {(d || m || y) && (
        <button
          onClick={handleClear}
          className="ml-auto text-slate-600 hover:text-slate-400 text-xs px-1 transition-colors"
          type="button"
        >
          ✕
        </button>
      )}
    </div>
  );
}
