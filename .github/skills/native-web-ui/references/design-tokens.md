# Design Tokens — Alina Eye Camp

All values are extracted from `client/src/index.css` and `client/tailwind.config.ts`.
Always use CSS variables where available; Tailwind utilities for layout/spacing.

---

## Color Palette

### CSS Variables (use these in inline styles)

```css
/* Backgrounds */
--bg:      #F0F2F5   /* Page background — light gray */
--surface: #FFFFFF   /* Cards, panels, modals */
--border:  #D8DCE4   /* Dividers, input borders (default) */

/* Brand / Navigation */
--navy:      #1E2B4A  /* Header, primary nav */
--navy-2:    #2C3E62  /* Header hover/active states */

/* Text */
--text:   #111827  /* Primary body text */
--text-2: #4B5563  /* Secondary / labels */
--text-3: #9CA3AF  /* Placeholder / disabled */

/* Station colors — use on station-specific pages */
--c-reg:  #1BA870  /* Registration → green */
--c-vis:  #6B7D93  /* Vision/pre-screen → slate */
--c-refr: #D4920A  /* Refraction → amber */
--c-cons: #9055A2  /* Consultation → purple */
--c-pay:  #E06020  /* Payment → orange */
```

### Tailwind Utility Classes (station colors)

```
bg-reg    text-reg    border-reg    /* #1BA870 */
bg-vis    text-vis    border-vis    /* #6B7D93 */
bg-refr   text-refr   border-refr   /* #D4920A */
bg-cons   text-cons   border-cons   /* #9055A2 */
bg-pay    text-pay    border-pay    /* #E06020 */
bg-navy   text-navy   border-navy   /* #1E2B4A */
```

### Semantic Severity Colors (for groups / status)

```
Group 1 / OK:      bg:#DCFCE7  text:#166534  border:#86EFAC  selected:#16A34A
Group 2 / Warning: bg:#FEF9C3  text:#854D0E  border:#FDE047  selected:#CA8A04
Group 3 / Danger:  bg:#FEE2E2  text:#991B1B  border:#FCA5A5  selected:#DC2626
```

---

## Border Radius

```css
--radius:    12px   /* Default: cards, fields, badges */
--radius-lg: 16px   /* Large: modals, tile accents */

/* Tailwind equivalents */
rounded-xl   = 12px  (most components)
rounded-2xl  = 16px  (tiles, major containers)
rounded-lg   = 8px   (small badges, mini chips)
rounded-full = 9999px (avatar circles, dot indicators)
```

---

## Spacing Scale

For consistent feel, prefer these multiples of 4:

```
4px   — tight (between icon and badge text)
8px   — small gap (inside chips, between related elements)
12px  — compact padding (PatientCard compact mode)
16px  — standard padding (cards, modal body)
20px  — medium (page horizontal padding px-5)
24px  — large (section gaps)
32px  — section padding (form sections)
```

---

## Typography

Font: **Noto Sans** (loaded from Google Fonts — excellent Vietnamese support)  
Fallbacks: `DM Sans`, `system-ui`, `sans-serif`

```
/* Sizes */
text-xs   = 12px  — badges, timestamps, helper text
text-sm   = 14px  — secondary labels, descriptions
text-base = 16px  — field labels (.field-label), navigation
text-lg   = 18px  — field values (.field), body copy
text-xl   = 20px  — page subtitles
text-2xl  = 24px  — section headers
text-tile = 22px  — station tile labels (custom)

/* Weights */
font-normal   — placeholder/disabled text
font-medium   — secondary descriptors
font-semibold — emphasized labels
font-bold     — all interactive elements, headings, values
font-extrabold — hero/large numbers

/* Line heights */
Most buttons: leading-none (no line gap needed)
Body copy: leading-normal (1.5)
Tile labels: leading-tight (1.2) via text-tile custom
```

---

## Shadows

```css
/* Component shadows */
Card standard:   box-shadow: 0 1px 4px rgba(0,0,0,0.08)
Tile:            box-shadow: 0 4px 12px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.15)
Button solid:    box-shadow: 0 4px 12px rgba(0,0,0,0.20)
Numkey:          box-shadow: 0 2px 4px rgba(0,0,0,0.10)
Selected chip:   box-shadow: 0 3px 10px rgba(0,0,0,0.20)
Modal:           shadow-2xl (Tailwind, ~0 25px 50px rgba(0,0,0,0.25))
```

---

## Component Heights (touch targets)

```
Header bar:        56px   (h-14, fixed)
Large input field: 60px   (.field)
Action button:     64px   (.btn-solid, .btn-outline)
Compact button:    48px   (secondary/inline buttons)
Patient avatar:    48px   (standard mode)
Queue row:         min 72px
Numpad key:        72px   (.numkey)
IOP key:           48px   (inline numpad)
Drum item height:  60px   (ITEM_H constant)
Station tile:      min 130px, aspect-ratio 1/1
```

---

## Animations

Defined in `tailwind.config.ts` and `index.css`:

```
animate-fade-in   — opacity 0→1, 150ms ease-out  — use on modals appearing
animate-slide-up  — opacity + translateY(8px→0), 200ms ease-out  — use on modal content
animate-press     — scale 1→0.95→1, 100ms ease-out  — use on button press confirmation
animate-pulse     — Tailwind default — use on offline indicator dot
animate-pulse-dot — custom pulseDot, 1.5s — use on NetworkBanner dot
```

Stagger tiles with `animationDelay: \`${i * 0.05}s\``

---

## Z-Index Layers

```
z-0    — base content
z-10   — drum picker overlays (fade gradients)
z-20   — sticky elements (station progress bar)
z-40   — dropdowns, tooltips
z-50   — modals, full-screen overlays
```
