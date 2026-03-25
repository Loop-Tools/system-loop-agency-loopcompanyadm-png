# Loop Tools — Interface Design System

Extracted from codebase on 2026-03-25.

---

## Brand Identity

**Loop Tools** is a content approval and operational management platform for marketing teams.
UI tone: professional, compact, modern. Dark sidebar + light main content area.

---

## Color Tokens

### Primary Palette
| Token | Value | Usage |
|-------|-------|-------|
| `brand-dark` | `#1a0d2c` | Sidebar bg, primary text, headings |
| `brand-accent` | `#e67efa` | Active states, links, highlights, CTAs |
| `brand-accent-subtle` | `rgba(230,127,250,0.15)` | Accent backgrounds, hover fills |

### Neutrals
| Token | Value | Usage |
|-------|-------|-------|
| `surface` | `#ffffff` | Main content bg |
| `surface-muted` | `#f5f4f8` | V2 page bg, secondary surfaces |
| `surface-subtle` | `#F9FAFC` | Filter panels, inactive areas |
| `border-default` | `rgba(0,0,0,0.06)` | Subtle card/row borders |
| `border-strong` | `rgba(0,0,0,0.07)` | Slightly more visible borders |
| `slate-50` | `#f8fafc` | Hover states on light bg |

### Text on Dark (Sidebar)
| Token | Value | Usage |
|-------|-------|-------|
| `text-on-dark` | `#ffffff` | Primary text on sidebar |
| `text-on-dark-secondary` | `rgba(255,255,255,0.5)` | Secondary/muted on sidebar |
| `text-on-dark-tertiary` | `rgba(255,255,255,0.4)` | Tertiary/disabled on sidebar |

### Semantic
| Token | Value | Usage |
|-------|-------|-------|
| `success` | `#00C875` | Success states |
| `whatsapp` | `#25D366` | WhatsApp support button |

> **Note:** Tailwind `brand.*` tokens (sky blue) defined in `tailwind.config.ts` are unused.
> All components use inline hex. Consider migrating to Tailwind tokens.

---

## Spacing Scale

Base unit: **4px (0.25rem / Tailwind spacing-1)**

| Scale | Tailwind | px | Usage |
|-------|----------|----|-------|
| 0.5 | `space-0.5` | 2px | Micro gaps, icon alignment |
| 1 | `space-1` | 4px | Minimal padding, checkboxes |
| 1.5 | `space-1.5` | 6px | Compact items, dropdown rows |
| 2 | `space-2` | 8px | Buttons, list items |
| 2.5 | `space-2.5` | 10px | Form inputs, badges |
| 3 | `space-3` | 12px | Nav items, content spacing |
| 4 | `space-4` | 16px | Headers, main padding |
| 5 | `space-5` | 20px | Sidebar sections (V2) |
| 6 | `space-6` | 24px | Sidebar header, cards, modals |

**Dominant patterns:** px-3 (18x), px-2 (15x), px-4 (12x), py-1.5 (14x), py-2 (12x)

---

## Border Radius

| Token | Tailwind | Value | Usage |
|-------|----------|-------|-------|
| Default | `rounded-lg` | 8px | **Most common** — buttons, inputs, cards, nav items |
| Pill | `rounded-full` | 9999px | Badges, avatars, status pills |
| Subtle | `rounded` | 4px | Checkboxes, minimal elements |
| Large | `rounded-xl` | 12px | Cards, modals, modern surfaces |
| XL | `rounded-2xl` | 16px | Icon containers, hero elements |

---

## Depth Strategy: **Borders-first**

58 border instances vs 12 shadow instances across codebase.

### Borders (primary)
- Default: `1px solid rgba(0,0,0,0.06)` — subtle, almost invisible
- Strong: `1px solid rgba(0,0,0,0.07)` — slightly visible separation
- Tailwind equivalents: `border-slate-100`, `border-slate-200`

### Shadows (secondary — use sparingly)
| Usage | Class |
|-------|-------|
| Modals, overlays | `shadow-xl` |
| Floating buttons, popovers | `shadow-lg` |
| Card hover states | `shadow-md` |
| V2 flat components | **no shadow** |

> V2 components use **no borders, no shadows** — depth through color/opacity changes only.

---

## Typography

### Scale
| Size | Tailwind | px | Frequency | Usage |
|------|----------|----|-----------|-------|
| xs | `text-xs` | 12px | 30x | Captions, badges, helper text |
| sm | `text-sm` | 14px | 40x | **Default** — body, nav items, labels |
| 10px | `text-[10px]` | 10px | 8x | Tiny counts, compact labels |
| 11px | `text-[11px]` | 11px | 6x | Operational board tiny labels |
| 2xl | `text-2xl` | 24px | 2x | Page headings |

### Weights
| Weight | Tailwind | Frequency | Usage |
|--------|----------|-----------|-------|
| Normal | `font-normal` | 8x | Body text, secondary |
| Medium | `font-medium` | 14x | Buttons, nav items |
| Semibold | `font-semibold` | 16x | Active states, badges, emphasis |
| Bold | `font-bold` | 10x | Headings, group names |

**Default text:** `text-sm font-medium`
**Emphasis:** `text-sm font-semibold`
**Labels/badges:** `text-xs font-medium`

---

## Component Patterns

### Navigation Item
```
px-3 py-2.5 rounded-lg text-sm font-medium
Active: bg-brand-accent-subtle text-brand-accent font-semibold
Hover: bg-white/10 (dark sidebar) or bg-slate-50 (light)
Gap: gap-3 between icon and label
```

### Button
```
Default:   px-4 py-2 rounded-lg text-sm font-medium
Compact:   px-3 py-1.5 rounded-lg text-sm font-medium
Small:     px-2 py-1 rounded rounded text-xs font-medium
Icon-only: p-1.5 rounded-lg
Primary:   bg-brand-accent text-white
```

### Status Pill
```
Medium: px-2.5 py-0.5 rounded-full text-xs font-semibold h-6
Small:  px-2 py-0.5 rounded-full text-[10px] font-semibold h-5
```

### Card / Panel
```
V1 (bordered): border border-slate-100 rounded-lg p-4 bg-white
V2 (flat):     rounded-xl p-4 bg-white (no border, no shadow)
Hover:         shadow-md transition
```

### Table Row (Operational Board)
```
Height: ~36px
Padding: px-4 py-2
Border-bottom: 1px solid rgba(0,0,0,0.06)
Hover: bg-slate-50
```

### Toolbar
```
Height: ~44px
Padding: px-4
Border-bottom: 1px solid border-default
Gap: gap-2 between items
```

### Sidebar
```
Width: 240px (collapsed: 60px)
Background: #1a0d2c
Padding: px-3 py-4
Section padding: px-6
```

---

## Themes: V1 vs V2

| Aspect | V1 | V2 |
|--------|----|----|
| Borders | 1px solid rgba(0,0,0,0.06) | None |
| Shadows | Occasional | None |
| Depth | Borders | Color + opacity |
| BG | white | #f5f4f8 |
| Radius | rounded-lg | rounded-xl |
| Feel | Structured, traditional | Flat, modern |

---

## Anti-patterns to Avoid

- Do not mix V1 (bordered) and V2 (flat) depth strategies in the same view
- Do not use `brand.*` Tailwind tokens — they are sky blue and unused; use hex inline or create new tokens
- Do not use `text-base` or larger for UI chrome — keep to `text-sm` / `text-xs`
- Do not use `shadow-xl` inside content areas — reserve for modals/overlays only
- Avoid mixing `rounded` and `rounded-lg` in the same component family
