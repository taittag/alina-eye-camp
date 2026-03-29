# Native Inputs — Alina Eye Camp

Patterns for custom, native-feeling data entry controls. These replace browser default inputs
on tablet, where the system keyboard disrupts layout and doesn't match our design.

---

## Philosophy

> Never show the OS keyboard if a custom control serves the purpose better.

| Data type | Control |
|-----------|---------|
| Year of birth | Scroll-snap drum picker |
| Phone number (10 digits) | Custom numpad grid |
| IOP (numeric, 2dp) | Expand-in-place numpad |
| Visual acuity (VA) | Option grid with color coding |
| Short text (names, notes) | Standard `<input>` + `.field` |
| Long text | Standard `<textarea>` + `.field` |
| Gender / payment method | Large selection cards |

---

## Drum Year Picker

iOS-style scroll-snap picker for year of birth.

### Structure

```
┌─────────────────────┐
│   fade gradient top │
│  2005                │  ← unselected (grey)
│  2000                │
│ ┌───────────────┐    │
│ │     1980      │    │  ← selected (outlined, green tint)
│ └───────────────┘    │
│  1975                │
│   fade gradient bot │
└─────────────────────┘
```

### Full Implementation

```tsx
const ITEM_H = 60   // px per item — keep constant
const YEARS = Array.from({ length: new Date().getFullYear() - 1919 }, (_, i) =>
  new Date().getFullYear() - 4 - i
)  // descending: youngest first

function YearDrum({ value, onChange }: { value: number | null; onChange: (y: number) => void }) {
  const containerRef = useRef<HTMLDivElement>(null)

  const scrollToYear = useCallback((year: number, smooth = true) => {
    const idx = YEARS.indexOf(year)
    if (idx < 0 || !containerRef.current) return
    const offset = idx * ITEM_H - (240 / 2 - ITEM_H / 2)
    containerRef.current.scrollTo({ top: Math.max(0, offset), behavior: smooth ? 'smooth' : 'instant' })
  }, [])

  useEffect(() => { scrollToYear(value ?? 1980, false) }, [value, scrollToYear])

  const handleScroll = () => {
    if (!containerRef.current) return
    const idx = Math.round((containerRef.current.scrollTop + (240 / 2 - ITEM_H / 2)) / ITEM_H)
    const snapped = YEARS[Math.max(0, Math.min(YEARS.length - 1, idx))]
    if (snapped !== value) onChange(snapped)
  }

  return (
    <div className="relative select-none" style={{ width: '100%' }}>
      {/* Selection highlight box */}
      <div className="absolute left-0 right-0 pointer-events-none z-10 rounded-2xl"
        style={{
          top: '50%', transform: 'translateY(-50%)',
          height: ITEM_H,
          background: 'rgba(27, 168, 112, 0.12)',
          border: '2px solid #1BA870',
        }} />

      {/* Top fade */}
      <div className="absolute inset-x-0 top-0 h-16 pointer-events-none z-10"
        style={{ background: 'linear-gradient(to bottom, white, transparent)' }} />
      {/* Bottom fade */}
      <div className="absolute inset-x-0 bottom-0 h-16 pointer-events-none z-10"
        style={{ background: 'linear-gradient(to top, white, transparent)' }} />

      <div ref={containerRef} className="drum-wrap" onScroll={handleScroll}>
        <div style={{ height: 240 / 2 - ITEM_H / 2 }} />
        {YEARS.map(y => (
          <div key={y} className={`drum-item ${y === value ? 'selected' : ''}`}
            onClick={() => { onChange(y); scrollToYear(y) }}>
            {y}
          </div>
        ))}
        <div style={{ height: 240 / 2 - ITEM_H / 2 }} />
      </div>
    </div>
  )
}
```

### Required CSS (in `index.css`)

