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
  coverUrl: string;
}

export const POPULAR_RECOMMENDATIONS: RecommendedBook[] = [
  {
    isbn: "9780735211292",
    title: "Atomic Habits",
    author: "James Clear",
    type: "Self-Help",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg",
  },
  {
    isbn: "9780857197689",
    title: "The Psychology of Money",
    author: "Morgan Housel",
    type: "Finance",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780857197689-M.jpg",
  },
  {
    isbn: "9780062316097",
    title: "Sapiens",
    author: "Yuval Noah Harari",
    type: "History",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9780062316097-M.jpg",
  },
  {
    isbn: "9788173711466",
    title: "Wings of Fire",
    author: "A.P.J. Abdul Kalam",
    type: "Biography",
    coverUrl: "https://covers.openlibrary.org/b/isbn/9788173711466-M.jpg",
  },
];
