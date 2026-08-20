# Progress Track Contrast Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the unfinished fish-progress track visibly gray while preserving the blue completed segment.

**Architecture:** Change only the scoped `.xb-fish-track` background. Reuse the existing DSH tertiary-label token and native `color-mix`; add no component state, helper, dependency, or configuration.

**Tech Stack:** CSS embedded in TypeScript, DSH design tokens, esbuild

## Global Constraints

- Unfinished track uses solid `var(--dsw-alias-label-tertiary, #888)`.
- Completed fill remains `--dsw-alias-state-business-primary`.
- Fish head aligns with the current progress point so its body does not cover the unfinished track; dimensions, ticker, panel behavior, and settings remain unchanged.
- CSS-only visual behavior is verified on the real DSH page; do not add a source-text assertion.
- Do not commit or push until the user explicitly resumes Git delivery.

---

### Task 1: Increase unfinished-track contrast

**Files:**
- Modify: `src/client/styles.ts`
- Regenerate: `lib/client.js`

**Interfaces:**
- Consumes: existing DSH `--dsw-alias-label-tertiary` design token.
- Produces: a theme-aware medium-gray unfinished track; no TypeScript interface changes.

- [ ] **Step 1: Record the failing visual evidence**

On `http://127.0.0.1:3080/`, read `.xb-fish-track` computed `backgroundColor`.

Expected before change: `rgba(0, 0, 0, 0.1)`, visually too close to the transparent/white chip background.

- [ ] **Step 2: Apply the minimal CSS change**

```css
.xb-fish-track {
  background: var(--dsw-alias-label-tertiary, #888);
}
.xb-fish {
  right: -4px;
}
```

Do not change `.xb-fish-fill`.

- [ ] **Step 3: Run automated checks and rebuild**

Run: `pnpm test`

Expected: all tests PASS.

Run: `pnpm typecheck`

Expected: exit code `0`.

Run: `pnpm build`

Expected: exit code `0` and regenerated `lib/client.js`.

- [ ] **Step 4: Verify the real page**

Reload DSH and verify:

1. `.xb-fish-track` computed color is no longer `rgba(0, 0, 0, 0.1)`.
2. The gray remainder is visibly distinguishable from the chip background.
3. `.xb-fish-fill` remains the business-blue color.
4. Fish direction, animation, ticker, collapse, and click behavior remain unchanged.

- [ ] **Step 5: Stop before Git delivery**

Report evidence. Do not stage, commit, or push.