```css
.drum-wrap {
  overflow-y: scroll;
  scroll-snap-type: y mandatory;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  height: 240px;
}
.drum-wrap::-webkit-scrollbar { display: none; }

.drum-item {
  scroll-snap-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60px;
  font-size: 26px;
  font-weight: 700;
  color: #9CA3AF;
  transition: color 0.1s, font-size 0.1s;
  cursor: pointer;
  flex-shrink: 0;
}
.drum-item.selected {
  color: #1E2B4A;
  font-size: 34px;
}
```

---

## Phone Numpad

A 3×4 grid for 10-digit phone number entry. Shows each digit in its own box.

### Visual Layout

```
┌─────────────────────────────────────┐
│  [ _ ] [ _ ] [ _ ] [ _ ] [ _ ]     │
│  [ _ ] [ _ ] [ _ ] [ _ ] [ _ ]     │  ← 10 digit slots
└─────────────────────────────────────┘
┌───────┐ ┌───────┐ ┌───────┐
│   1   │ │   2   │ │   3   │
├───────┤ ├───────┤ ├───────┤
│   4   │ │   5   │ │   6   │
├───────┤ ├───────┤ ├───────┤
│   7   │ │   8   │ │   9   │
├───────┤ ├───────┤ ├───────┤
│       │ │   0   │ │  ⌫   │
└───────┘ └───────┘ └───────┘
```

### Implementation

```tsx
const KEYS: (string | null)[] = ['1','2','3','4','5','6','7','8','9', null, '0', '⌫']

function PhoneNumpad({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const append = (d: string) => { if (value.length < 10) onChange(value + d) }
  const del    = ()          => onChange(value.slice(0, -1))

  return (
    <div className="flex flex-col gap-3">
      {/* Digit display slots */}
      <div className="flex gap-2 justify-center">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 flex items-center justify-center rounded-xl border-2 font-bold"
            style={{
              height: 52,
              fontSize: 20,
              background: i < value.length ? '#F0FDF4' : '#F9FAFB',
              borderColor: i < value.length ? '#86EFAC' : '#E5E7EB',
              color: '#111827',
            }}
          >
            {value[i] ?? ''}
          </div>
        ))}
      </div>

      {/* Numpad grid */}
      <div className="grid grid-cols-3 gap-2">
        {KEYS.map((k, i) => (
          k === null ? (
            <div key={i} />  // empty cell
          ) : (
            <button
              key={i}
              type="button"
              onPointerDown={e => { e.preventDefault(); k === '⌫' ? del() : append(k) }}
              className="numkey"
              style={{
                background: k === '⌫' ? '#FEE2E2' : 'white',
                color:      k === '⌫' ? '#DC2626' : '#111827',
                borderColor: k === '⌫' ? '#FCA5A5' : '#E5E7EB',
              }}
            >
              {k}
            </button>
          )
        ))}
      </div>
    </div>
  )
}
```

---

## Visual Acuity (VA) Grid

Color-coded option grid for selecting VA standard values. Green = good, yellow = moderate, red = poor.

### Layout

```
┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐
│  6/6 │ │  6/9 │ │ 6/12 │ │ 6/18 │   ← green tones
├──────┤ ├──────┤ ├──────┤ ├──────┤
│ 6/24 │ │ 6/36 │ │ 6/60 │ │  CF  │   ← amber / red
└──────┘ └──────┘ └──────┘ └──────┘
┌──────┐ ┌──────┐ ┌──────┐
│  HM  │ │  PL  │ │ NPL  │   ← deep red (severe)
└──────┘ └──────┘ └──────┘
```

### Color Assignment by Score

```
score ≥ 0.5 (6/6 → 6/12):  Green  bg:#DCFCE7  text:#166534  sel:#16A34A
score ≥ 0.3 (6/18 → 6/24): Amber  bg:#FEF9C3  text:#854D0E  sel:#CA8A04
score < 0.3 (6/36 → NPL):  Red    bg:#FEE2E2  text:#991B1B  sel:#DC2626
```

### Implementation

