# Component Catalog — Alina Eye Camp

Copy-paste JSX patterns for every reusable component. All patterns use the project design
tokens and are touch-optimised for tablet use.

---

## AppShell Header

Fixed 56px dark-navy header. Already in `AppShell.tsx` — do NOT re-implement.

```tsx
<header
  className="flex items-center justify-between px-4 gap-3"
  style={{ background: 'var(--navy)', height: 56, paddingTop: 'var(--safe-top)', flexShrink: 0 }}
>
  {/* Back button (shown on non-home routes) */}
  <button onClick={() => navigate(-1)}
    className="w-10 h-10 rounded-xl flex items-center justify-center text-white/70 hover:bg-white/10 transition-colors">
    <BackIcon />
  </button>

  {/* Right: sync badge + status dot + extras */}
</header>
```

---

## Station Tile (Home Screen Grid)

4-column grid of solid-color square tiles:

```tsx
// Container
<div className="grid grid-cols-4 gap-3">

// Tile — uses .tile CSS class
<button
  className="tile"
  style={{ background: tile.color, animationDelay: `${i * 0.05}s` }}
  onClick={() => handleTile(tile)}
>
  {/* Icon circle — white background with semi-transparency */}
  <div
    className="flex items-center justify-center rounded-full"
    style={{ width: 60, height: 60, background: 'rgba(255,255,255,0.20)', fontSize: 31 }}
  >
    {emoji}
  </div>
  <span className="text-white font-bold leading-tight" style={{ fontSize: 16 }}>
    {label}
  </span>
</button>
```

`.tile` class (already in index.css):
- `aspect-ratio: 1/1`, `min-height: 130px`
- `box-shadow: 0 4px 12px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.15)`
- `active:brightness-90 active:scale-[0.97]`

---

## Patient Card

Reusable card for patient list rows. Import from `components/shared/PatientCard.tsx`:

```tsx
<PatientCard
  patient={patient}     // any object with patientCode/patient_code, fullName/full_name
  onClick={() => navigate(`/station/vision/${patient.id}`)}
  compact={false}       // true = smaller avatar, no phone number
/>
```

**Do NOT re-create this component.** Always use `<PatientCard>`.

