import { cleanIsbn, isbn13To10 } from "./isbn.ts";

export type BuyRegion = "IN" | "GLOBAL";

export interface BuyLink {
  name: string;
  url: string;
  badge?: string;
  isPrimary?: boolean;
}

/**
 * Generates a primary Amazon link (using ISBN-10 ASIN when available)
 * plus trusted fallback storefronts for a given ISBN-13.
 */
export function getTrustedBuyLinks(
  isbn13: string,
  region: BuyRegion = "IN"
): BuyLink[] {
  const cleanIsbn13 = cleanIsbn(isbn13).replace(/[^0-9]/g, "");
  const isbn10 = isbn13To10(cleanIsbn13);

  const amazonDomain = region === "IN" ? "amazon.in" : "amazon.com";
  const amazonUrl = isbn10
    ? `https://www.${amazonDomain}/dp/${isbn10}`
    : `https://www.${amazonDomain}/s?k=${cleanIsbn13}`;

  const links: BuyLink[] = [
    {
      name: "Amazon",
      url: amazonUrl,
      badge: "Primary",
      isPrimary: true,
    },
  ];

  if (region === "IN") {
    links.push(
      {
        name: "Bookswagon",
        url: `https://www.bookswagon.com/search-books/${cleanIsbn13}`,
        badge: "Best Alt",
      },
      {
        name: "Flipkart",
        url: `https://www.flipkart.com/search?q=${cleanIsbn13}`,
      }
    );
  } else {
    links.push(
      {
        name: "Bookshop.org",
        url: `https://bookshop.org/books?keywords=${cleanIsbn13}`,
        badge: "Indie Alt",
      },
      {
        name: "Barnes & Noble",
        url: `https://www.barnesandnoble.com/s/${cleanIsbn13}`,
      }
    );
  }

  links.push(
    {
      name: "AbeBooks",
      url: `https://www.abebooks.com/servlet/SearchResults?isbn=${cleanIsbn13}`,
      badge: "Used / Rare",
    },
    {
      name: "Open Library",
      url: `https://openlibrary.org/isbn/${cleanIsbn13}`,
      badge: "Preview",
    }
  );

  return links;
}

/**
 * Estimates reading time in hours from page count (~40 pages/hour).
 */
export function estimateReadingHours(pageCount?: number): number | null {
  if (!pageCount || pageCount <= 0) return null;
  return Math.round((pageCount / 40) * 10) / 10;
}
