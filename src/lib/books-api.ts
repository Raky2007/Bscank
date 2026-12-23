import type { BookMetadata } from "@/types/book";
import { normalizeIsbn } from "@/lib/isbn";

function toHttpsUrl(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/^http:\/\//i, "https://");
}

interface GoogleBooksResponse {
  items?: Array<{
    volumeInfo?: {
      title?: string;
      subtitle?: string;
      authors?: string[];
      categories?: string[];
      publisher?: string;
      publishedDate?: string;
      pageCount?: number;
      averageRating?: number;
      ratingsCount?: number;
      description?: string;
      imageLinks?: {
        thumbnail?: string;
        smallThumbnail?: string;
      };
      industryIdentifiers?: Array<{
        type: string;
        identifier: string;
      }>;
    };
  }>;
}

interface OpenLibraryBookEntry {
  title?: string;
  subtitle?: string;
  authors?: Array<{ name?: string }>;
  subjects?: Array<{ name?: string }>;
  publishers?: Array<{ name?: string }>;
  publish_date?: string;
  number_of_pages?: number;
  notes?: string;
  excerpts?: Array<{ text?: string }>;
  cover?: {
    large?: string;
    medium?: string;
    small?: string;
  };
}

async function fetchGoogleBooks(
  isbn13: string,
  isbn10?: string
): Promise<Partial<BookMetadata> | null> {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY?.trim();
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : "";
  const url = `https://www.googleapis.com/books/v1/volumes?q=isbn:${encodeURIComponent(
    isbn13
  )}${keyParam}`;

  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) return null;

  const data = (await res.json()) as GoogleBooksResponse;
  const info = data.items?.[0]?.volumeInfo;
  if (!info || !info.title) return null;

  return {
    isbn13,
    isbn10,
    title: info.title,
    subtitle: info.subtitle,
    authors: info.authors ?? [],
    categories: info.categories ?? [],
    publisher: info.publisher,
    publishedDate: info.publishedDate,
    pageCount: info.pageCount,
    rating: info.averageRating,
    ratingsCount: info.ratingsCount,
    description: info.description,
    coverUrl: toHttpsUrl(
      info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail
    ),
    source: "google",
  };
}

async function fetchOpenLibrary(
  isbn13: string,
  isbn10?: string
): Promise<Partial<BookMetadata> | null> {
  const bibkey = `ISBN:${isbn13}`;
  const url = `https://openlibrary.org/api/books?bibkeys=${encodeURIComponent(
    bibkey
  )}&format=json&jscmd=data`;

  const res = await fetch(url, { next: { revalidate: 3600 } });
  if (!res.ok) return null;

  const data = (await res.json()) as Record<string, OpenLibraryBookEntry>;
  const entry = data[bibkey];
  if (!entry || !entry.title) return null;

  return {
    isbn13,
    isbn10,
    title: entry.title,
    subtitle: entry.subtitle,
    authors:
      entry.authors?.map((a) => a.name).filter((n): n is string => Boolean(n)) ??
      [],
    categories:
      entry.subjects
        ?.slice(0, 3)
        .map((s) => s.name)
        .filter((n): n is string => Boolean(n)) ?? [],
    publisher: entry.publishers?.[0]?.name,
    publishedDate: entry.publish_date,
    pageCount: entry.number_of_pages,
    description: entry.notes ?? entry.excerpts?.[0]?.text,
    coverUrl: toHttpsUrl(
      entry.cover?.large ?? entry.cover?.medium ?? entry.cover?.small
    ),
    source: "openlibrary",
  };
}

