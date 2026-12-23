import type { BookMetadata, BookSummary } from "@/types/book";

export interface FeaturedBookEntry {
  book: BookMetadata;
  summary: BookSummary;
}

export const FEATURED_BOOKS: Record<string, FeaturedBookEntry> = {
  "9780735211292": {
    book: {
      isbn13: "9780735211292",
      isbn10: "0735211299",
      title: "Atomic Habits",
      subtitle: "An Easy & Proven Way to Build Good Habits & Break Bad Ones",
      authors: ["James Clear"],
      categories: ["Self-Help"],
      publisher: "Avery",
      publishedDate: "2018-10-16",
      pageCount: 320,
      rating: 4.8,
      coverUrl: "https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg",
      source: "merged",
    },
    summary: {
      tags: ["Self-Help", "Accessible", "Practical"],
      about:
        "A practical framework for building good habits, breaking bad ones, and compounding tiny daily improvements.",
      bestFor:
        "Anyone wanting actionable systems to stick with routines instead of relying on willpower.",
      takeaway:
        "You do not rise to the level of your goals; you fall to the level of your systems.",
      source: "fallback",
    },
  },
  "9780857197689": {
    book: {
      isbn13: "9780857197689",
      isbn10: "0857197681",
      title: "The Psychology of Money",
      authors: ["Morgan Housel"],
      categories: ["Finance"],
      publisher: "Harriman House",
      publishedDate: "2020-09-08",
      pageCount: 256,
      rating: 4.7,
      coverUrl: "https://covers.openlibrary.org/b/isbn/9780857197689-M.jpg",
      source: "merged",
    },
    summary: {
      tags: ["Finance", "Story-driven", "Accessible"],
      about:
        "Eighteen short stories exploring how human behavior and emotion drive real-world financial decisions.",
      bestFor:
        "Readers who want timeless money wisdom without dense spreadsheets or market jargon.",
      takeaway:
        "Doing well with money depends far more on how you behave than on how smart you are.",
      source: "fallback",
    },
  },
  "9780062316097": {
    book: {
      isbn13: "9780062316097",
      isbn10: "0062316095",
      title: "Sapiens",
      subtitle: "A Brief History of Humankind",
      authors: ["Yuval Noah Harari"],
      categories: ["History"],
      publisher: "Harper",
      publishedDate: "2015-02-10",
      pageCount: 464,
      rating: 4.6,
      coverUrl: "https://covers.openlibrary.org/b/isbn/9780062316097-M.jpg",
      source: "merged",
    },
    summary: {
      tags: ["History", "Big-picture", "Engaging"],
      about:
        "A sweeping history tracing how Homo sapiens grew from foraging bands to global civilizations.",
      bestFor:
        "Curious readers who enjoy big-idea narratives connecting biology, culture, and economics.",
      takeaway:
        "Humans dominate the planet because we cooperate flexibly through shared stories and beliefs.",
      source: "fallback",
    },
  },
  "9788173711466": {
    book: {
      isbn13: "9788173711466",
      isbn10: "8173711461",
      title: "Wings of Fire",
      subtitle: "An Autobiography",
      authors: ["A.P.J. Abdul Kalam", "Arun Tiwari"],
      categories: ["Biography"],
      publisher: "Universities Press",
      publishedDate: "1999",
      pageCount: 180,
      rating: 4.8,
      coverUrl: "https://covers.openlibrary.org/b/isbn/9788173711466-M.jpg",
      source: "merged",
    },
    summary: {
      tags: ["Biography", "Inspiring", "Quick read"],
      about:
        "The autobiography of Dr. A.P.J. Abdul Kalam, from humble beginnings in Rameswaram to India's space and missile programs.",
      bestFor:
        "Students, engineers, and readers looking for a grounded story of perseverance and leadership.",
      takeaway:
        "Curiosity, teamwork, and disciplined effort can turn modest roots into extraordinary impact.",
      source: "fallback",
    },
  },
};

export function getFeaturedBook(isbn13: string): FeaturedBookEntry | null {
  return FEATURED_BOOKS[isbn13] ?? null;
}
