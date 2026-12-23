import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { estimateReadingHours, getTrustedBuyLinks } from "../buyLinks.ts";

describe("Buy links and reading time helpers", () => {
  it("generates India primary Amazon ASIN link and fallbacks for 978 ISBN-13", () => {
    const links = getTrustedBuyLinks("9780735211292", "IN");
    assert.equal(links[0].name, "Amazon");
    assert.equal(links[0].isPrimary, true);
    assert.equal(links[0].url, "https://www.amazon.in/dp/0735211299");
    assert.ok(links.some((l) => l.name === "Bookswagon"));
    assert.ok(links.some((l) => l.name === "Flipkart"));
    assert.ok(links.some((l) => l.name === "AbeBooks"));
    assert.ok(links.some((l) => l.name === "Open Library"));
  });

  it("generates Global links and falls back to search URL for 979 ISBN-13", () => {
    const links = getTrustedBuyLinks("9798212345678", "GLOBAL");
    assert.equal(
      links[0].url,
      "https://www.amazon.com/s?k=9798212345678"
    );
    assert.ok(links.some((l) => l.name === "Bookshop.org"));
    assert.ok(links.some((l) => l.name === "Barnes & Noble"));
  });

  it("estimates reading hours at 40 pages/hour", () => {
    assert.equal(estimateReadingHours(320), 8);
    assert.equal(estimateReadingHours(260), 6.5);
    assert.equal(estimateReadingHours(undefined), null);
  });
});
