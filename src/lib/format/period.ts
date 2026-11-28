import { Order } from "@/types";

export type PresetPeriodKey =
  | "today"
  | "7d"
  | "30d"
  | "month"
  | "3months"
  | "year"
  | "all";

export type PeriodSelection =
  | { type: "preset"; key: PresetPeriodKey }
  | { type: "single"; dateStr: string } // DD/MM/YYYY
  | { type: "range"; startStr: string; endStr: string }; // DD/MM/YYYY

export const PRESET_OPTIONS: { key: PresetPeriodKey; label: string }[] = [
  { key: "today", label: "Aujourd'hui" },
  { key: "7d", label: "7 derniers jours" },
  { key: "30d", label: "30 derniers jours" },
  { key: "month", label: "Le mois" },
  { key: "3months", label: "Les 3 derniers mois" },
  { key: "year", label: "L'année" },
  { key: "all", label: "Depuis toujours" },
];

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

export function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

export function addDays(d: Date, delta: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export function isoToDDMMYYYY(iso: string): string {
  if (!iso || !iso.includes("-")) return "";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return "";
  return `${d.padStart(2, "0")}/${m.padStart(2, "0")}/${y}`;
}

export function ddmmyyyyToIso(str: string): string {
  const match = str.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return "";
  return `${match[3]}-${match[2]}-${match[1]}`;
}

export function parseDDMMYYYY(str: string): Date | null {
  const match = str.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10) - 1;
  const year = parseInt(match[3], 10);
  const d = new Date(year, month, day);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

export function getPeriodLabel(selection: PeriodSelection): string {
  if (selection.type === "preset") {
    return (
      PRESET_OPTIONS.find((p) => p.key === selection.key)?.label ||
      "7 derniers jours"
    );
  }
  if (selection.type === "single") {
    return selection.dateStr;
  }
  return `${selection.startStr} – ${selection.endStr}`;
}

export function filterOrdersByPeriod(
  orders: Order[],
  selection: PeriodSelection
): Order[] {
  const now = new Date();
  const todayStart = startOfDay(now);

  if (selection.type === "single") {
    const target = parseDDMMYYYY(selection.dateStr);
    if (!target) return orders;
    const s = startOfDay(target);
    const e = endOfDay(target);
    return orders.filter((o) => {
      const d = new Date(o.date);
      return d >= s && d <= e;
    });
  }

  if (selection.type === "range") {
    const startD = parseDDMMYYYY(selection.startStr);
    const endD = parseDDMMYYYY(selection.endStr);
    if (!startD || !endD) return orders;
    const s = startOfDay(startD);
    const e = endOfDay(endD);
    return orders.filter((o) => {
      const d = new Date(o.date);
      return d >= s && d <= e;
    });
  }

  if (selection.key === "all") return orders;

  let minDate = todayStart;
  if (selection.key === "today") {
    minDate = todayStart;
  } else if (selection.key === "7d") {
    minDate = addDays(todayStart, -6);
  } else if (selection.key === "30d") {
    minDate = addDays(todayStart, -29);
  } else if (selection.key === "month") {
    minDate = new Date(now.getFullYear(), now.getMonth(), 1);
  } else if (selection.key === "3months") {
    minDate = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate());
  } else if (selection.key === "year") {
    minDate = new Date(now.getFullYear(), 0, 1);
  }

  return orders.filter((o) => new Date(o.date) >= minDate);
}
