import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function money(currency: string, value: number) {
  return `${currency}${value.toFixed(2)}`;
}

export function maskKey(key: string) {
  if (key.length <= 14) return key;
  return `${key.slice(0, 8)}…${key.slice(-6)}`;
}

export function formatDate(unix: number) {
  return new Date(unix * 1000).toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
