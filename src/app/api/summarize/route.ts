import { NextResponse } from "next/server";
import type { BookSummary } from "@/types/book";

interface SummarizeRequestBody {
  title?: string;
  authors?: string[];
  categories?: string[];
  description?: string;
  publisher?: string;
  pageCount?: number;
}

function buildFallbackTags(body: SummarizeRequestBody): string[] {
  const genre = body.categories?.[0]?.split("/")[0]?.trim() || "General";
  const pacing =
    body.pageCount && body.pageCount > 450
      ? "Deep dive"
      : body.pageCount && body.pageCount < 220
        ? "Quick read"
        : "Steady-paced";
  return [genre, "Accessible", pacing];
}

function buildFallbackSummary(body: SummarizeRequestBody): BookSummary {
  const title = body.title?.trim() || "This book";
  const authorText =
    body.authors && body.authors.length > 0
      ? `by ${body.authors.slice(0, 2).join(", ")}`
      : "";

  const cleanDesc = (body.description ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const sentences = cleanDesc
    ? cleanDesc.split(/(?<=[.!?])\s+/).filter((s) => s.length > 45)
    : [];

  const about =
    sentences[0] ||
    `${title} ${authorText}`.trim() +
      " explores key ideas and practical perspectives on its core subject.";

  const bestFor =
    sentences[1] ||
    `Readers interested in ${title} looking for an accessible, structured read.`;

  const takeaway =
    sentences[2] ||
    (body.pageCount
      ? `A ${body.pageCount}-page read offering actionable insights you can evaluate quickly.`
      : "Provides clear concepts and takeaways worth considering for your reading list.");

  return {
    tags: buildFallbackTags(body),
    about: about.slice(0, 220),
    bestFor: bestFor.slice(0, 220),
    takeaway: takeaway.slice(0, 220),
    source: "fallback",
  };
}

function parseGeminiJson(text: string): Omit<BookSummary, "source"> | null {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;

  try {
    const parsed = JSON.parse(jsonMatch[0]) as {
      tags?: unknown;
      about?: string;
      bestFor?: string;
      takeaway?: string;
    };
    if (parsed.about && parsed.bestFor && parsed.takeaway) {
      const tags = Array.isArray(parsed.tags)
        ? parsed.tags
            .filter((t): t is string => typeof t === "string" && t.trim().length > 0)
            .slice(0, 3)
            .map((t) => t.trim())
        : undefined;

      return {
        tags: tags && tags.length > 0 ? tags : undefined,
        about: parsed.about.trim(),
        bestFor: parsed.bestFor.trim(),
        takeaway: parsed.takeaway.trim(),
      };
    }
  } catch {
    return null;
  }
  return null;
}

export async function POST(request: Request) {
  let body: SummarizeRequestBody;
  try {
    body = (await request.json()) as SummarizeRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!body.title) {
    return NextResponse.json(
      { error: "Book title is required to generate a summary." },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json({ summary: buildFallbackSummary(body) });
  }

  const prompt = `Analyze this book and return ONLY valid JSON with no markdown fences:
{
  "tags": ["Genre (1-2 words)", "Difficulty/Tone (1-2 words)", "Pacing (1-2 words)"],
  "about": "One crisp sentence under 22 words explaining what the book is about.",
  "bestFor": "One crisp sentence under 22 words describing who should read it.",
  "takeaway": "One crisp sentence under 22 words stating the main insight or payoff."
}

Book Title: ${body.title}
Author: ${body.authors?.join(", ") || "Unknown"}
Categories: ${body.categories?.join(", ") || "Unknown"}
Description: ${body.description || "No description provided."}`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 512,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    if (!response.ok) {
      return NextResponse.json({ summary: buildFallbackSummary(body) });
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
    const parsed = parseGeminiJson(rawText);

    if (!parsed) {
      return NextResponse.json({ summary: buildFallbackSummary(body) });
    }

    return NextResponse.json({
      summary: {
        ...parsed,
        tags: parsed.tags ?? buildFallbackTags(body),
        source: "gemini",
      } satisfies BookSummary,
    });
  } catch {
    return NextResponse.json({ summary: buildFallbackSummary(body) });
  }
}
