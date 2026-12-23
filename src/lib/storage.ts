import type {
  BookMetadata,
  BookStatus,
  BookSummary,
  SavedBook,
} from "@/types/book";

const STORAGE_KEY = "bookscanner.library.v1";

export function loadLibrary(): SavedBook[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedBook[]) : [];
  } catch {
    return [];
  }
}

export function saveLibrary(books: SavedBook[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function findBookByIsbn(
  books: SavedBook[],
  isbn13: string
): SavedBook | undefined {
  return books.find((b) => b.isbn13 === isbn13);
}

export function upsertBook(
  books: SavedBook[],
  book: BookMetadata,
  summary?: BookSummary,
  status?: BookStatus
): SavedBook[] {
  const now = new Date().toISOString();
  const existingIndex = books.findIndex((b) => b.isbn13 === book.isbn13);

  if (existingIndex >= 0) {
    const updated: SavedBook = {
      ...books[existingIndex],
      ...book,
      summary: summary ?? books[existingIndex].summary,
      status: status ?? books[existingIndex].status ?? "wishlist",
      updatedAt: now,
    };
    const next = [...books];
    next[existingIndex] = updated;
    return next;
  }

  const created: SavedBook = {
    ...book,
    id: book.isbn13,
    status: status ?? "wishlist",
    summary,
    savedAt: now,
    updatedAt: now,
  };
  return [created, ...books];
}

export function removeBook(books: SavedBook[], isbn13: string): SavedBook[] {
  return books.filter((b) => b.isbn13 !== isbn13);
}

function escapeCsvField(value: string | number | undefined): string {
  if (value === undefined || value === null) return "";
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportBooksToCsv(books: SavedBook[]): string {
  const headers = [
    "ISBN-13",
    "ISBN-10",
    "Title",
    "Authors",
    "Status",
    "Publisher",
    "Published Date",
    "Page Count",
    "Rating",
    "Tags",
    "About",
    "Best For",
    "Takeaway",
    "Saved At",
  ];

  const rows = books.map((b) =>
    [
      b.isbn13,
      b.isbn10 ?? "",
      b.title,
      b.authors.join("; "),
      b.status ?? "wishlist",
      b.publisher ?? "",
      b.publishedDate ?? "",
      b.pageCount ?? "",
      b.rating ?? "",
      b.summary?.tags?.join("; ") ?? "",
      b.summary?.about ?? "",
      b.summary?.bestFor ?? "",
      b.summary?.takeaway ?? "",
      b.savedAt,
    ]
      .map(escapeCsvField)
      .join(",")
  );

  return [headers.join(","), ...rows].join("\n");
}

export function parseImportedJson(rawJson: string): SavedBook[] {
  const parsed = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) {
    throw new Error("Expected a JSON array of books.");
  }

  return parsed.filter(
    (item): item is SavedBook =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof item.isbn13 === "string" &&
      typeof item.title === "string"
  );
}
