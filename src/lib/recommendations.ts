export const BOOK_TYPES = [
  "All",
  "Self-Help",
  "Finance",
  "History",
  "Biography",
] as const;

export type BookType = (typeof BOOK_TYPES)[number];

export interface RecommendedBook {
  isbn: string;
  title: string;
  author: string;
  type: Exclude<BookType, "All">;
  rating: string;
  blurb: string;
  coverUrl: string;
}

export const POPULAR_RECOMMENDATIONS: RecommendedBook[] = [
  {
    isbn: "9780735211292",
    title: "Atomic Habits",
    author: "James Clear",
    type: "Self-Help",
    rating: "4.8",
    blurb: "A practical framework for compounding small daily habits into lasting change.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg",
  },
  {
    isbn: "9780857197689",
    title: "The Psychology of Money",
    author: "Morgan Housel",
    type: "Finance",
    rating: "4.7",
    blurb: "Timeless stories showing how behavior matters more than spreadsheets in wealth.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780857197689-M.jpg",
  },
  {
    isbn: "9780062316097",
    title: "Sapiens",
    author: "Yuval Noah Harari",
    type: "History",
    rating: "4.6",
    blurb: "A sweeping narrative of how humans shaped societies, beliefs, and the modern world.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780062316097-M.jpg",
  },
  {
    isbn: "9788173711466",
    title: "Wings of Fire",
    author: "A.P.J. Abdul Kalam",
    type: "Biography",
    rating: "4.8",
    blurb: "The inspiring autobiography of India's beloved scientist and former President.",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9788173711466-M.jpg",
  },
];
