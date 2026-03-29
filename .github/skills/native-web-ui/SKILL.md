---
name: native-web-ui
description: 'Design native-feeling web UI for Alina Eye Camp tablet app. Use when: building new pages, designing input components, creating station screens, styling forms, adding touch interactions, implementing pickers or numpads, designing modals or cards. Returns exact colors, component patterns, and CSS tricks for an iOS/Android-like feel on the web.'
argument-hint: 'Describe the component or screen you want to design'
---

# Native Web UI — Alina Eye Camp

This skill encodes the full design system & component library for building native-feeling tablet UI screens. The app runs on Android tablet browsers over local WiFi — every design decision prioritises **touch responsiveness**, **legibility at arm's length**, and **offline resilience**.

> **Responsive priority: Tablet → Desktop → Mobile** (NOT mobile-first)
> Primary target: Android tablet ~1280×800 landscape / ~800×1280 portrait.
> Always design for tablet first, then verify desktop, then shrink for mobile.

## When to Use
- Adding a new station page or queue screen
- Designing a form with numeric/text inputs
- Building modals, sheets, or overlays
- Implementing pickers, selectors, or grids
- Adding animations or transition effects
- Fixing touch feedback or tap-delay issues

## Quick Reference
1. Load [Design Tokens](./references/design-tokens.md) → exact colors, spacing, typography, radius
2. Load [Touch Patterns](./references/touch-patterns.md) → interaction mechanics, 48px targets, press states
3. Load [Component Catalog](./references/component-catalog.md) → ready-to-copy JSX patterns
4. Load [Native Inputs](./references/native-inputs.md) → drum picker, numpad, VA grid, toggle keyboard

---

## Design Philosophy

### Feel Native, Run on Web
The goal is a UI that *feels* like a native iOS/iPadOS app while being a React PWA. Four pillars:

1. **Immediate feedback** — every tap has a visible response within 16ms (scale + brightness)
2. **Big touch targets** — minimum 48×48px, ideally 56–72px for primary actions
3. **Purposeful motion** — short (75–200ms), ease-out, scale-based — not spinning loaders
4. **Spatial consistency** — fixed grid, predictable placement, dark navy header + light bg

### Design Language (DigitEYES-inspired)
- **Header**: Dark navy `#1E2B4A` — weight and authority
- **Background**: Light gray `#F0F2F5` — surfaces float above it
- **Cards/Surfaces**: Pure white `#FFFFFF` with `box-shadow: 0 1px 4px rgba(0,0,0,0.08)`
- **Station colors**: Visually distinct solid hues (see tokens) — one per station, used consistently
- **Typography**: Noto Sans — humanist sans-serif, excellent Vietnamese character support

---

## Implementation Checklist

When implementing any new UI component:

```
[ ] Touch target ≥ 48px on every interactive element
[ ] active: scale feedback on all buttons (active:scale-[0.97] or active:scale-95)
[ ] -webkit-tap-highlight-color: transparent (set globally in index.css)
[ ] No 300ms tap delay (touch-action: manipulation on html/body)
[ ] Colors use CSS variables (--c-reg, --navy, etc.) not raw hex
[ ] Animations use project keyframes (animate-fade-in, animate-slide-up)
[ ] Loading states use skeleton pulses not spinners
[ ] Error states are inline, not alert() dialogs
[ ] Font sizes: labels 14–16px, body 16–18px, large inputs 20–24px
[ ] Modals use fixed inset-0, backdrop rgba(0,0,0,0.50), animate-fade-in
```

---

## Station Color Rules

Always use the station's assigned color for primary CTAs and accents on that station's pages:

| Station | CSS Var | Hex |
|---------|---------|-----|
| Registration | `var(--c-reg)` | `#1BA870` |
| Vision / Pre-screen | `var(--c-vis)` | `#6B7D93` |
| Refraction | `var(--c-refr)` | `#D4920A` |
| Consultation | `var(--c-cons)` | `#9055A2` |
| Payment | `var(--c-pay)` | `#E06020` |

---

## File References

| Reference | Contents |
|-----------|----------|
| [design-tokens.md](./references/design-tokens.md) | Full color palette, spacing scale, typography, border-radius, shadows |
| [touch-patterns.md](./references/touch-patterns.md) | Touch mechanics, active states, gesture handling, safe areas |
| [component-catalog.md](./references/component-catalog.md) | JSX snippets for every reusable component |
| [native-inputs.md](./references/native-inputs.md) | Drum picker, phone numpad, VA grid, IOP keyboard |
