# DSH Layout Compatibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent the countdown entry and detail panel from crowding or covering other DSH plugins.

**Architecture:** Keep DSH slot registration additive. Derive a sidebar render mode from the public footer-action ledger, and bind panel dismissal listeners only while the detail panel is open.

**Tech Stack:** TypeScript 7, React 18, Node test runner, DSH Client UI Slots.

## Global Constraints

- Keep the `xiaban` settings namespace and existing settings-card behavior unchanged.
- Add no dependency and do not inspect or mutate host DOM.
- Preserve the full chip when this is the only footer action.
- Do not make reminder or celebration surfaces dismiss on outside clicks.

---

### Task 1: Adaptive sidebar entry

**Files:**
- Create: `src/client/layout-compat.ts`
- Create: `test/layout-compat.test.ts`
- Modify: `src/client/XiabanChip.tsx`
- Modify: `src/client/index.ts`
- Modify: `src/client/styles.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: `resolveSidebarChipMode(wide: boolean, footerEntryCount: number): 'full' | 'compact' | 'hidden'`
- Consumes: `ctx.slots.entries('sidebar.footer.action').length`

- [ ] **Step 1: Write the failing sidebar-mode tests**

```ts
assert.equal(resolveSidebarChipMode(true, 1), 'full')
assert.equal(resolveSidebarChipMode(true, 2), 'compact')
assert.equal(resolveSidebarChipMode(false, 1), 'compact')
assert.equal(resolveSidebarChipMode(false, 2), 'hidden')
```

- [ ] **Step 2: Run the focused test and confirm it fails because the helper is missing**

Run: `node --experimental-strip-types --experimental-test-isolation=none --test test/layout-compat.test.ts`

- [ ] **Step 3: Implement the helper and wire `footerEntryCount` into `XiabanChip`**

```ts
export function resolveSidebarChipMode(wide: boolean, footerEntryCount: number): SidebarChipMode {
  const shared = footerEntryCount > 1
  if (!wide) return shared ? 'hidden' : 'compact'
  return shared ? 'compact' : 'full'
}
```

- [ ] **Step 4: Give compact entries a fixed 36px flex basis and run the focused test**

Run: `node --experimental-strip-types --experimental-test-isolation=none --test test/layout-compat.test.ts`

### Task 2: Cooperative panel dismissal

**Files:**
- Modify: `src/client/layout-compat.ts`
- Modify: `test/layout-compat.test.ts`
- Modify: `src/client/XiabanChip.tsx`
- Modify: `src/client/XiabanOverlay.tsx`
- Modify: `src/client/styles.ts`

**Interfaces:**
- Produces: `bindPanelDismissal(target, onDismiss): () => void`
- Uses: `[data-xiaban-trigger]` and `[data-xiaban-panel-boundary]`

- [ ] **Step 1: Add failing tests for outside pointer, Escape, owned targets, and cleanup**

```ts
target.emit('pointerdown', { target: outside })
target.emit('keydown', { key: 'Escape' })
assert.equal(dismissCount, 2)
cleanup()
target.emit('keydown', { key: 'Escape' })
assert.equal(dismissCount, 2)
```

- [ ] **Step 2: Run the focused test and confirm missing behavior fails**

Run: `node --experimental-strip-types --experimental-test-isolation=none --test test/layout-compat.test.ts`

- [ ] **Step 3: Implement the listener binder and connect it through `useEffect` only while `panelOpen` is true**

```ts
useEffect(() => {
  if (!snap.panelOpen || typeof document === 'undefined') return
  return bindPanelDismissal(document, () => controller.togglePanel(false))
}, [controller, snap.panelOpen])
```

- [ ] **Step 4: Mark owned targets, remove root `z-index: 1200`, and run focused tests**

Run: `node --experimental-strip-types --experimental-test-isolation=none --test test/layout-compat.test.ts`

### Task 3: Full verification and delivery

**Files:**
- Verify all modified files and generated `lib/` output.

- [ ] **Step 1: Run full automated checks**

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm pack --dry-run --json
```

- [ ] **Step 2: Reload the real DSH page and verify outside click, Escape, and neutral overlay z-index**

- [ ] **Step 3: Stage explicit project paths, review the staged diff, and scan for secrets**

```sh
git add .gitignore LICENSE README.md cordis.patch.yml docs lib package.json pnpm-lock.yaml scripts src test tsconfig.json
git diff --staged
```

- [ ] **Step 4: Commit and push the verified `main` branch**

```sh
git commit -m "feat: add DSH off-work countdown plugin"
git push -u origin main
```
