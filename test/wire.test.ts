import { test } from 'node:test'
import assert from 'node:assert/strict'
import { configFromWire, configToWire, notificationsFromWire, wireDefaults } from '../src/config/wire.ts'
import { DEFAULT_CONFIG } from '../src/config/defaults.ts'

test('空 section 回退默认配置', () => {
  const cfg = configFromWire(undefined)
  assert.deepEqual(cfg.schedule, DEFAULT_CONFIG.schedule)
  assert.deepEqual(cfg.reminder, DEFAULT_CONFIG.reminder)
  assert.equal(cfg.messageStyle, DEFAULT_CONFIG.messageStyle)
})

test('部分字段覆盖', () => {
  const cfg = configFromWire({ workEnd: '19:00', messageStyle: 'crazy', reminderEnabled: false })
  assert.equal(cfg.schedule.workEnd, '19:00')
  assert.equal(cfg.messageStyle, 'crazy')
  assert.equal(cfg.reminder.enabled, false)
  assert.equal(cfg.schedule.workStart, '09:00')
})

test('非法字段回退默认', () => {
  const cfg = configFromWire({
    workEnd: 'not-a-time',
    messageStyle: 'poetry',
    reminderIntervalMinutes: 3,
    workdays: [1, 'x', 9, 6],
  })
  assert.equal(cfg.schedule.workEnd, '18:00')
  assert.equal(cfg.messageStyle, 'cow')
  assert.equal(cfg.reminder.intervalMinutes, 60)
  assert.deepEqual(cfg.schedule.workdays, [1, 6])
})

test('时间顺序非法时整体回退默认时间表', () => {
  const cfg = configFromWire({ workStart: '14:00', lunchStart: '12:00' })
  assert.equal(cfg.schedule.workStart, '09:00')
  assert.equal(cfg.schedule.lunchStart, '12:00')
})

test('configToWire 与 wireDefaults 一致', () => {
  const wire = configToWire(DEFAULT_CONFIG)
  assert.deepEqual(wire, wireDefaults())
})

test('notificationsFromWire 默认 false', () => {
  assert.equal(notificationsFromWire(undefined), false)
  assert.equal(notificationsFromWire({ browserNotifications: true }), true)
})