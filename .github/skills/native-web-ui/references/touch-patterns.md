# Touch Patterns — Alina Eye Camp

Techniques for making web UI feel truly native on iPad/tablet. Every pattern here is already
applied globally or in existing components — follow them exactly for consistency.

---

## Global Setup (already in `index.css`)

These are applied once on `html, body, #root` — never remove them:

```css
/* Kill 300ms tap delay on all interactive elements */
touch-action: manipulation;

/* Remove blue flash on tap (iOS/Android) */
-webkit-tap-highlight-color: transparent;

/* Prevent iOS elastic over-scroll bounce */
overscroll-behavior: none;

/* Prevent font zoom on rotate */
-webkit-text-size-adjust: 100%;

/* Smooth font rendering on retina */
-webkit-font-smoothing: antialiased;
```

---

## Press / Active State Patterns

### Standard Button (scale + brightness)
```tsx
// Tailwind classes — use on ALL interactive elements
className="transition-all duration-100 active:scale-[0.97] active:brightness-90"

// For smaller elements
className="transition-all duration-75 active:scale-95 active:bg-gray-100"
```

### Pointer Event Scaling (cards with onClick)
For card-style elements where CSS `:active` doesn't feel responsive enough:
```tsx
onPointerDown={e => (e.currentTarget.style.transform = 'scale(0.99)')}
onPointerUp={e   => (e.currentTarget.style.transform = 'scale(1)')}
onPointerLeave={e => (e.currentTarget.style.transform = 'scale(1)')} // reset if drag-out
```

### Hover Border Highlight (desktop + stylus)
```tsx
onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--c-reg)')}
onMouseLeave={e => (e.currentTarget.style.borderColor = 'transparent')}
```

---

## Touch Target Sizes

**Minimum 48×48px on every interactive element.** Never go below this.

```tsx
// Correct — icon button
<button className="w-12 h-12 rounded-xl flex items-center justify-center"> 
  <Icon />
</button>

// Correct — inline text-link button (use padding to expand hit area)
<button className="py-2 px-1 min-h-[48px]">Đổi</button>

// Wrong — too small
<button className="w-8 h-8">...</button>
```

Recommended sizes by type:
```
Primary action (full-width):  h-16 (64px)  ← .btn-solid
Secondary / inline:           h-12 (48px)
Icon button in header:        w-10 h-10 (40px) — acceptable in nav context
Close button in modal:        w-9 h-9 (36px OK for × in fixed position)
Numpad key:                   h-[72px]     ← .numkey
```

---

## `onPointerDown` vs `onClick`

For **numpad keys and drum pickers** where you want *instant* response (no wait for pointer-up):

```tsx
// Instant response — no up/leave delay
onPointerDown={e => { e.preventDefault(); handleKeyPress(k) }}

// Note: e.preventDefault() prevents the follow-up synthetic click event
// which would double-fire the handler
```

Use `onClick` for navigation, form submit, modal open/close — these need the full press-and-release gesture.

---

## Scroll Snap (Drum Picker)

The year drum picker uses CSS scroll snap for native iOS picker feel:

```css
/* Container */
.drum-wrap {
  overflow-y: scroll;
  scroll-snap-type: y mandatory;
  -webkit-overflow-scrolling: touch;  /* momentum scrolling on iOS */
  scrollbar-width: none;
  height: 240px;
}
.drum-wrap::-webkit-scrollbar { display: none; }

/* Items */
.drum-item {
  scroll-snap-align: center;
  height: 60px;            /* ITEM_H — must be constant */
  flex-shrink: 0;          /* prevent compression */
}
```

Programmatic scroll with `scrollTo({ behavior: 'smooth' })` for arrow/click navigation.

---

## Expanding Inline Keyboard

Pattern used on IOPInput — a button that toggles a mini numeric keyboard *below* itself:

```tsx
const [focused, setFocused] = useState(false)

<button onClick={() => setFocused(v => !v)}
  className="rounded-2xl border-2 font-bold transition-all"
  style={{ borderColor: focused ? '#2563EB' : '#E5E7EB' }}>
  {value || 'tap to enter'}
</button>

{focused && (
  <div className="grid grid-cols-3 gap-1.5 mt-2">
    {KEYS.map(k => (
      <button onPointerDown={e => { e.preventDefault(); append(k) }}
        className="numkey">
        {k}
      </button>
    ))}
  </div>
)}
```

Why not a real `<input>`? On tablet, the OS keyboard covers the screen and breaks the layout. Custom keypads keep everything visible.

---

## Form Navigation (Step-Based)

For multi-step data collection (like RegistrationFormPage), use a step machine instead of a
single long form. This mirrors iOS setup flows:

```tsx
type Step = 'name' | 'birth' | 'gender' | 'phone' | 'done'

// Render only the active step — full-screen, centered
// Include a clear progress indicator (numbered/labeled)
// Auto-advance after valid input where possible (e.g. after gender selection)
// Large "Next" / "Confirm" button pinned to bottom of viewport
```

Benefits:
- One decision at a time reduces cognitive load
- Large text/controls per step — no cramped tiny fields
- Natural sequence mirrors verbal registration workflow

---

## Safe Area Insets (Notched iPads)

Applied via CSS `env()` — already set in `:root`:

```css
--safe-top: env(safe-area-inset-top, 0px);
--safe-bot: env(safe-area-inset-bottom, 0px);
```

Usage:
```tsx
// Header padding
style={{ paddingTop: 'var(--safe-top)' }}

// Bottom of page / bottom action bar
style={{ paddingBottom: 'var(--safe-bot)' }}
```

Never hardcode `padding-top: 44px` — use the variable.

---

## Skeleton Loading (not spinners)

Native apps show content shapes while loading — not a centered spinner:

```tsx
// Skeleton card
<div className="h-16 rounded-xl animate-pulse bg-gray-100" />

// Skeleton list (3 items)
{[1,2,3].map(i => (
  <div key={i} className="h-20 rounded-2xl animate-pulse bg-gray-100" />
))}

// Skeleton text line
<div className="h-4 w-48 rounded-lg animate-pulse bg-gray-200" />
```

Always match skeleton height/shape to the real content that will appear.

---

## Transition Classes by Scenario

```tsx
// Button/tile press
"transition-all duration-100"

// Numpad key press (snappier)
"transition-all duration-75"

// Border/color state change
"transition-colors"

// Width expand (e.g. StationProgress active step)
"transition-all"  // handles width + bg

// Modal overlay
"animate-fade-in"   // on the backdrop div
"animate-slide-up"  // on the modal content div
```

---

## Preventing iOS Scroll Hijack inside Modals

```tsx
// Modal container — prevent touch events from propagating to page scroll
<div
  className="fixed inset-0 z-50 overflow-y-auto"
  onTouchMove={e => e.stopPropagation()}
>
```

Or use:
```css
.modal-body {
  overscroll-behavior: contain;
}
```

---

## Color Feedback on Inputs

Use border + background color to give instant semantic feedback:

```tsx
// Input active/focused
borderColor: focused ? '#2563EB' : '#E5E7EB'
background:  focused ? '#EFF6FF' : '#F9FAFB'

// Value out of range (e.g. IOP > 21)
borderColor: isHigh ? '#FCA5A5' : '#E5E7EB'
background:  isHigh ? '#FEE2E2' : '#F9FAFB'
color:       isHigh ? '#DC2626' : '#111827'

// Selected option (positive)
background: '#16A34A', color: 'white'  // group 1
background: '#CA8A04', color: 'white'  // group 2  
background: '#DC2626', color: 'white'  // group 3
```
