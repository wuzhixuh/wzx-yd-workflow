# Plan: iOS HIG App – Header Fix + Extended Pages

## Context
The project is a mobile accessory inventory management app styled after iOS Human Interface Guidelines. The current `App.tsx` has a complete home screen. Three changes are requested:
1. Fix the top gap in the sticky header (selected element scope)
2. Add pricing info to category management section
3. Build out all remaining feature pages

---

## 1. Header Gap Fix (selected element only)

**Problem:** The header `<header>` has `py-3` padding, and the scroll container above it has `pt-4`. Together they create visible dead space between the pill indicator and the title block.

**Fix (within the selected `<header>` element):**
- Change `py-3` → `pt-1 pb-3` so the top of the sticky header hugs up tighter
- Remove the small `<p className="text-sm font-semibold text-primary">手机配件库存</p>` subtitle above the h1 — it adds vertical bulk and the app name is already implied by context. Replace with nothing, keeping only the large title.

Result: The `h1` reads as a clean iOS Large Title with no crowding gap.

**File:** `src/app/App.tsx`, lines 67–76

```tsx
<header className="sticky top-0 z-20 -mx-5 flex items-center justify-between bg-background/75 px-5 pt-1 pb-3 backdrop-blur-2xl">
  <div>
    <h1 className="text-[34px] font-extrabold leading-tight tracking-[-0.04em]">库存总览</h1>
  </div>
  <button className="relative grid h-11 w-11 place-items-center rounded-full bg-card shadow-sm ring-1 ring-border active:scale-95">
    <Bell className="h-5 w-5" />
    <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-orange-500 ring-2 ring-card" />
  </button>
</header>
```

---

## 2. Changes Outside the Selected Element (requires user confirmation)

### A. Category Management – Add Pricing
Expand the `categories` data array to include all phone accessory pricing categories with richer metadata (brand, item count, price range). Add a price label to each row in the list section.

Representative additions to `categories`:
- 南方科技苹果小件报价 (existing)
- 石家庄南方科技屏幕报价 (existing)
- 石家庄南方科技电池报价 (existing)
- 全新全原后壳报价 (existing)
- 华为配件报价 (new)
- 小米/红米配件报价 (new)
- OPPO/vivo配件报价 (new)
- 三星配件报价 (new)

Each row shows: icon · name · subcount · price range badge · chevron.

### B. Full Page Suite
Build a multi-page app using React state (no router needed for this prototype). Pages:

| Page | Nav Tab | Key Content |
|------|---------|-------------|
| 库存总览 | Boxes | Current home screen (with header fix) |
| 商品管理 | ShoppingBag | Searchable product list, add/edit modal |
| 扫码操作 | QrCode | QR scanner placeholder + recent scans |
| 数据统计 | BarChart3 | Recharts bar/line charts for in/out trends |
| 出入库记录 | Archive | Filterable transaction history list |

Each page follows the same iOS shell (same outer `<section>` wrapper, same bottom nav, same sticky header with the page title, same scroll container).

**Navigation:** A `useState<PageKey>` at App root drives which page renders. Bottom nav buttons update state. Active tab shows `bg-primary text-primary-foreground`.

---

## Verification
- Visual check: header has no visible gap between pill and title
- Each bottom nav tab switches page content
- Category list shows pricing badges
- Charts render with mock data via recharts
- Dark mode toggled via a `useDark` state on the outer wrapper
