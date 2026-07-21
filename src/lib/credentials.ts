import bcrypt from "bcryptjs";
import { customAlphabet } from "nanoid";

/** Ambiguous characters excluded: 0/O, 1/I/L */
const codeAlphabet = customAlphabet("23456789ABCDEFGHJKMNPQRSTUVWXYZ", 4);
const pinAlphabet = customAlphabet("23456789", 6);

export function generateEventCode(title: string): string {
  const prefix = title
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((w) => w[0]!.toUpperCase())
    .join("")
    .padEnd(3, "X")
    .slice(0, 3);
  const year = String(new Date().getFullYear()).slice(-2);
  return `${prefix}${year}-${codeAlphabet()}`;
}

export function generateAccessPin(): string {
  return pinAlphabet();
}

export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

export async function verifyPin(
  pin: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(pin, hash);
}
