const COVER_MAP_KEY = "bs:cover-map";
const TITLE_MAP_KEY = "bs:title-map";

/** Normalize a title + author pair into a stable local lookup key. */
export function buildTitleAuthorKey(title: string, author?: string): string {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  return `${norm(title)}|${norm(author ?? "")}`;
}

/** SHA-256 96-bit fingerprint of a resized image data URL (Web Crypto API). */
export async function hashImageDataUrl(dataUrl: string): Promise<string | null> {
  if (typeof crypto === "undefined" || !crypto.subtle) return null;
  try {
    const base64 = dataUrl.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .slice(0, 12)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return null;
  }
}

function readMap(storageKey: string): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(storageKey) || "{}") as Record<
      string,
      string
    >;
  } catch {
    return {};
  }
}

function writeMapEntry(storageKey: string, key: string, isbn13: string): void {
  if (typeof window === "undefined" || !key) return;
  try {
    const map = readMap(storageKey);
    map[key] = isbn13;
    window.localStorage.setItem(storageKey, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function lookupCoverHash(hash: string): string | null {
  return readMap(COVER_MAP_KEY)[hash] ?? null;
}

export function saveCoverHash(hash: string, isbn13: string): void {
  writeMapEntry(COVER_MAP_KEY, hash, isbn13);
}

export function lookupTitleAuthor(title: string, author?: string): string | null {
  return readMap(TITLE_MAP_KEY)[buildTitleAuthorKey(title, author)] ?? null;
}

export function saveTitleAuthor(
  title: string,
  author: string | undefined,
  isbn13: string
): void {
  writeMapEntry(TITLE_MAP_KEY, buildTitleAuthorKey(title, author), isbn13);
}
