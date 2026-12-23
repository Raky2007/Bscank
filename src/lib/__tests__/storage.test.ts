import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  exportBooksToCsv,
  findBookByIsbn,
  parseImportedJson,
  removeBook,
  upsertBook,
} from "../storage.ts";
import type { BookMetadata, SavedBook } from "../../types/book.ts";

const sampleBook: BookMetadata = {
  isbn13: "9780735211292",
  isbn10: "0735211299",
  title: "Atomic Habits",
  authors: ["James Clear"],
  publisher: "Avery",
  pageCount: 320,
  rating: 4.8,
  source: "google",
};

describe("Library storage helpers", () => {
  it("upserts, finds, updates status, and removes books by ISBN-13", () => {
    let library: SavedBook[] = [];
    library = upsertBook(
      library,
      sampleBook,
      {
        tags: ["Self-Help", "Accessible", "Practical"],
        about: "How tiny daily habits compound into remarkable results.",
        bestFor: "Anyone building lasting routines.",
        takeaway: "Focus on systems rather than goals.",
        source: "fallback",
      },
      "wishlist"
    );

    assert.equal(library.length, 1);
    assert.equal(findBookByIsbn(library, "9780735211292")?.status, "wishlist");

    // Update existing entry status to owned without duplicating
    library = upsertBook(
      library,
      { ...sampleBook, pageCount: 325 },
      undefined,
      "owned"
    );
    assert.equal(library.length, 1);
    assert.equal(library[0].pageCount, 325);
    assert.equal(library[0].status, "owned");

    library = removeBook(library, "9780735211292");
    assert.equal(library.length, 0);
  });

  it("exports CSV with status/tags and parses JSON backups", () => {
    const library = upsertBook(
      [],
      sampleBook,
      {
        tags: ["Self-Help", "Accessible", "Practical"],
        about: "About text.",
        bestFor: "Best for text.",
        takeaway: "Takeaway text.",
        source: "gemini",
      },
      "owned"
    );
    const csv = exportBooksToCsv(library);
    assert.match(csv, /^ISBN-13,ISBN-10,Title,Authors,Status,/);
    assert.match(csv, /9780735211292,0735211299,Atomic Habits,James Clear,owned/);

    const roundTripped = parseImportedJson(JSON.stringify(library));
    assert.equal(roundTripped.length, 1);
    assert.equal(roundTripped[0].status, "owned");
  });
});
