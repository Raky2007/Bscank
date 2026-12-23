"use client";

import React, { useState } from "react";
import { BookOpen, Star } from "@/components/Icons";
import {
  BOOK_TYPES,
  POPULAR_RECOMMENDATIONS,
  type BookType,
} from "@/lib/recommendations";

interface RecommendationsShelfProps {
  onLookupIsbn: (isbn: string) => void;
  disabled?: boolean;
  id?: string;
}

export function RecommendationsShelf({
  onLookupIsbn,
  disabled = false,
  id = "discover",
}: RecommendationsShelfProps) {
  const [activeType, setActiveType] = useState<BookType>("All");

  const filtered =
    activeType === "All"
      ? POPULAR_RECOMMENDATIONS
      : POPULAR_RECOMMENDATIONS.filter((b) => b.type === activeType);

  return (
    <section
      id={id}
      aria-label="Popular recommendations"
      className="flex scroll-mt-24 flex-col gap-5"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-wider text-terracotta-ink uppercase">
            Curated Discovery
          </p>
          <h2 className="mt-1 font-serif text-[26px] leading-tight font-semibold tracking-[-0.2px] text-ink sm:text-[30px]">
            Popular Recommendations
          </h2>
        </div>

        <div
          role="group"
          aria-label="Filter recommendations by book type"
          className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
        >
          {BOOK_TYPES.map((type) => {
            const active = activeType === type;
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveType(type)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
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

      <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
        {filtered.map((book, index) => (
          <div
            key={book.isbn}
            style={{ animationDelay: `${Math.min(index, 3) * 40}ms` }}
            className="book-lift pressable anim-fade-up group flex flex-col rounded-card border border-outline bg-surface-elevated p-3 shadow-[0_8px_24px_-8px_rgba(20,20,20,0.05)] sm:p-4"
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => onLookupIsbn(book.isbn)}
              className="flex flex-1 flex-col text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-deep disabled:opacity-50"
            >
              <div className="relative mb-3 aspect-[2/3] w-full overflow-hidden rounded-cover bg-surface-subtle">
                <div className="absolute inset-0 flex items-center justify-center text-ink-muted/35">
                  <BookOpen className="h-5 w-5" aria-hidden="true" />
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={book.coverUrl}
                  alt={`${book.title} cover`}
                  className="relative h-full w-full object-cover"
                />
                <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-full bg-surface-elevated/90 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink shadow-xs backdrop-blur-sm">
                  {book.rating}
                  <Star
                    className="h-3 w-3 fill-terracotta text-terracotta"
                    aria-hidden="true"
                  />
                </span>
              </div>

              <span className="mb-1.5 self-start rounded-full bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-muted">
                {book.type}
              </span>
              <h3 className="line-clamp-1 font-serif text-[17px] leading-snug font-semibold text-ink">
                {book.title}
              </h3>
              <p className="truncate text-[13px] text-ink-muted">
                {book.author}
              </p>
              <p className="mt-2 hidden line-clamp-2 text-[12px] leading-relaxed text-ink-muted sm:block">
                {book.blurb}
              </p>
            </button>

            <button
              type="button"
              disabled={disabled}
              onClick={() => onLookupIsbn(book.isbn)}
              className="mt-3 hidden min-h-[38px] w-full items-center justify-center rounded-full border border-outline bg-surface text-[12px] font-medium text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep sm:inline-flex"
            >
              View Summary
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
