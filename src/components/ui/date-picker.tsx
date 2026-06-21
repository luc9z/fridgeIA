"use client";

import { useState, useRef, useEffect } from "react";
import { DayPicker } from "react-day-picker";
import { ptBR } from "date-fns/locale";
import { format, parse, isValid } from "date-fns";
import { CalendarDays, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  value:    string; // YYYY-MM-DD or ""
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function DatePicker({ value, onChange, placeholder = "Selecionar data", className }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = value
    ? parse(value, "yyyy-MM-dd", new Date())
    : undefined;

  const isValidDate = selected && isValid(selected);
  const displayDate = isValidDate ? format(selected, "dd/MM/yyyy") : null;

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  function handleSelect(day: Date | undefined) {
    if (!day) return;
    onChange(format(day, "yyyy-MM-dd"));
    setOpen(false);
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation();
    onChange("");
  }

  return (
    <div ref={ref} className={cn("relative", className)}>
      {/* Trigger */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(!open); } }}
        className={cn(
          "w-full flex items-center gap-3 input-field py-3 text-left transition-all cursor-pointer",
          open && "border-brand-500 ring-1 ring-brand-500/30",
          !displayDate && "text-slate-500",
        )}
      >
        <CalendarDays className={cn("w-4 h-4 shrink-0", displayDate ? "text-brand-400" : "text-slate-600")} />
        <span className={cn("flex-1 font-medium", displayDate ? "text-slate-100" : "text-slate-500")}>
          {displayDate ?? placeholder}
        </span>
        {displayDate && (
          <button
            type="button"
            onClick={handleClear}
            className="p-0.5 rounded hover:bg-surface-hover text-slate-500 hover:text-slate-300 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Calendar dropdown */}
      {open && (
        <div className="absolute z-50 mt-2 left-0 right-0 sm:right-auto sm:w-auto
                        glass-card shadow-2xl shadow-black/40 p-4 animate-slide-up">
          <DayPicker
            mode="single"
            selected={isValidDate ? selected : undefined}
            onSelect={handleSelect}
            locale={ptBR}
            fromDate={new Date()}
            toYear={2030}
            disabled={{ before: new Date() }}
            showOutsideDays
            classNames={{
              months:             "flex flex-col",
              month:              "space-y-3",
              caption:            "flex items-center justify-between px-1",
              caption_label:      "text-sm font-bold text-slate-200 capitalize",
              nav:                "flex items-center gap-1",
              nav_button:         "w-7 h-7 rounded-lg hover:bg-surface-hover flex items-center justify-center text-slate-400 hover:text-slate-100 transition-colors",
              nav_button_previous:"",
              nav_button_next:    "",
              table:              "w-full border-collapse mt-2",
              head_row:           "flex",
              head_cell:          "w-9 text-center text-[11px] font-semibold text-slate-600 uppercase",
              row:                "flex mt-1",
              cell:               "w-9 h-9 text-center p-0",
              day:                cn(
                "w-9 h-9 rounded-xl text-sm font-medium transition-all duration-150",
                "hover:bg-brand-500/20 hover:text-brand-300",
                "focus:outline-none focus:ring-2 focus:ring-brand-500/40",
                "text-slate-300 cursor-pointer",
              ),
              day_selected:       "!bg-brand-500 !text-white font-bold hover:!bg-brand-400",
              day_today:          "border border-brand-500/50 text-brand-400 font-bold",
              day_outside:        "text-slate-700 opacity-50",
              day_disabled:       "text-slate-700 opacity-30 cursor-not-allowed",
              day_range_middle:   "",
              day_hidden:         "invisible",
            }}
          />

          {/* Quick shortcuts */}
          <div className="border-t border-surface-border mt-3 pt-3 flex flex-wrap gap-1.5">
            {[
              { label: "+3 dias",   days: 3   },
              { label: "+1 semana", days: 7   },
              { label: "+2 semanas",days: 14  },
              { label: "+1 mês",    days: 30  },
              { label: "+3 meses",  days: 90  },
              { label: "+6 meses",  days: 180 },
            ].map(({ label, days }) => {
              const d = new Date();
              d.setDate(d.getDate() + days);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => { onChange(format(d, "yyyy-MM-dd")); setOpen(false); }}
                  className="text-xs px-2.5 py-1 rounded-lg bg-surface-hover border border-surface-border
                             text-slate-400 hover:text-brand-400 hover:border-brand-500/30 transition-all"
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
