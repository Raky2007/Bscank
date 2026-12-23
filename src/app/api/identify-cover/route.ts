import { NextResponse } from "next/server";
import { lookupBookByIsbn, lookupBookByQuery } from "@/lib/books-api";
import { normalizeIsbn } from "@/lib/isbn";
import type { BookMetadata } from "@/types/book";

interface IdentifyResult {
  title?: string;
  author?: string;
  publisher?: string;
  isbn?: string;
  confidence?: "high" | "medium" | "low";
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      imageBase64?: string;
      mimeType?: string;
    };

    const { imageBase64, mimeType = "image/jpeg" } = body;
    if (!imageBase64) {
      return NextResponse.json(
        { error: "Missing cover image data." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is not configured for cover recognition." },
        { status: 503 }
      );
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, "");

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Identify the book on this front cover photo (even if it is an older or worn edition with no barcode).
Return ONLY valid JSON with no markdown fences:
{
  "title": "Exact book title",
  "author": "Author name(s) or empty string",
  "publisher": "Publisher if visible or empty string",
  "isbn": "ISBN if visible or empty string",
  "confidence": "high" | "medium" | "low"
}`,
                },
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: cleanBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 256,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Cover recognition service returned an error. Please try again." },
        { status: 502 }
      );
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);

    if (!jsonMatch) {
      return NextResponse.json(
        {
          error:
            "Could not clearly read the book cover. Try a brighter, straight-on photo.",
        },
        { status: 422 }
      );
    }

    const identified = JSON.parse(jsonMatch[0]) as IdentifyResult;
    const title = identified.title?.trim() ?? "";
    const author = identified.author?.trim() ?? "";

    if (!title) {
      return NextResponse.json(
        {
          error:
            "No book title detected on the cover. Try moving closer or adjusting lighting.",
        },
        { status: 422 }
      );
    }

    let book: BookMetadata | null = null;
    if (identified.isbn) {
      const normalized = normalizeIsbn(identified.isbn);
      if (normalized) {
        const res = await lookupBookByIsbn(normalized.isbn13);
        book = res.book;
      }
    }

    if (!book) {
      book = await lookupBookByQuery(title, author);
    }

    if (!book) {
      const fallbackId = `COVER-${title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "")
        .slice(0, 12)}`;
      book = {
        isbn13: fallbackId,
        title,
        authors: author ? [author] : [],
        publisher: identified.publisher?.trim() || undefined,
        source: "manual",
      };
    }

    return NextResponse.json({ identified, book });
  } catch (err) {
    console.error("Cover identification failed:", err);
    return NextResponse.json(
      { error: "Failed to analyze book cover image." },
      { status: 500 }
    );
  }
}
