import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateConfig, validateClockField } from '../src/config/validate.ts'
import { cloneDefaultConfig } from '../src/config/defaults.ts'

test('默认配置通过校验', () => {
  assert.deepEqual(validateConfig(cloneDefaultConfig()), [])
})

test('时间倒挂逐条报错', () => {
  const cfg = cloneDefaultConfig()
  cfg.schedule.workStart = '09:00'
  cfg.schedule.lunchStart = '18:00'
  cfg.schedule.lunchEnd = '13:30'
  cfg.schedule.workEnd = '12:00'
  const issues = validateConfig(cfg)
  const paths = issues.map((i) => i.path)
  // 09:00 < 18:00（午休开始本身合法），冲突体现在后续字段上
  assert.ok(paths.includes('schedule.lunchEnd'))
  assert.ok(paths.includes('schedule.workEnd'))
  assert.ok(issues.some((i) => i.message.includes('下班时间必须晚于午休结束时间')))
})

test('非法时间格式报错', () => {
  const cfg = cloneDefaultConfig()
  cfg.schedule.workStart = '九点'
  const issues = validateConfig(cfg)
  assert.ok(issues.some((i) => i.path === 'schedule.workStart' && i.message.includes('HH:MM')))
})

test('久坐间隔不得少于 15 分钟', () => {
  const cfg = cloneDefaultConfig()
  cfg.reminder.intervalMinutes = 10
  assert.ok(validateConfig(cfg).some((i) => i.path === 'reminder.intervalMinutes'))
  cfg.reminder.intervalMinutes = 15
  assert.deepEqual(validateConfig(cfg), [])
})

test('久坐间隔必须是整数（与写入侧、宿主 schema step(1) 对齐）', () => {
  const cfg = cloneDefaultConfig()
  cfg.reminder.intervalMinutes = 15.5
  assert.ok(validateConfig(cfg).some((i) => i.path === 'reminder.intervalMinutes'))
})

test('工作日至少要勾选一天', () => {
  const cfg = cloneDefaultConfig()
  cfg.schedule.workdays = []
  assert.ok(validateConfig(cfg).some((i) => i.path === 'schedule.workdays'))
})

test('validateClockField', () => {
  assert.equal(validateClockField('09:00'), undefined)
  assert.ok(validateClockField('9am') !== undefined)
})