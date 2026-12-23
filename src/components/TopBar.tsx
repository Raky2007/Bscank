"use client";

import React from "react";

export type ActiveTab = "scan" | "library";

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onJumpSection?: (sectionId: string) => void;
  libraryCount: number;
}

export function TopBar({
  activeTab,
  onTabChange,
  onJumpSection,
  libraryCount,
}: TopBarProps) {
  const handleJump = (sectionId: string) => {
    if (activeTab !== "scan") {
      onTabChange("scan");
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
      }, 60);
      return;
    }
    if (onJumpSection) {
      onJumpSection(sectionId);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-outline bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 lg:h-[72px] lg:px-8">
        {/* Left Wordmark */}
        <button
          type="button"
          onClick={() => onTabChange("scan")}
          className="flex items-center gap-2 rounded-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-deep"
        >
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-terracotta" />
          <span className="font-serif text-[20px] font-semibold tracking-tight text-ink">
            BscanK
          </span>
          <span className="hidden rounded-full border border-outline bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-ink-muted sm:inline-flex">
            Web Edition
          </span>
        </button>

        {/* Center Desktop Anchor Links */}
        <nav
          aria-label="Page sections"
          className="hidden items-center gap-6 text-[13px] font-medium md:flex"
        >
          <button
            type="button"
            onClick={() => handleJump("scanner-studio")}
            className={`border-b-2 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-deep ${
              activeTab === "scan"
                ? "border-terracotta text-ink"
                : "border-transparent text-ink-muted hover:text-ink"
            }`}
          >
            Scanner
          </button>
          <button
            type="button"
            onClick={() => handleJump("discover")}
            className="border-b-2 border-transparent py-1 text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-deep"
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => handleJump("older-books")}
            className="border-b-2 border-transparent py-1 text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-deep"
          >
            Cover AI
          </button>
          <button
            type="button"
            onClick={() => handleJump("my-shelf")}
            className="border-b-2 border-transparent py-1 text-ink-muted transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-terracotta-deep"
          >
            My Shelf
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onTabChange("library")}
            aria-current={activeTab === "library" ? "page" : undefined}
            className={`inline-flex h-9 items-center rounded-full border px-3.5 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep ${
              activeTab === "library"
                ? "border-ink bg-surface-subtle text-ink"
                : "border-outline bg-surface-elevated text-ink hover:bg-surface-subtle"
            }`}
          >
            Shelf ({libraryCount})
          </button>
          <button
            type="button"
            onClick={() => {
              onTabChange("scan");
              setTimeout(() => {
                document
                  .getElementById("scanner-studio")
                  ?.scrollIntoView({ behavior: "smooth" });
              }, 60);
            }}
            aria-current={activeTab === "scan" ? "page" : undefined}
            className="inline-flex h-9 items-center rounded-full bg-ink px-4 text-xs font-medium text-white transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-terracotta-deep"
          >
            <span className="sm:hidden">Scan</span>
            <span className="hidden sm:inline">Scan a Book</span>
          </button>
        </div>
      </div>
    </header>
  );
}
