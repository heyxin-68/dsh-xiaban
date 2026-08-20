/**
 * validateWireDraft 回归测试：保存路径必须直接校验 RAW wire 草稿，
 * 不能用 configFromWire 的容错转换掩盖非法输入。
 *
 * 事故根因：reminderIntervalMinutes=1 时 configFromWire 回退默认 60，
 * validateConfig 误判合法，raw 的 1 被发给宿主，宿主 schema min(15) 拒绝。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateWireDraft } from '../src/config/validate.ts'
import { wireDefaults } from '../src/config/wire.ts'

function withInterval(intervalMinutes: number) {
  return { ...wireDefaults(), reminderIntervalMinutes: intervalMinutes }
}

test('默认草稿通过', () => {
  assert.deepEqual(validateWireDraft(wireDefaults()), [])
})

test('interval=1：客户端阻断，且是具体文案', () => {
  const issues = validateWireDraft(withInterval(1))
  assert.ok(
    issues.some((i) => i.path === 'reminderIntervalMinutes' && i.message === '久坐提醒间隔不能少于 15 分钟。'),
    JSON.stringify(issues),
  )
})

test('interval 边界：0/14 阻断，15 放行', () => {
  assert.ok(validateWireDraft(withInterval(0)).length > 0)
  assert.ok(validateWireDraft(withInterval(14)).length > 0)
  assert.deepEqual(validateWireDraft(withInterval(15)), [])
})

test('interval 空输入（0）与 NaN 阻断', () => {
  assert.ok(validateWireDraft(withInterval(Number(''))).length > 0)
  assert.ok(validateWireDraft(withInterval(NaN)).length > 0)
})

test('interval 非整数阻断（宿主 schema step(1) 会拒绝）', () => {
  assert.ok(validateWireDraft(withInterval(15.5)).length > 0)
})

test('raw 时间非法（25:00 这类容错读取会吞掉的值）阻断', () => {
  const draft = { ...wireDefaults(), workEnd: '25:00' }
  const issues = validateWireDraft(draft)
  assert.ok(issues.some((i) => i.path === 'workEnd'))
})

test('raw 时间倒挂阻断', () => {
  const draft = { ...wireDefaults(), workEnd: '13:00' }
  assert.ok(validateWireDraft(draft).some((i) => i.path === 'workEnd'))
})

test('raw 文案风格非法阻断', () => {
  const draft = { ...wireDefaults(), messageStyle: 'poetry' as never }
  assert.ok(validateWireDraft(draft).some((i) => i.path === 'messageStyle'))
})

test('raw 工作日空数组阻断', () => {
  const draft = { ...wireDefaults(), workdays: [] }
  assert.ok(validateWireDraft(draft).some((i) => i.path === 'workdays'))
})