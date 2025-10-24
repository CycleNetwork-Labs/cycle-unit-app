import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind utility classes using the canonical Shadcn helper.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Returns true when the provided string represents a finite, positive number.
 */
export function isPositiveNumber(value: string): boolean {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0;
}

/**
 * Returns true when the provided string is a valid decimal input.
 * Accepts digits with an optional single decimal point.
 */
export function isValidDecimalInput(value: string): boolean {
  if (value === "") {
    return true;
  }
  return /^\d*(?:\.\d*)?$/.test(value);
}
