export interface NormalizedIsbn {
  isbn13: string;
  isbn10?: string;
}

/**
 * Strip hyphens, spaces, and extraneous characters from an ISBN string.
 */
export function cleanIsbn(raw: string): string {
  return raw.replace(/[^0-9xX]/g, "").toUpperCase();
}

/**
 * Validate a 10-digit ISBN using the mod-11 check digit algorithm.
 */
export function isValidIsbn10(isbn: string): boolean {
  if (!/^\d{9}[\dX]$/.test(isbn)) return false;

  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = isbn[i];
    const value = ch === "X" ? 10 : Number(ch);
    sum += value * (10 - i);
  }
  return sum % 11 === 0;
}

/**
 * Validate a 13-digit ISBN/EAN-13 using the mod-10 alternating 1/3 weight check digit.
 */
export function isValidIsbn13(isbn: string): boolean {
  if (!/^\d{13}$/.test(isbn)) return false;

  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = Number(isbn[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === Number(isbn[12]);
}

/**
 * Convert a valid ISBN-10 to its canonical ISBN-13 (978 prefix).
 */
export function isbn10To13(isbn10: string): string | null {
  const cleaned = cleanIsbn(isbn10);
  if (!isValidIsbn10(cleaned)) return null;

  const core = "978" + cleaned.slice(0, 9);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = Number(core[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return core + String(checkDigit);
}

/**
 * Convert a 978-prefixed ISBN-13 to ISBN-10.
 */
export function isbn13To10(isbn13: string): string | null {
  const cleaned = cleanIsbn(isbn13);
  if (!isValidIsbn13(cleaned) || !cleaned.startsWith("978")) return null;

  const core = cleaned.slice(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(core[i]) * (10 - i);
  }
  const remainder = 11 - (sum % 11);
  const checkChar =
    remainder === 10 ? "X" : remainder === 11 ? "0" : String(remainder);
  return core + checkChar;
}

/**
 * Normalize any raw ISBN-10 or ISBN-13 input into canonical { isbn13, isbn10 }.
 * Returns null if the input is not a valid ISBN.
 */
export function normalizeIsbn(raw: string): NormalizedIsbn | null {
  const cleaned = cleanIsbn(raw);

  if (cleaned.length === 13 && isValidIsbn13(cleaned)) {
    const isbn10 = isbn13To10(cleaned) ?? undefined;
    return { isbn13: cleaned, isbn10 };
  }

  if (cleaned.length === 10 && isValidIsbn10(cleaned)) {
    const isbn13 = isbn10To13(cleaned);
    if (!isbn13) return null;
    return { isbn13, isbn10: cleaned };
  }

  return null;
}