export function mergeBookMetadata(
  isbn13: string,
  isbn10: string | undefined,
  google: Partial<BookMetadata> | null,
  openLibrary: Partial<BookMetadata> | null
): BookMetadata | null {
  if (!google && !openLibrary) return null;

  const primary = google ?? openLibrary!;
  const secondary = google ? openLibrary : null;

  const source: BookMetadata["source"] =
    google && openLibrary
      ? "merged"
      : google
        ? "google"
        : "openlibrary";

  return {
    isbn13,
    isbn10,
    title: primary.title || secondary?.title || "Untitled Book",
    subtitle: primary.subtitle ?? secondary?.subtitle,
    authors:
      primary.authors && primary.authors.length > 0
        ? primary.authors
        : secondary?.authors ?? [],
    categories:
      primary.categories && primary.categories.length > 0
        ? primary.categories
        : secondary?.categories ?? [],
    publisher: primary.publisher ?? secondary?.publisher,
    publishedDate: primary.publishedDate ?? secondary?.publishedDate,
    pageCount: primary.pageCount ?? secondary?.pageCount,
    rating: primary.rating ?? secondary?.rating,
    ratingsCount: primary.ratingsCount ?? secondary?.ratingsCount,
    description: primary.description ?? secondary?.description,
    coverUrl: primary.coverUrl ?? secondary?.coverUrl,
    source,
  };
}

export async function lookupBookByIsbn(
  rawIsbn: string
): Promise<{ book: BookMetadata | null; error?: string }> {
  const normalized = normalizeIsbn(rawIsbn);
  if (!normalized) {
    return { book: null, error: "Invalid ISBN-10 or ISBN-13 format." };
  }

  const [googleResult, olResult] = await Promise.allSettled([
    fetchGoogleBooks(normalized.isbn13, normalized.isbn10),
    fetchOpenLibrary(normalized.isbn13, normalized.isbn10),
  ]);

  const google =
    googleResult.status === "fulfilled" ? googleResult.value : null;
  const openLibrary = olResult.status === "fulfilled" ? olResult.value : null;

  const merged = mergeBookMetadata(
    normalized.isbn13,
    normalized.isbn10,
    google,
    openLibrary
  );

  return { book: merged };
}

function buildFallbackId(title: string, author?: string): string {
  const slug = `${title}-${author ?? ""}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 12);
  return `COVER-${slug || Date.now()}`;
}

/**
 * Look up book metadata by title/author (used after AI front-cover identification
 * for older editions without a barcode).
 */
export async function lookupBookByQuery(
  title: string,
  author?: string
): Promise<BookMetadata | null> {
  const apiKey = process.env.GOOGLE_BOOKS_API_KEY?.trim();
  const keyParam = apiKey ? `&key=${encodeURIComponent(apiKey)}` : "";
  const queryParts = [`intitle:${title.trim()}`];
  if (author?.trim()) queryParts.push(`inauthor:${author.trim()}`);
  const q = queryParts.join("+");

  try {
    const res = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
        q
      )}&maxResults=3${keyParam}`,
      { next: { revalidate: 3600 } }
    );
    if (!res.ok) return null;

    const data = (await res.json()) as GoogleBooksResponse;
    const info = data.items?.[0]?.volumeInfo;
    if (!info || !info.title) return null;

    const ids = info.industryIdentifiers ?? [];
    const rawIsbn13 = ids.find((i) => i.type === "ISBN_13")?.identifier;
    const rawIsbn10 = ids.find((i) => i.type === "ISBN_10")?.identifier;
    const normalized = rawIsbn13
      ? normalizeIsbn(rawIsbn13)
      : rawIsbn10
        ? normalizeIsbn(rawIsbn10)
        : null;

    return {
      isbn13: normalized?.isbn13 ?? buildFallbackId(info.title, info.authors?.[0]),
      isbn10: normalized?.isbn10,
      title: info.title,
      subtitle: info.subtitle,
      authors: info.authors ?? (author ? [author] : []),
      categories: info.categories ?? [],
      publisher: info.publisher,
      publishedDate: info.publishedDate,
      pageCount: info.pageCount,
      rating: info.averageRating,
      ratingsCount: info.ratingsCount,
      description: info.description,
      coverUrl: toHttpsUrl(
        info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail
      ),
      source: "google",
    };
  } catch {
    return null;
  }
}