```tsx
const VA_OPTIONS = ['6/6', '6/9', '6/12', '6/18', '6/24', '6/36', '6/60', 'CF', 'HM', 'PL', 'NPL']

const VA_MAP: Record<string, number> = {
  '6/6': 1.0, '6/9': 0.67, '6/12': 0.5, '6/18': 0.33,
  '6/24': 0.25, '6/36': 0.17, '6/60': 0.1,
  'CF': 0.05, 'HM': 0.02, 'PL': 0.01, 'NPL': 0.0,
}

function VAGrid({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <div className="text-sm font-bold text-gray-600 mb-2">{label}</div>
      <div className="grid grid-cols-4 gap-2">
        {VA_OPTIONS.map(v => {
          const selected = value === v
          const score = VA_MAP[v]
          const accent =
            score >= 0.5
              ? { bg: '#DCFCE7', text: '#166534', border: '#86EFAC', sel: '#16A34A' }
              : score >= 0.3
              ? { bg: '#FEF9C3', text: '#854D0E', border: '#FDE047', sel: '#CA8A04' }
              : { bg: '#FEE2E2', text: '#991B1B', border: '#FCA5A5', sel: '#DC2626' }

          return (
            <button key={v} type="button"
              onClick={() => onChange(selected ? '' : v)}
              className="rounded-2xl font-bold text-sm transition-all active:scale-95"
              style={{
                height: 52,
                background: selected ? accent.sel : accent.bg,
                color:      selected ? 'white' : accent.text,
                border:     `2px solid ${selected ? accent.sel : accent.border}`,
                boxShadow:  selected ? '0 3px 10px rgba(0,0,0,0.20)' : 'none',
              }}>
              {v}
            </button>
          )
        })}
      </div>
      {value && (
        <div className="mt-1.5 text-xs text-gray-500 text-center">
          Đã chọn: <span className="font-bold text-gray-800">{value}</span>
        </div>
      )}
    </div>
  )
}
```

**Usage:**
```tsx
<VAGrid label="Mắt phải (OD)" value={form.va_right} onChange={v => setForm(f => ({ ...f, va_right: v }))} />
<VAGrid label="Mắt trái (OS)" value={form.va_left}  onChange={v => setForm(f => ({ ...f, va_left: v }))} />
```

---

## IOP Inline Numpad

Numeric entry with decimal point. Button reveals numpad below — no OS keyboard needed.

```tsx
const IOP_KEYS = ['1','2','3','4','5','6','7','8','9','.','0','⌫']

function IOPInput({ label, value, onChange }: {
  label: string; value: string; onChange: (v: string) => void
}) {
  const [focused, setFocused] = useState(false)
  const isHigh = !isNaN(parseFloat(value)) && parseFloat(value) > 21

  const append = (k: string) => {
    if (k === '⌫') { onChange(value.slice(0, -1)); return }
    if (k === '.') { if (value.includes('.')) return; onChange((value || '0') + '.'); return }
    if (value.length >= 5) return
    onChange(value + k)
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="text-sm font-bold text-gray-600">{label}</div>

      {/* Display button — tap to toggle numpad */}
      <button type="button" onClick={() => setFocused(v => !v)}
        className="rounded-2xl border-2 font-bold text-center transition-all"
        style={{
          height: 56, fontSize: 22,
          borderColor: focused ? '#2563EB' : isHigh ? '#FCA5A5' : '#E5E7EB',
          background:  focused ? '#EFF6FF' : isHigh ? '#FEE2E2' : '#F9FAFB',
          color:       isHigh ? '#DC2626' : '#111827',
        }}>
        {value
          ? <>{value} <span style={{ fontSize: 13, color: '#9CA3AF' }}>mmHg</span></>
          : <span style={{ color: '#9CA3AF', fontSize: 16 }}>bấm để nhập</span>
        }
      </button>

      {/* Numpad (only shown when focused) */}
      {focused && (
        <div className="grid grid-cols-3 gap-1.5">
          {IOP_KEYS.map((k, i) => (
            <button key={i} type="button"
              onPointerDown={e => { e.preventDefault(); append(k) }}
              className="rounded-xl font-bold transition-all active:scale-95"
              style={{
                height: 48, fontSize: k === '⌫' ? 20 : 22,
                background:  k === '⌫' ? '#FEE2E2' : 'white',
                color:       k === '⌫' ? '#DC2626' : '#111827',
                border:      `2px solid ${k === '⌫' ? '#FCA5A5' : '#E5E7EB'}`,
                boxShadow:   '0 1px 3px rgba(0,0,0,0.08)',
              }}>
              {k}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
```

