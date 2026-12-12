"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { isReservableDate } from "@/lib/holidays";

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const WEEKDAYS: ReadonlyArray<readonly [string, string]> = [
  ["D", "Domingo"],
  ["S", "Segunda-feira"],
  ["T", "Terça-feira"],
  ["Q", "Quarta-feira"],
  ["Q", "Quinta-feira"],
  ["S", "Sexta-feira"],
  ["S", "Sábado"],
];

const pad = (n: number) => String(n).padStart(2, "0");
const toIso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

function todayIso() {
  const t = new Date();
  return toIso(t.getFullYear(), t.getMonth(), t.getDate());
}

function formatBr(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

type Props = {
  id: string;
  name: string;
  className?: string;
};

export default function ReservationDatePicker({ id, name, className }: Props) {
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<{ year: number; month: number } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const openCalendar = () => {
    const base = value || todayIso();
    setView({ year: Number(base.slice(0, 4)), month: Number(base.slice(5, 7)) - 1 });
    setOpen(true);
  };

  const closeCalendar = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCalendar(true);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const target =
      rootRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ??
      rootRef.current?.querySelector<HTMLButtonElement>("[data-day]:not(:disabled)");
    target?.focus();
  }, [open]);

  const today = todayIso();
  const { year, month } = view ?? { year: 0, month: 0 };
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const isCurrentMonth =
    year === Number(today.slice(0, 4)) && month === Number(today.slice(5, 7)) - 1;

  const shiftMonth = (delta: number) => {
    setView((v) => {
      if (!v) return v;
      const d = new Date(v.year, v.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(e) => {
        if (open && !rootRef.current?.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <input type="hidden" name={name} value={value} />
      <button
        ref={triggerRef}
        type="button"
        id={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-required="true"
        onClick={() => (open ? closeCalendar(false) : openCalendar())}
        className={`${className ?? ""} flex items-center justify-between text-left`}
      >
        <span className={value ? "" : "text-bark/35"}>
          {value ? formatBr(value) : "Escolha o dia"}
        </span>
        <CalendarDays className="h-4 w-4 text-bark/50" aria-hidden="true" />
      </button>
      {/* Campo espelho só para o navegador exigir o preenchimento. */}
      <input
        tabIndex={-1}
        aria-hidden="true"
        required
        value={value}
        onChange={() => {}}
        onInvalid={(e) => {
          // Em vez de focar um campo invisível, abre o calendário.
          e.preventDefault();
          openCalendar();
        }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-0 opacity-0"
      />

      {open && view && (
        <div
          role="dialog"
          aria-label="Escolha o dia da reserva"
          className="absolute left-0 z-30 mt-2 w-72 rounded-xl border border-ink/15 bg-white p-3 shadow-lg"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              disabled={isCurrentMonth}
              aria-label="Mês anterior"
              className="rounded-lg p-1.5 text-ink hover:bg-ink/5 disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-sm font-semibold text-ink">
              {MONTHS[month]} {year}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Próximo mês"
              className="rounded-lg p-1.5 text-ink hover:bg-ink/5"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-bark/50">
            {WEEKDAYS.map(([letter, full], i) => (
              <span key={i} className="py-1" aria-label={full} title={full}>
                {letter}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((day, i) => {
              if (day === null) return <span key={`e${i}`} />;
              const iso = toIso(year, month, day);
              const disabled = iso < today || !isReservableDate(iso);
              const selected = iso === value;
              return (
                <button
                  key={iso}
                  data-day
                  type="button"
                  disabled={disabled}
                  aria-label={formatBr(iso)}
                  aria-pressed={selected}
                  onClick={() => {
                    setValue(iso);
                    closeCalendar(true);
                  }}
                  className={`h-9 rounded-lg text-sm transition-colors ${
                    selected
                      ? "bg-lake font-semibold text-white"
                      : disabled
                        ? "cursor-not-allowed text-bark/25 line-through decoration-bark/20"
                        : "text-ink hover:bg-gold/20"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <p className="mt-2 text-xs text-bark/55">
            Segundas ficam fechadas, exceto feriados.
          </p>
        </div>
      )}
    </div>
  );
}
