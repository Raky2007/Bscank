"use client";

import React from "react";

export type ActiveTab = "scan" | "library";

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  libraryCount: number;
}

export function TopBar({
  activeTab,
  onTabChange,
  libraryCount,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-outline bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-5 sm:px-6">
        <button
          type="button"
          onClick={() => onTabChange("scan")}
          className="flex items-center gap-2 rounded-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-deep"
        >
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-terracotta" />
          <span className="text-base font-semibold tracking-tight text-ink">
            BookScanner
          </span>
        </button>

        <nav
          aria-label="Primary views"
          className="inline-flex items-center rounded-full border border-outline bg-surface-subtle p-1"
        >
          <button
            type="button"
            onClick={() => onTabChange("scan")}
            aria-current={activeTab === "scan" ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
              activeTab === "scan"
                ? "bg-surface-elevated text-ink shadow-[0_2px_8px_-2px_rgba(20,20,20,0.08)]"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Scan
          </button>
          <button
            type="button"
            onClick={() => onTabChange("library")}
            aria-current={activeTab === "library" ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-xs font-medium tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
              activeTab === "library"
                ? "bg-surface-elevated text-ink shadow-[0_2px_8px_-2px_rgba(20,20,20,0.08)]"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            Library ({libraryCount})
          </button>
        </nav>
      </div>
    </header>
  );
}