Manual implementation template (only if PatientCard doesn't fit):
```tsx
<div
  onClick={onClick}
  className="bg-white rounded-2xl flex items-center gap-3 transition-all duration-100"
  style={{ padding: '16px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', border: '2px solid transparent' }}
  onPointerDown={e => (e.currentTarget.style.transform = 'scale(0.99)')}
  onPointerUp={e   => (e.currentTarget.style.transform = 'scale(1)')}
  onMouseEnter={e  => onClick && (e.currentTarget.style.borderColor = 'var(--c-reg)')}
  onMouseLeave={e  => (e.currentTarget.style.borderColor = 'transparent')}
>
  {/* Avatar */}
  <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white flex-shrink-0"
    style={{ background: 'var(--c-reg)', fontSize: 18 }}>
    {name.charAt(0).toUpperCase()}
  </div>

  {/* Info */}
  <div className="flex-1 min-w-0">
    <span className="font-mono text-xs text-gray-400">{code}</span>
    <div className="font-bold text-gray-900 truncate" style={{ fontSize: 17 }}>{name}</div>
    <div className="text-sm text-gray-500">{phone}</div>
  </div>

  {/* Chevron */}
  <ChevronRightIcon />
</div>
```

---

## Station Progress Bar

Already in `components/shared/StationProgress.tsx`. Shows current step as expanded pill:

```tsx
<StationProgress currentStation={patient.current_station} />
```

Visual: dots `→ dots → [active station expanded] → dots → dots`

---

## Full-Width Action Button (`btn-solid`)

Primary CTA at bottom of a form/page:

```tsx
<button
  type="submit"
  disabled={submitting || !isValid}
  className="btn-solid"
  style={{ background: 'var(--c-reg)' }}  // use station color
>
  {submitting ? (
    <span className="opacity-70">Đang lưu…</span>
  ) : (
    'Xác nhận & tiếp tục'
  )}
</button>
```

`.btn-solid` (index.css): `height: 64px`, `border-radius: 16px`, `font-bold text-lg`, `active:scale-[0.98] active:brightness-90`, `disabled:opacity-50`

---

## Ghost Button (`btn-outline`)

Secondary action:

```tsx
<button
  className="btn-outline"
  style={{ borderColor: 'var(--c-reg)', color: 'var(--c-reg)' }}
>
  Bỏ qua
</button>
```

---

## Text Input Field (`field`)

```tsx
<label>
  <span className="field-label">Họ tên bệnh nhân</span>
  <input
    className="field"
    placeholder="Nhập họ và tên…"
    value={value}
    onChange={e => setValue(e.target.value)}
    autoComplete="off"
    autoCorrect="off"
    spellCheck={false}
  />
</label>
```

`.field` (index.css): `height: 60px`, `font-size: 18px`, `padding: 14px 18px`, `border-radius: 16px`, `border: 2px solid #D1D5DB`, `focus:border-blue-500`

---

## Section Header

Used to group form fields or info blocks:

```tsx
<div className="flex items-center gap-2 mb-3">
  <div className="w-1 h-5 rounded-full" style={{ background: 'var(--c-vis)' }} />
  <span className="font-bold text-gray-800 text-base">Kết quả khám</span>
</div>
```

---

## Group Classification Badge

```tsx
const GROUP = {
  1: { bg: '#DCFCE7', color: '#166534', label: 'Nhóm 1' },
  2: { bg: '#FEF9C3', color: '#854D0E', label: 'Nhóm 2' },
  3: { bg: '#FEE2E2', color: '#991B1B', label: 'Nhóm 3' },
}

<span
  className="text-xs font-bold px-2 py-0.5 rounded-lg"
  style={{ background: GROUP[g].bg, color: GROUP[g].color }}
>
  {GROUP[g].label}
</span>
```

---

## Modal / Bottom Sheet

Standard modal overlay pattern used across the app:

```tsx
{isOpen && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
    style={{ background: 'rgba(0,0,0,0.50)' }}
    onClick={e => e.target === e.currentTarget && onClose()}   // tap backdrop to close
  >
    <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden animate-slide-up shadow-2xl">

      {/* Modal header */}
      <div
        className="flex items-center justify-between px-5 py-4 border-b border-gray-200"
        style={{ background: 'var(--navy)' }}
      >
        <span className="text-white font-bold text-lg">Tiêu đề modal</span>
        <button onClick={onClose}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-white/70 hover:bg-white/10 text-2xl">
          ×
        </button>
      </div>

      {/* Modal body */}
      <div className="p-4 max-h-[60vh] overflow-y-auto">
        {/* content */}
      </div>

      {/* Modal footer (optional) */}
      <div className="px-4 pb-4">
        <button className="btn-solid" style={{ background: 'var(--c-reg)' }}>Xác nhận</button>
      </div>

    </div>
  </div>
)}
```

---

## Queue List Page Pattern

Standard layout for station queue pages (VisionQueuePage, ConsultationQueuePage, etc.):

```tsx
<div className="flex flex-col" style={{ background: 'var(--bg)', minHeight: '100%' }}>

  {/* Sticky section header */}
  <div className="bg-white border-b border-gray-200 px-5 py-3">
    <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-0.5">
      Hàng chờ · {station.label}
    </div>
    <div className="flex items-center justify-between">
      <span className="font-bold text-gray-900">{count} bệnh nhân đang chờ</span>
      <button onClick={refetch} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
        <RefreshIcon />
      </button>
    </div>
  </div>

  {/* Patient list */}
  <div className="p-4 flex flex-col gap-2 max-w-3xl mx-auto w-full">
    {patients.map(p => (
      <PatientCard
        key={p.id}
        patient={p}
        onClick={() => navigate(`/station/${stationId}/${p.id}`)}
      />
    ))}
  </div>

</div>
```

---

## Station Exam Page Pattern

Full-screen exam form for data entry with bottom CTA:

```tsx
<div className="flex flex-col" style={{ background: 'var(--bg)', minHeight: '100%' }}>

  {/* Patient info strip */}
  <div className="bg-white border-b border-gray-200 px-5 py-3 flex items-center gap-3">
    <div className="flex-1">
      <PatientCard patient={patient} compact />
    </div>
    <StationProgress currentStation={patient.current_station} />
  </div>

  {/* Scrollable form content */}
  <div className="flex-1 overflow-y-auto p-4 pb-32 max-w-2xl mx-auto w-full">
    <form id="exam-form" onSubmit={handleSubmit}>
      {/* form fields */}
    </form>
  </div>

  {/* Fixed bottom CTA bar */}
  <div
    className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-3"
    style={{ paddingBottom: 'calc(12px + var(--safe-bot))' }}
  >
    <button
      form="exam-form"
      type="submit"
      disabled={submitting}
      className="btn-solid"
      style={{ background: 'var(--c-vis)' }}  // use THIS station's color
    >
      Lưu kết quả
    </button>
  </div>

</div>
```

---

## Inline Error / Success Banner

```tsx
{/* Error */}
{error && (
  <div className="px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 font-semibold text-sm">
    {error}
  </div>
)}

{/* Success */}
{submitted && (
  <div className="px-4 py-3 rounded-2xl bg-green-50 border border-green-200 text-green-700 font-semibold text-sm flex items-center gap-2">
    <span>✓</span> Đã lưu thành công
  </div>
)}
```

---

## Network/Offline Status Chip

```tsx
<div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg"
  style={{ background: 'rgba(255,255,255,0.10)' }}>
  <span className={`w-2.5 h-2.5 rounded-full ${online ? 'bg-green-400' : 'bg-red-400 animate-pulse'}`} />
  <span className="text-white/80 text-xs font-semibold hidden sm:block">
    {online ? 'Server OK' : 'Offline'}
  </span>
</div>
```

---

## Selection Card (Group Picker, Payment Method, etc.)

Multi-choice selector that feels like a native segment or radio card:

```tsx
<div className="flex flex-col gap-2">
  {options.map(opt => {
    const selected = value === opt.value
    return (
      <button
        key={opt.value}
        type="button"
        onClick={() => onChange(opt.value)}
        className={`rounded-2xl border-2 p-4 text-left transition-all w-full font-bold ${opt.colorClass}`}
        style={{
          borderColor:  selected ? opt.accentColor : '#E5E7EB',
          background:   selected ? opt.bgSelected  : opt.bgBase,
          boxShadow:    selected ? '0 2px 8px rgba(0,0,0,0.12)' : 'none',
          transform:    selected ? 'scale(1.01)' : 'scale(1)',
        }}
      >
        <div className="flex items-center justify-between">
          <span>{opt.label}</span>
          {selected && <CheckIcon />}
        </div>
        <div className="text-sm font-normal mt-0.5 opacity-80">{opt.desc}</div>
      </button>
    )
  })}
</div>
```
