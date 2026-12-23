---
trigger: model_decision
description: "Apply minimal YAGNI coding rules whenever building features, adding dependencies, or refactoring BookScanner components."
---

# Minimal Coding Rules (BookScanner)
Before writing code, trace the files the change touches, then stop at the first option that satisfies the requirement:
1. Skip it if not requested or needed now.
2. Reuse existing helpers/components in `src/components` and `src/lib`.
3. Use standard library or native browser features (native `<dialog>`, `<form>`, `localStorage`, CSS/Tailwind) before installing npm packages.
4. Write the smallest clean implementation that keeps validation, error handling, security, and accessibility intact.
5. Keep BookScanner tokens from `src/app/globals.css` unchanged (`#FAF9F6`, `#141414`, `#D95D39`, `#C04825`, `rounded-modal`, `rounded-card`, `rounded-cover`).

At the end of your reply, briefly list what you skipped and any edge case to verify.

