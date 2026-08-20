/**
 * 保存管线的纯函数测试：
 * - diffSaveOps：草稿与已解析值的差异 → 原子 mutate ops；
 * - interpretMutateResponse：把 typert 响应信封翻译成明确结果，
 *   拒绝/异常必须带原因，成功不得误判。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  completeEditorSave,
  diffSaveOps,
  interpretMutateResponse,
  reconcileEditorState,
} from '../src/client/save.ts'
import { wireDefaults } from '../src/config/wire.ts'

test('diffSaveOps：无差异 → 空 ops', () => {
  const value = wireDefaults()
  assert.deepEqual(diffSaveOps({ ...value }, value), [])
})

test('diffSaveOps：单字段差异 → 一条 set op', () => {
  const value = wireDefaults()
  const draft = { ...value, showSeconds: false }
  assert.deepEqual(diffSaveOps(draft, value), [
    { op: 'set', path: ['showSeconds'], value: false },
  ])
})

test('diffSaveOps：时间+工作日+文案风格同时修改 → 三条 ops 且值正确', () => {
  const value = wireDefaults()
  const draft = {
    ...value,
    workStart: '09:30',
    workdays: [1, 2, 3, 4],
    messageStyle: 'crazy' as const,
  }
  const ops = diffSaveOps(draft, value)
  assert.deepEqual(ops, [
    { op: 'set', path: ['workStart'], value: '09:30' },
    { op: 'set', path: ['workdays'], value: [1, 2, 3, 4] },
    { op: 'set', path: ['messageStyle'], value: 'crazy' },
  ])
})

test('外部更新：无本地草稿时同步值与 revision', () => {
  const oldValue = wireDefaults()
  const nextValue = { ...oldValue, workEnd: '18:30' }
  const next = reconcileEditorState({ draft: oldValue, base: oldValue, revision: 1 }, nextValue, 2)
  assert.deepEqual(next, { draft: nextValue, base: nextValue, revision: 2 })
})

test('外部更新：有本地草稿时保留原基线 revision，防止新 revision 携带旧 ops', () => {
  const base = wireDefaults()
  const current = { draft: { ...base, workStart: '09:30' }, base, revision: 1 }
  const external = { ...base, workEnd: '18:30' }
  assert.equal(reconcileEditorState(current, external, 2), current)
})

test('保存期间继续编辑：成功基线固定为已提交草稿，新编辑仍保持未保存', () => {
  const base = wireDefaults()
  const submitted = { ...base, workStart: '09:30' }
  const editing = { ...submitted, workEnd: '18:30' }
  const completed = completeEditorSave(
    { draft: editing, base, revision: 1 },
    submitted,
  )
  assert.deepEqual(completed, { draft: editing, base: submitted, revision: 1 })
  assert.deepEqual(diffSaveOps(completed.draft, completed.base), [
    { op: 'set', path: ['workEnd'], value: '18:30' },
  ])
})

test('保存后的宿主快照：基线相同则只推进 revision，不覆盖后续草稿', () => {
  const base = wireDefaults()
  const saved = { ...base, workStart: '09:30' }
  const editing = { ...saved, workEnd: '18:30' }
  const current = { draft: editing, base: saved, revision: 1 }
  assert.deepEqual(reconcileEditorState(current, saved, 2), {
    draft: editing,
    base: saved,
    revision: 2,
  })
})

test('interpretMutateResponse：ok 信封 → ok', () => {
  const outcome = interpretMutateResponse({
    type: 'server-response',
    result: { ok: true, value: { ns: 'xiaban' } },
  })
  assert.deepEqual(outcome, { kind: 'ok' })
})

test('interpretMutateResponse：result.ok=false → rejected 且不得报 ok', () => {
  const outcome = interpretMutateResponse({
    type: 'server-response',
    result: { ok: false },
  })
  assert.equal(outcome.kind !== 'ok', true)
  if (outcome.kind !== 'ok') assert.ok(outcome.reason.length > 0)
})

test('interpretMutateResponse：error 信封带消息 → rejected 且原因透传', () => {
  const outcome = interpretMutateResponse({
    type: 'server-response',
    error: { message: 'settings mutate for "xiaban" must contain only JSON-compatible data' },
  })
  assert.equal(outcome.kind, 'rejected')
  if (outcome.kind === 'rejected') {
    assert.ok(outcome.reason.includes('JSON-compatible'))
  }
})

test('interpretMutateResponse：revision 冲突 → conflict', () => {
  const outcome = interpretMutateResponse({
    type: 'server-response',
    error: { name: 'SettingsConflictError', message: 'namespace "xiaban" changed since read (expected revision 3, now 4)' },
  })
  assert.equal(outcome.kind, 'conflict')
})

test('interpretMutateResponse：结构化 SETTINGS_CONFLICT code → conflict（不依赖文案）', () => {
  const outcome = interpretMutateResponse({
    type: 'server-response',
    error: { code: 'SETTINGS_CONFLICT', message: '写入被拒：命名空间修订号已前进' },
  })
  assert.equal(outcome.kind, 'conflict')
})

test('interpretMutateResponse：空/畸形响应 → error，绝不报 ok', () => {
  for (const bad of [null, undefined, {}, { type: 'server-response' }, 42, 'nope']) {
    const outcome = interpretMutateResponse(bad)
    assert.notEqual(outcome.kind, 'ok')
  }
})
