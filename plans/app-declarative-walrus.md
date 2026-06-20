# Plan: Fix Category Management White Screen

## Context

The CategoryListPage was redesigned with a dark tech aesthetic (teal/violet accents, `text-teal-200`, `text-violet-200`, light-colored icons, near-transparent `bg-white/8` overlays). However, the app never applies the `.dark` CSS class to the DOM, so Tailwind's dark mode tokens are never activated. The phone frame renders with light mode tokens — `bg-background: #f4f7fb` (near-white) and `bg-card/95: rgba(255,255,255,0.86)` — making all the light-colored text and icons invisible against the white background. Result: the page appears to be a blank/white screen.

## Root Cause

`src/app/App.tsx` → `AppShell` component's `<section>` (the phone frame) never has the `dark` class applied. The design throughout CategoryListPage (and likely other category sub-pages) assumes dark mode tokens are active.

## Fix

**File:** `src/app/App.tsx`, inside `AppShell`, the `<section>` element at line ~461.

Add `dark` to its className:

```tsx
// Before
className="relative isolate mx-auto flex h-[880px] w-full max-w-[420px] flex-col overflow-hidden border bg-background text-foreground backdrop-blur-2xl"

// After
className="dark relative isolate mx-auto flex h-[880px] w-full max-w-[420px] flex-col overflow-hidden border bg-background text-foreground backdrop-blur-2xl"
```

This activates `.dark` for all children of the phone frame, so:
- `bg-background` → `#080d12` (dark navy)
- `bg-card` → `rgba(28,31,38,0.86)` (dark card)
- `--primary` → `#2dd4bf` (bright teal)
- `text-foreground` → near-white
- All `text-*-200` (teal, violet, cyan, sky, fuchsia, emerald) become visible on the dark background

The outer `<main>` remains in light mode (light gradient desktop background), which is correct — the phone frame should look like a dark-mode mobile device sitting on a light desktop.

## Verification

After applying:
1. The phone frame background turns dark (`#080d12`)
2. Navigate to "分类管理" — category cards are visible with teal/violet icons and light text
3. Navigate to each sub-category page (screens, battery, back cover, all models) — all render with dark backgrounds
4. Bottom nav, home tab, manage tab — all remain functional with appropriate dark styling
5. No white screen on any route

## Critical File

- `src/app/App.tsx` line ~461 — add `dark` class to `<section>` element
