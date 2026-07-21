import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatGhs(amount: number): string {
  return new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    minimumFractionDigits: 2,
  }).format(amount);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export function generateCode(prefix: string, index: number): string {
  return `${prefix}${String(index).padStart(2, "0")}`.toUpperCase();
}

export function toPesewas(cedis: number): number {
  return Math.round(cedis * 100);
}

export function fromPesewas(pesewas: number): number {
  return pesewas / 100;
}
