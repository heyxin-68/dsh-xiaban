/**
 * 久坐提醒引擎（纯函数）。
 *
 * 计时基准是"有效工作时间"而不是页面打开时长：
 * 午休暂停、下班停止；每累计满 intervalMinutes 个有效工作分钟触发一次。
 *
 * 例（interval=60，09:00 上班，12:00-13:30 午休）：
 *   10:00 提醒 → 11:00 提醒 → 午休暂停 → 13:30 恢复 → 14:30 提醒。
 */
import type { WorkState, XiabanConfig } from '../types.ts'
import { MINUTE_MS, formatDayStamp, getDayBoundaries, getWorkedMs, getTotalWorkMs, isWorkday } from './time.ts'

export const REMINDER_TITLE = '🧍 该起来活动一下了'

/**
 * 截至 now 已经"跨过"的提醒次数（第 k 次提醒在有效分钟数达到
 * k * intervalMinutes 时触发）。未启用/非工作日/非法配置返回 0。
 */
export function getReminderFireCount(now: Date, config: XiabanConfig): number {
  if (!config.reminder.enabled) return 0
  const interval = config.reminder.intervalMinutes
  if (!Number.isFinite(interval) || interval < 1) return 0
  if (!isWorkday(now, config)) return 0
  const b = getDayBoundaries(now, config)
  if (!b) return 0
  const t = now.getTime()
  // 上班前没有任何计时
  if (t < b.workStart.getTime()) return 0
  // 下班后不再累计（getWorkedMs 本身封顶在总工时）
  const workedMinutes = Math.floor(getWorkedMs(now, config) / MINUTE_MS)
  return Math.floor(workedMinutes / interval)
}

/**
 * 第 fireIndex 次提醒（1 起）对应的去重 key。
 *
 * 形如 `2026-08-20:work-minute:60`：同一天同一有效分钟刻度只触发一次，
 * 页面刷新、重新加载都不会重复提醒。
 */
export function reminderKey(now: Date, config: XiabanConfig, fireIndex: number): string {
  const minute = fireIndex * config.reminder.intervalMinutes
  return `${formatDayStamp(now)}:work-minute:${minute}`
}

/**
 * 比较前后两次采样，判断是否应触发提醒。
 * previous/current 均为 getReminderFireCount 的结果。
 * 返回应触发的最新一次提醒序号（1 起）；不触发返回 0。
 *
 * 触发条件（全部满足）：
 * 1. 计数恰好上升一档（current === previous + 1）。跨多档属于休眠/挂起
 *    跳跃，静默同步而不补发，避免连发骚扰；
 * 2. 当前处于"计有效工时"的状态：working-morning / working-afternoon，
 *    **以及 lunch**——计数跨越点可能恰好落在午休开始整点
 *    （如默认 09:00 上班、间隔 60 分钟时的 12:00），此刻状态已切为
 *    lunch，若排除它该次提醒会被永久吞掉。
 */
export function shouldTriggerReminder(previous: number, current: number, state: WorkState): number {
  if (current !== previous + 1) return 0
  if (state !== 'working-morning' && state !== 'working-afternoon' && state !== 'lunch') return 0
  return current
}

export interface ReminderCountSample {
  nextCount: number
  fireIndex: number
}

/**
 * 采样提醒计数并始终推进基线。计数因跨日、关闭提醒或调大间隔而回退时
 * 不触发，但必须同步为新计数，否则后续提醒会永久被旧高水位压住。
 */
export function sampleReminderFireCount(previous: number, current: number, state: WorkState): ReminderCountSample {
  if (previous === -1) return { nextCount: current, fireIndex: 0 }
  return { nextCount: current, fireIndex: shouldTriggerReminder(previous, current, state) }
}

/**
 * 距离下一次久坐提醒的毫秒数。
 *
 * 午休期间照常倒计时 —— 目标时刻落在午休内时，顺延到午休结束后补足。
 * 下列情况返回 undefined：未启用、非工作日、上班前、已下班、
 * 或剩余有效工时不足以凑满下一个间隔。
 */
export function getNextReminderMs(now: Date, config: XiabanConfig): number | undefined {
  if (!config.reminder.enabled) return undefined
  const interval = config.reminder.intervalMinutes
  if (!Number.isFinite(interval) || interval < 1) return undefined
  if (!isWorkday(now, config)) return undefined
  const b = getDayBoundaries(now, config)
  if (!b) return undefined
  const t = now.getTime()
  if (t < b.workStart.getTime()) return undefined
  if (t >= b.workEnd.getTime()) return undefined

  const intervalMs = interval * MINUTE_MS
  const worked = getWorkedMs(now, config)
  const total = getTotalWorkMs(config)
  // 下一次触发对应的累计有效工作毫秒
  const nextTargetMs = (Math.floor(worked / intervalMs) + 1) * intervalMs
  if (nextTargetMs > total) return undefined

  const morningMs = b.lunchStart.getTime() - b.workStart.getTime()
  // 把"有效工作毫秒"换算回墙上时刻：上午段内直接加，否则落在午休后
  const targetWallMs = nextTargetMs <= morningMs
    ? b.workStart.getTime() + nextTargetMs
    : b.lunchEnd.getTime() + (nextTargetMs - morningMs)
  return Math.max(targetWallMs - t, 0)
}
