import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildViewModel, pickScene } from '../src/core/viewmodel.ts'
import { DEFAULT_CONFIG } from '../src/config/defaults.ts'

function at(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2026, 7, 21, h, m, 0, 0)
}

test('pickScene 覆盖全部状态与特殊阶段', () => {
  assert.equal(pickScene('day-off', 0), 'day-off')
  assert.equal(pickScene('before-work', 28 * 60_000), 'before-work')
  assert.equal(pickScene('lunch', 30 * 60_000), 'lunch')
  assert.equal(pickScene('off-work', 0), 'off-work')
  assert.equal(pickScene('working-morning', 2 * 3600_000), 'morning')
  assert.equal(pickScene('working-afternoon', 2 * 3600_000), 'afternoon')
  assert.equal(pickScene('working-afternoon', 60 * 60_000), 'one-hour-left')
  assert.equal(pickScene('working-afternoon', 30 * 60_000), 'thirty-minutes-left')
  assert.equal(pickScene('working-afternoon', 10 * 60_000), 'ten-minutes-left')
  assert.equal(pickScene('working-afternoon', 60_000), 'one-minute-left')
  assert.equal(pickScene('working-afternoon', 59_000), 'one-minute-left')
})

test('buildViewModel 透传文案并给出场景', () => {
  const vm = buildViewModel(at('15:00'), DEFAULT_CONFIG, '测试文案')
  assert.equal(vm.state, 'working-afternoon')
  assert.equal(vm.scene, 'afternoon')
  assert.equal(vm.message, '测试文案')
  assert.ok(Math.abs(vm.progress - 0.6) < 1e-9)
  assert.equal(vm.remainingMs, 3 * 3600_000)
  assert.ok(vm.nextReminderMs !== undefined)
})

test('buildViewModel：特殊阶段场景切换', () => {
  assert.equal(buildViewModel(at('17:00'), DEFAULT_CONFIG, '').scene, 'one-hour-left')
  assert.equal(buildViewModel(at('17:30'), DEFAULT_CONFIG, '').scene, 'thirty-minutes-left')
  assert.equal(buildViewModel(at('17:50'), DEFAULT_CONFIG, '').scene, 'ten-minutes-left')
  assert.equal(buildViewModel(at('17:59'), DEFAULT_CONFIG, '').scene, 'one-minute-left')
})

test('buildViewModel：上班前/午休/下班/周末无久坐提醒', () => {
  assert.equal(buildViewModel(at('08:32'), DEFAULT_CONFIG, '').nextReminderMs, undefined)
  assert.ok(buildViewModel(at('12:30'), DEFAULT_CONFIG, '').nextReminderMs !== undefined)
  assert.equal(buildViewModel(at('18:30'), DEFAULT_CONFIG, '').nextReminderMs, undefined)
  assert.equal(buildViewModel(new Date(2026, 7, 22, 10, 0), DEFAULT_CONFIG, '').nextReminderMs, undefined)
})

test('buildViewModel：默认配置 configValid 为 true', () => {
  assert.equal(buildViewModel(at('15:00'), DEFAULT_CONFIG, '').configValid, true)
})

test('buildViewModel：时间格式非法或顺序倒挂时 configValid 为 false', () => {
  const badFormat = { ...DEFAULT_CONFIG, schedule: { ...DEFAULT_CONFIG.schedule, workStart: '九点' } }
  assert.equal(buildViewModel(at('15:00'), badFormat, '').configValid, false)
  const inverted = { ...DEFAULT_CONFIG, schedule: { ...DEFAULT_CONFIG.schedule, workStart: '14:00', lunchStart: '12:00' } }
  assert.equal(buildViewModel(at('15:00'), inverted, '').configValid, false)
})