import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { differenceInDays } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getExpiryStatus(expiryDate: string | null | undefined): "fresh" | "expiring" | "expired" | null {
  if (!expiryDate) return null;
  const days = differenceInDays(new Date(expiryDate), new Date());
  if (days < 0) return "expired";
  if (days <= 3) return "expiring";
  return "fresh";
}

export function formatQuantity(quantity: number, unit: string): string {
  const unitLabels: Record<string, string> = {
    UNIDADE: "un", GRAMAS: "g", KG: "kg", ML: "ml",
    LITROS: "L", FATIAS: "fatias", PORCOES: "porções",
  };
  return `${quantity} ${unitLabels[unit] ?? unit}`;
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("pt-BR");
}

export function daysUntilExpiry(date: string | null | undefined): number | null {
  if (!date) return null;
  return differenceInDays(new Date(date), new Date());
}
