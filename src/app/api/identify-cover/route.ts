import { NextResponse } from "next/server";
import { lookupBookByIsbn, lookupBookByQuery } from "@/lib/books-api";
import { normalizeIsbn } from "@/lib/isbn";
import type { BookMetadata } from "@/types/book";

interface CompactIdentifyResult {
  t?: string;
  a?: string;
  i?: string;
  ok?: boolean;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
  usageMetadata?: unknown;
}

async function callGeminiCover(
  apiKey: string,
  cleanBase64: string,
  mimeType: string,
  mediaResolution: "MEDIA_RESOLUTION_LOW" | "MEDIA_RESOLUTION_MEDIUM"
): Promise<{ parsed: CompactIdentifyResult | null; status: number }> {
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
                inline_data: {
                  mime_type: mimeType,
                  data: cleanBase64,
                },
              },
              {
                text: "Extract book title, author, and ISBN if visible. Leave unknown fields empty.",
              },
            ],
          },
        ],
        generationConfig: {
          mediaResolution,
          thinkingConfig: { thinkingLevel: "MINIMAL" },
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              t: { type: "STRING", description: "Title" },
              a: { type: "STRING", description: "Author" },
              i: { type: "STRING", description: "ISBN digits if visible" },
              ok: {
                type: "BOOLEAN",
                description: "True if cover text is clearly readable",
              },
            },
            required: ["t", "a", "i", "ok"],
          },
          maxOutputTokens: 120,
        },
      }),
    }
  );

  if (!response.ok) {
    return { parsed: null, status: response.status };
  }

  const data = (await response.json()) as GeminiResponse;
  if (process.env.NODE_ENV !== "production") {
    console.log("[identify-cover]", mediaResolution, data.usageMetadata);
  }

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  try {
    return { parsed: JSON.parse(rawText) as CompactIdentifyResult, status: 200 };
  } catch {
    return { parsed: null, status: 422 };
  }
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

    const cleanBase64 = imageBase64.replace(
      /^data:image\/[a-zA-Z+]+;base64,/,
      ""
    );

    // Start at LOW resolution (~280 tokens); retry once at MEDIUM only if unreadable.
    let result = await callGeminiCover(
      apiKey,
      cleanBase64,
      mimeType,
      "MEDIA_RESOLUTION_LOW"
    );

    if (result.status === 200 && result.parsed && result.parsed.ok === false) {
      const retry = await callGeminiCover(
        apiKey,
        cleanBase64,
        mimeType,
        "MEDIA_RESOLUTION_MEDIUM"
      );
      if (retry.status === 200 && retry.parsed) {
        result = retry;
      }
    }

    if (result.status !== 200 && !result.parsed) {
      return NextResponse.json(
        { error: "Cover recognition service returned an error. Please try again." },
        { status: result.status === 422 ? 422 : 502 }
      );
    }

    const title = result.parsed?.t?.trim() ?? "";
    const author = result.parsed?.a?.trim() ?? "";
    const rawIsbn = result.parsed?.i?.trim() ?? "";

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
    if (rawIsbn) {
      const normalized = normalizeIsbn(rawIsbn);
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
        source: "manual",
      };
    }

    return NextResponse.json({
      identified: {
        title,
        author,
        isbn: rawIsbn,
        confidence: result.parsed?.ok ? "high" : "low",
      },
      book,
    });
  } catch (err) {
    console.error("Cover identification failed:", err);
    return NextResponse.json(
      { error: "Failed to analyze book cover image." },
      { status: 500 }
    );
  }
}