---

## Refraction Input (SPH / CYL / AXIS)

For decimal optical values with +/− sign and specific ranges:

```
SPH:  -30.00 to +30.00, step 0.25
CYL:  -10.00 to 0.00, step 0.25
AXIS: 0–180°, integer
PD:   40–80 mm, step 0.5
```

Recommended approach: use stepped keyboard with ± toggle button, or direct text input with validation:

```tsx
<input
  className="field text-center"
  type="text"
  inputMode="decimal"       // shows numeric keyboard on mobile
  pattern="[+-]?[0-9.]*"
  placeholder="+0.00"
  value={value}
  onChange={e => onChange(e.target.value)}
/>
```

Note: `inputMode="decimal"` triggers the numeric keyboard without the restrictions of `type="number"`, and allows the `+/-` sign in the display.

---

## Gender Selector

Three large tap targets — no radio buttons:

```tsx
const GENDERS = [
  { value: 'M', label: 'Nam', icon: '♂' },
  { value: 'F', label: 'Nữ', icon: '♀' },
]

<div className="grid grid-cols-2 gap-3">
  {GENDERS.map(g => (
    <button
      key={g.value}
      type="button"
      onClick={() => onChange(g.value as Gender)}
      className="rounded-2xl border-2 font-bold transition-all flex flex-col items-center justify-center gap-2"
      style={{
        height: 100,
        background:  value === g.value ? '#EFF6FF' : 'white',
        borderColor: value === g.value ? '#2563EB' : '#E5E7EB',
        color:       value === g.value ? '#1D4ED8' : '#374151',
        fontSize: 36,
        boxShadow:   value === g.value ? '0 2px 8px rgba(0,0,0,0.12)' : 'none',
      }}
    >
      <span>{g.icon}</span>
      <span style={{ fontSize: 16 }}>{g.label}</span>
    </button>
  ))}
</div>
```

---

## Step Progress Indicator (Multi-Step Form)

For registration flow steps (name → birth → gender → phone → done):

```tsx
const STEPS = ['name', 'birth', 'gender', 'phone']
const STEP_LABELS = ['Họ tên', 'Năm sinh', 'Giới tính', 'SĐT']

<div className="flex items-center gap-1.5 justify-center mb-6">
  {STEPS.map((s, i) => {
    const done   = stepIndex > i
    const active = stepIndex === i
    return (
      <div key={s} className="flex items-center gap-1.5">
        <div
          className="flex items-center justify-center rounded-full font-bold text-xs transition-all"
          style={{
            width: active ? 80 : 28, height: 28,
            background: done ? '#1BA870' : active ? '#1BA870' : '#E5E7EB',
            color:      done || active ? 'white' : '#9CA3AF',
            fontSize:   active ? 11 : 12,
            padding:    active ? '0 8px' : '0',
            overflow:   'hidden', whiteSpace: 'nowrap',
          }}
        >
          {done ? '✓' : active ? STEP_LABELS[i] : i + 1}
        </div>
        {i < STEPS.length - 1 && (
          <div style={{ width: 12, height: 3, borderRadius: 2,
            background: done ? '#1BA870' : '#E5E7EB' }} />
        )}
      </div>
    )
  })}
</div>
```
