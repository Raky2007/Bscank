export type BookStatus = "wishlist" | "owned";

export interface BookSummary {
  tags?: string[];
  about: string;
  bestFor: string;
  takeaway: string;
  source: "gemini" | "fallback";
}

export interface BookMetadata {
  isbn13: string;
  isbn10?: string;
  title: string;
  subtitle?: string;
  authors: string[];
  categories?: string[];
  publisher?: string;
  publishedDate?: string;
  pageCount?: number;
  rating?: number;
  ratingsCount?: number;
  description?: string;
  coverUrl?: string;
  source: "google" | "openlibrary" | "merged" | "manual";
}

export interface SavedBook extends BookMetadata {
  id: string;
  status?: BookStatus;
  summary?: BookSummary;
  savedAt: string;
  updatedAt: string;
}
