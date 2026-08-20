# Compact Fish Progress Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the compact sidebar's lone glyph with a right-facing fish that marks effective-work progress along a horizontal track.

**Architecture:** Reuse `XiabanViewModel.progress`, whose core time calculation already pauses during lunch. Add one pure percent normalizer beside existing layout compatibility helpers, render a compact track directly in `XiabanChip`, and keep sizing isolated to `xb-` CSS classes.

**Tech Stack:** TypeScript, React 18 JSX, native CSS, Node test runner, esbuild

## Global Constraints

- Lunch pauses progress by reusing `vm.progress`; do not add a second time calculation.
- The fish head always faces right toward the end of the track.
- Before work is `0%`; after work is `100%`; day off remains `😎` without a track.
- Wide shared mode uses an approximately `72px` track button; narrow mode stays within the existing `36px` rail; narrow shared mode remains hidden.
- Keep existing click-to-open behavior and accessible label/progress semantics.
- Add no dependency.
- Do not commit or push until the user explicitly resumes delivery after restart.

---

### Task 1: Normalize compact fish position

**Files:**
- Modify: `src/client/layout-compat.ts`
- Test: `test/layout-compat.test.ts`

**Interfaces:**
- Consumes: raw `progress: number` from `XiabanViewModel` in the `0..1` range.
- Produces: `fishProgressPercent(progress: number): number`, a finite integer in `0..100`.

- [ ] **Step 1: Write the failing test**

Add table-driven assertions:

```ts
test('鱼进度位置转换为 0..100 的整数百分比', () => {
  assert.equal(layoutCompat.fishProgressPercent(-0.1), 0)
  assert.equal(layoutCompat.fishProgressPercent(0), 0)
  assert.equal(layoutCompat.fishProgressPercent(0.426), 43)
  assert.equal(layoutCompat.fishProgressPercent(1), 100)
  assert.equal(layoutCompat.fishProgressPercent(1.2), 100)
  assert.equal(layoutCompat.fishProgressPercent(Number.NaN), 0)
})
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run: `pnpm exec node --experimental-strip-types --experimental-test-isolation=none --test test/layout-compat.test.ts`

Expected: FAIL because `fishProgressPercent` is not exported.

- [ ] **Step 3: Add the minimal normalizer**

```ts
export function fishProgressPercent(progress: number): number {
  if (!Number.isFinite(progress)) return 0
  return Math.round(Math.max(0, Math.min(1, progress)) * 100)
}
```

- [ ] **Step 4: Re-run the focused test**

Run: `pnpm exec node --experimental-strip-types --experimental-test-isolation=none --test test/layout-compat.test.ts`

Expected: all `layout-compat` tests PASS.

### Task 2: Render and style the fish track

**Files:**
- Modify: `src/client/XiabanChip.tsx`
- Modify: `src/client/styles.ts`

**Interfaces:**
- Consumes: `fishProgressPercent(vm.progress)` and existing `wide`, `mode`, `chipLabel`, and `open` values.
- Produces: `xb-fish-chip`, `xb-fish-track`, `xb-fish-fill`, and `xb-fish` DOM classes with progressbar ARIA attributes.

- [ ] **Step 1: Render day-off fallback and workday track**

In compact mode, preserve the current glyph-only button only for `vm.state === 'day-off'`. For other states, render a button whose track contains a filled segment and fish:

```tsx
const percent = fishProgressPercent(vm.progress)

<button
  className={`xb-fish-chip ${wide === true ? 'xb-fish-chip-wide' : 'xb-fish-chip-narrow'}`}
  data-xiaban-trigger
  aria-label={label}
  onClick={open}
  title={label}
>
  <span
    className='xb-fish-track'
    role='progressbar'
    aria-label='今日生存进度'
    aria-valuemin={0}
    aria-valuemax={100}
    aria-valuenow={percent}
  >
    <span className='xb-fish-fill' style={{ width: percent + '%' }}>
      <span className='xb-fish' aria-hidden='true'>🐟</span>
    </span>
  </span>
</button>
```

- [ ] **Step 2: Add scoped track styles**

Use a `72px` wide shared button and existing `36px` narrow rail. Give the track horizontal inset equal to half the fish width so `0%` and `100%` keep the fish inside the button. Position the fish at the fill endpoint, apply `transform: translateY(-50%) scaleX(-1)` so its head faces right, and transition only the fill width. Add `:hover` and `:focus-visible` states using existing DSH tokens.

- [ ] **Step 3: Run TypeScript and focused tests**

Run: `pnpm typecheck`

Expected: exit code `0`.

Run: `pnpm exec node --experimental-strip-types --experimental-test-isolation=none --test test/layout-compat.test.ts test/time.test.ts`

Expected: all focused tests PASS, including existing lunch-pause calculations.

### Task 3: Build and verify in DSH

**Files:**
- Regenerate: `lib/client.js`
- Regenerate: `lib/client.js.map`

**Interfaces:**
- Consumes: source code from Tasks 1 and 2.
- Produces: distributable browser bundle and verification evidence.

- [ ] **Step 1: Run full automated checks**

Run: `pnpm test`

Expected: all tests PASS.

Run: `pnpm typecheck`

Expected: exit code `0`.

Run: `pnpm build`

Expected: exit code `0` and refreshed `lib/client.js` plus source map.

Run: `pnpm pack --dry-run --json`

Expected: exit code `0`; package contains only declared files.

- [ ] **Step 2: Verify live behavior after DSH restart**

At `http://127.0.0.1:3080/`, verify:

1. Wide shared sidebar shows a roughly `72px` progress track.
2. Collapsed sidebar shows the shortened track without overflow.
3. The fish head faces right and its center stays inside both endpoints.
4. Lunch uses the same paused percentage as the details panel.
5. Day off displays `😎`.
6. Clicking the track opens the panel; outside click and `Escape` close it.
7. No footer actions overlap.

- [ ] **Step 3: Stop before Git delivery**

Report verification results. Do not stage, commit, or push until the user explicitly resumes delivery.
