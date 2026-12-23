import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  cleanIsbn,
  isValidIsbn10,
  isValidIsbn13,
  isbn10To13,
  isbn13To10,
  normalizeIsbn,
} from "../isbn.ts";

describe("ISBN utilities", () => {
  it("cleans hyphens, spaces, and lowercase x", () => {
    assert.equal(cleanIsbn("978-0-7352-1129-2"), "9780735211292");
    assert.equal(cleanIsbn("0-8044-2957-x"), "080442957X");
  });

  it("validates ISBN-13 check digits", () => {
    assert.equal(isValidIsbn13("9780735211292"), true);
    assert.equal(isValidIsbn13("9780735211293"), false);
  });

  it("validates ISBN-10 check digits including X", () => {
    assert.equal(isValidIsbn10("0735211299"), true);
    assert.equal(isValidIsbn10("080442957X"), true);
    assert.equal(isValidIsbn10("0735211290"), false);
  });

  it("converts between ISBN-10 and ISBN-13", () => {
    assert.equal(isbn10To13("0735211299"), "9780735211292");
    assert.equal(isbn13To10("9780735211292"), "0735211299");
  });

  it("normalizes both ISBN-10 and ISBN-13 inputs", () => {
    assert.deepEqual(normalizeIsbn("978-0-7352-1129-2"), {
      isbn13: "9780735211292",
      isbn10: "0735211299",
    });
    assert.deepEqual(normalizeIsbn("0735211299"), {
      isbn13: "9780735211292",
      isbn10: "0735211299",
    });
    assert.equal(normalizeIsbn("12345"), null);
  });
});
