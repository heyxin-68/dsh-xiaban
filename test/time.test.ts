import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  formatCountdown,
  formatHoursMinutes,
  getDayBoundaries,
  getRemainingTime,
  getWorkProgress,
  getWorkState,
  getWorkedMs,
  parseClockTime,
} from '../src/core/time.ts'
import { DEFAULT_CONFIG } from '../src/config/defaults.ts'

/** 构造工作日时刻：2026-08-21 是周五。 */
function at(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2026, 7, 21, h, m, 0, 0)
}

test('parseClockTime 解析合法与非法输入', () => {
  assert.equal(parseClockTime('09:00'), 540)
  assert.equal(parseClockTime('13:30'), 810)
  assert.equal(parseClockTime('0:00'), 0)
  assert.equal(parseClockTime('23:59'), 1439)
  assert.equal(parseClockTime('24:00'), undefined)
  assert.equal(parseClockTime('9:60'), undefined)
  assert.equal(parseClockTime('0900'), undefined)
  assert.equal(parseClockTime(''), undefined)
})

test('09:00 进入上午，进度为 0', () => {
  assert.equal(getWorkState(at('09:00'), DEFAULT_CONFIG), 'working-morning')
  assert.equal(getWorkProgress(at('09:00'), DEFAULT_CONFIG), 0)
  assert.equal(getWorkedMs(at('09:00'), DEFAULT_CONFIG), 0)
})

test('11:59 仍是上午', () => {
  assert.equal(getWorkState(at('11:59'), DEFAULT_CONFIG), 'working-morning')
})

test('12:00 起进入午休', () => {
  assert.equal(getWorkState(at('12:00'), DEFAULT_CONFIG), 'lunch')
})

test('13:29 仍在午休', () => {
  assert.equal(getWorkState(at('13:29'), DEFAULT_CONFIG), 'lunch')
})

test('13:30 起进入下午', () => {
  assert.equal(getWorkState(at('13:30'), DEFAULT_CONFIG), 'working-afternoon')
})

test('午休期间进度按有效工时计算：12:45 = 40% 而不是 50%', () => {
  const progress = getWorkProgress(at('12:45'), DEFAULT_CONFIG)
  assert.ok(Math.abs(progress - 3 / 7.5) < 1e-9, 'progress=' + progress)
})

test('15:00 进度 60%，已工作 4.5h，剩余 3h', () => {
  const now = at('15:00')
  assert.ok(Math.abs(getWorkProgress(now, DEFAULT_CONFIG) - 0.6) < 1e-9)
  assert.equal(getWorkedMs(now, DEFAULT_CONFIG), 4.5 * 3600_000)
  const remaining = getRemainingTime(now, DEFAULT_CONFIG)
  assert.equal(remaining.target, 'workEnd')
  assert.equal(remaining.ms, 3 * 3600_000)
})

test('剩余 60/30/10/1 分钟节点', () => {
  assert.equal(getRemainingTime(at('17:00'), DEFAULT_CONFIG).ms, 60 * 60_000)
  assert.equal(getRemainingTime(at('17:30'), DEFAULT_CONFIG).ms, 30 * 60_000)
  assert.equal(getRemainingTime(at('17:50'), DEFAULT_CONFIG).ms, 10 * 60_000)
  assert.equal(getRemainingTime(at('17:59'), DEFAULT_CONFIG).ms, 60_000)
})

test('18:00 下班，进度 100%', () => {
  assert.equal(getWorkState(at('18:00'), DEFAULT_CONFIG), 'off-work')
  assert.equal(getWorkProgress(at('18:00'), DEFAULT_CONFIG), 1)
  const remaining = getRemainingTime(at('18:00'), DEFAULT_CONFIG)
  assert.equal(remaining.target, 'none')
  assert.equal(remaining.ms, 0)
})

test('下班后 remainingMs 是已下班时长（向上累计）', () => {
  const now = new Date(2026, 7, 21, 18, 4, 32)
  assert.equal(getRemainingTime(now, DEFAULT_CONFIG).ms, (4 * 60 + 32) * 1000)
})

test('上班前：倒计时到上班时间', () => {
  const remaining = getRemainingTime(at('08:32'), DEFAULT_CONFIG)
  assert.equal(remaining.target, 'workStart')
  assert.equal(remaining.ms, 28 * 60_000)
  assert.equal(getWorkState(at('08:32'), DEFAULT_CONFIG), 'before-work')
})

test('午休中：倒计时到午休结束', () => {
  const remaining = getRemainingTime(at('12:57'), DEFAULT_CONFIG)
  assert.equal(remaining.target, 'lunchEnd')
  assert.equal(remaining.ms, 33 * 60_000)
})

test('周末状态：周五工作、周六日休息、周一工作', () => {
  assert.equal(getWorkState(new Date(2026, 7, 21, 10, 0), DEFAULT_CONFIG), 'working-morning') // 周五
  assert.equal(getWorkState(new Date(2026, 7, 22, 10, 0), DEFAULT_CONFIG), 'day-off') // 周六
  assert.equal(getWorkState(new Date(2026, 7, 23, 10, 0), DEFAULT_CONFIG), 'day-off') // 周日
  assert.equal(getWorkState(new Date(2026, 7, 24, 10, 0), DEFAULT_CONFIG), 'working-morning') // 周一
})

test('周六 18:00 后也是 day-off 而不是 off-work', () => {
  assert.equal(getWorkState(new Date(2026, 7, 22, 20, 0), DEFAULT_CONFIG), 'day-off')
})

test('getDayBoundaries 落在正确的日历日', () => {
  const b = getDayBoundaries(at('15:00'), DEFAULT_CONFIG)
  assert.ok(b)
  assert.equal(b!.workStart.getHours(), 9)
  assert.equal(b!.workStart.getMinutes(), 0)
  assert.equal(b!.lunchEnd.getHours(), 13)
  assert.equal(b!.lunchEnd.getMinutes(), 30)
  assert.equal(b!.workEnd.getDate(), 21)
})

test('格式化函数', () => {
  assert.equal(formatCountdown(2 * 3600_000 + 58 * 60_000 + 14_000), '02 : 58 : 14')
  assert.equal(formatCountdown(0), '00 : 00 : 00')
  assert.equal(formatHoursMinutes(5 * 3600_000 + 2 * 60_000), '5h 02m')
  assert.equal(formatHoursMinutes(37 * 60_000), '37m')
})

test('页面休眠场景：17:40 睡过去，18:10 醒来必须直接是下班', () => {
  assert.equal(getWorkState(new Date(2026, 7, 21, 18, 10), DEFAULT_CONFIG), 'off-work')
  assert.equal(getWorkProgress(new Date(2026, 7, 21, 18, 10), DEFAULT_CONFIG), 1)
})