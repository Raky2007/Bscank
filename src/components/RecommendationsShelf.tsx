"use client";

import React, { useState } from "react";
import { BookOpen } from "@/components/Icons";
import {
  BOOK_TYPES,
  POPULAR_RECOMMENDATIONS,
  type BookType,
} from "@/lib/recommendations";

interface RecommendationsShelfProps {
  onLookupIsbn: (isbn: string) => void;
  disabled?: boolean;
}

export function RecommendationsShelf({
  onLookupIsbn,
  disabled = false,
}: RecommendationsShelfProps) {
  const [activeType, setActiveType] = useState<BookType>("All");

  const filtered =
    activeType === "All"
      ? POPULAR_RECOMMENDATIONS
      : POPULAR_RECOMMENDATIONS.filter((b) => b.type === activeType);

  return (
    <section
      aria-label="Popular recommendations"
      className="mt-2 flex flex-col gap-3 border-t border-outline/60 pt-5"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <h2 className="text-[12px] font-semibold tracking-wider text-ink-muted uppercase">
          Popular Recommendations
        </h2>
        <div
          role="group"
          aria-label="Filter recommendations by book type"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
        >
          {BOOK_TYPES.map((type) => {
            const active = activeType === type;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveType(type)}
                className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
                  active
                    ? "bg-ink text-white"
                    : "border border-outline bg-surface-elevated text-ink-muted hover:text-ink"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {filtered.map((book) => (
          <button
            key={book.isbn}
            type="button"
            disabled={disabled}
            onClick={() => onLookupIsbn(book.isbn)}
            className="group flex flex-col rounded-card border border-outline bg-surface-elevated p-3 text-left shadow-[0_8px_24px_-8px_rgba(20,20,20,0.05)] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep disabled:opacity-50"
          >
            <div className="relative mb-2 aspect-[2/3] w-full overflow-hidden rounded-cover bg-surface-subtle">
              <div className="absolute inset-0 flex items-center justify-center text-ink-muted/35">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={book.coverUrl}
                alt={`${book.title} cover`}
                className="relative h-full w-full object-cover"
              />
            </div>
            <h3 className="truncate font-serif text-[16px] leading-snug font-semibold text-ink">
              {book.title}
            </h3>
            <p className="mb-2 truncate text-[13px] text-ink-muted">
              {book.author}
            </p>
            <span className="self-start rounded-full bg-surface-subtle px-2.5 py-0.5 text-[12px] font-medium text-ink-muted">
              {book.type}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
