import { NextResponse } from "next/server";
import { lookupBookByIsbn } from "@/lib/books-api";
import { normalizeIsbn } from "@/lib/isbn";

export async function GET(
  _request: Request,
  context: { params: Promise<{ isbn: string }> }
) {
  const { isbn } = await context.params;
  const normalized = normalizeIsbn(isbn);

  if (!normalized) {
    return NextResponse.json(
      { error: "Invalid ISBN-10 or ISBN-13 check digit or format." },
      { status: 400 }
    );
  }

  try {
    const { book } = await lookupBookByIsbn(normalized.isbn13);

    if (!book) {
      return NextResponse.json(
        {
          error: "No book metadata found for this ISBN.",
          isbn13: normalized.isbn13,
          isbn10: normalized.isbn10,
        },
        { status: 404 }
      );
    }

    return NextResponse.json({ book });
  } catch (error) {
    console.error("Book lookup failed:", error);
    return NextResponse.json(
      { error: "Failed to fetch book metadata. Please try again." },
      { status: 502 }
    );
  }
}
