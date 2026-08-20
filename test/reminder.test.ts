import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  getNextReminderMs,
  getReminderFireCount,
  REMINDER_TITLE,
  reminderKey,
  sampleReminderFireCount,
  shouldTriggerReminder,
} from '../src/core/reminder.ts'
import { DEFAULT_CONFIG } from '../src/config/defaults.ts'
import type { XiabanConfig } from '../src/types.ts'

/** 2026-08-21 周五 + 时刻。 */
function at(hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(2026, 7, 21, h, m, 0, 0)
}

function withInterval(intervalMinutes: number): XiabanConfig {
  return {
    ...DEFAULT_CONFIG,
    schedule: { ...DEFAULT_CONFIG.schedule, workdays: [...DEFAULT_CONFIG.schedule.workdays] },
    reminder: { enabled: true, intervalMinutes },
    countdown: { ...DEFAULT_CONFIG.countdown },
  }
}

test('方案 §12 时间线：10:00/11:00 提醒，午休暂停，13:30 恢复，14:30 提醒', () => {
  const cfg = withInterval(60)
  // 09:00 计时开始
  assert.equal(getReminderFireCount(at('09:00'), cfg), 0)
  assert.equal(getReminderFireCount(at('09:59'), cfg), 0)
  assert.equal(getReminderFireCount(at('10:00'), cfg), 1)
  assert.equal(getReminderFireCount(at('11:00'), cfg), 2)
  assert.equal(getReminderFireCount(at('11:59'), cfg), 2)
  // 午休冻结在 180 有效分钟
  assert.equal(getReminderFireCount(at('12:00'), cfg), 3)
  assert.equal(getReminderFireCount(at('13:00'), cfg), 3)
  assert.equal(getReminderFireCount(at('13:30'), cfg), 3)
  assert.equal(getReminderFireCount(at('14:29'), cfg), 3)
  assert.equal(getReminderFireCount(at('14:30'), cfg), 4)
  assert.equal(getReminderFireCount(at('18:00'), cfg), 7)
})

test('去重 key 形如 2026-08-21:work-minute:60', () => {
  const cfg = withInterval(60)
  assert.equal(reminderKey(at('10:00'), cfg, 1), '2026-08-21:work-minute:60')
  assert.equal(reminderKey(at('14:30'), cfg, 4), '2026-08-21:work-minute:240')
})

test('提醒标题不固定宣称一小时，适配可配置间隔', () => {
  assert.equal(REMINDER_TITLE, '🧍 该起来活动一下了')
})

test('shouldTriggerReminder 只在计数恰升一档且处于计工时状态时触发', () => {
  assert.equal(shouldTriggerReminder(2, 3, 'working-morning'), 3)
  assert.equal(shouldTriggerReminder(2, 3, 'working-afternoon'), 3)
  assert.equal(shouldTriggerReminder(3, 3, 'working-morning'), 0)
  assert.equal(shouldTriggerReminder(5, 2, 'working-morning'), 0)
  // 跨多档（休眠/挂起跳跃）只同步不补发
  assert.equal(shouldTriggerReminder(1, 4, 'working-afternoon'), 0)
  // 下班后/上班前/非工作日不触发
  assert.equal(shouldTriggerReminder(6, 7, 'off-work'), 0)
  assert.equal(shouldTriggerReminder(0, 1, 'before-work'), 0)
  assert.equal(shouldTriggerReminder(0, 1, 'day-off'), 0)
})

test('shouldTriggerReminder 回归：计数跨越点恰落午休开始整点不得吞掉（默认配置 12:00）', () => {
  // 默认 09:00 上班、间隔 60：11:59 count=2，12:00 count=3 且 state 已切 lunch。
  // 旧实现因排除 lunch 导致第 3 次提醒永久丢失。
  assert.equal(shouldTriggerReminder(2, 3, 'lunch'), 3)
})

test('提醒采样跨日回退后同步基线，次日第一档仍可触发', () => {
  const nextDayStart = sampleReminderFireCount(7, 0, 'before-work')
  assert.deepEqual(nextDayStart, { nextCount: 0, fireIndex: 0 })
  assert.deepEqual(sampleReminderFireCount(nextDayStart.nextCount, 1, 'working-morning'), {
    nextCount: 1,
    fireIndex: 1,
  })
})

test('getNextReminderMs：上午按墙上时间直接倒计时', () => {
  const cfg = withInterval(60)
  assert.equal(getNextReminderMs(at('09:00'), cfg), 60 * 60_000)
  assert.equal(getNextReminderMs(at('10:30'), cfg), 30 * 60_000)
  assert.equal(getNextReminderMs(at('11:45'), cfg), 15 * 60_000)
})

test('getNextReminderMs：午休内目标顺延到午休后补足', () => {
  const cfg = withInterval(60)
  // 12:30：下一档是有效 240m = 墙上 14:30 → 还有 120 分钟
  assert.equal(getNextReminderMs(at('12:30'), cfg), 120 * 60_000)
  // 13:30：恢复后正好 60 分钟
  assert.equal(getNextReminderMs(at('13:30'), cfg), 60 * 60_000)
})

test('getNextReminderMs：接近下班的边界', () => {
  const cfg = withInterval(60)
  // 17:20：worked=410m，下一档 420m → 10 分钟
  assert.equal(getNextReminderMs(at('17:20'), cfg), 10 * 60_000)
  // 17:35：worked=425m，下一档 480m > 450m → 不再提醒
  assert.equal(getNextReminderMs(at('17:35'), cfg), undefined)
})

test('getNextReminderMs：不提醒的场景', () => {
  const cfg = withInterval(60)
  assert.equal(getNextReminderMs(at('08:00'), cfg), undefined) // 上班前
  assert.equal(getNextReminderMs(at('18:30'), cfg), undefined) // 已下班
  assert.equal(getNextReminderMs(new Date(2026, 7, 22, 10, 0), cfg), undefined) // 周六
  const disabled = withInterval(60)
  disabled.reminder.enabled = false
  assert.equal(getNextReminderMs(at('10:00'), disabled), undefined)
})

test('15 分钟间隔', () => {
  const cfg = withInterval(15)
  assert.equal(getReminderFireCount(at('09:15'), cfg), 1)
  assert.equal(getReminderFireCount(at('09:29'), cfg), 1)
  assert.equal(getReminderFireCount(at('09:30'), cfg), 2)
  assert.equal(getNextReminderMs(at('09:01'), cfg), 14 * 60_000)
})

test('intervalMinutes 非法时不提醒', () => {
  const cfg = withInterval(NaN)
  assert.equal(getReminderFireCount(at('10:00'), cfg), 0)
  assert.equal(getNextReminderMs(at('10:00'), cfg), undefined)
})
