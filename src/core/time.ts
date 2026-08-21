/**
 * 时间引擎：dsh-workbuddy 唯一的事实来源。
 *
 * 所有函数都是纯函数：输入 (now, config)，输出结果。
 * 不缓存、不递减 —— 每次调用都用绝对时间重新计算，
 * 因此页面休眠、后台降频、时钟跳变都不会产生漂移。
 */
import type { WorkState, XiabanConfig } from '../types.ts'

/** 一分钟的毫秒数。 */
export const MINUTE_MS = 60_000

/** 解析 "HH:MM" 为当日分钟数；非法返回 undefined。 */
export function parseClockTime(value: string): number | undefined {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim())
  if (!match) return undefined
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return undefined
  return hours * 60 + minutes
}

/** 某日历日的四个边界时刻。 */
export interface DayBoundaries {
  workStart: Date
  lunchStart: Date
  lunchEnd: Date
  workEnd: Date
}

/**
 * 计算 now 所在日历日的四个边界时刻。
 * 配置时间点非法时返回 undefined（调用方应按"配置有误"处理）。
 */
export function getDayBoundaries(now: Date, config: XiabanConfig): DayBoundaries | undefined {
  const { workStart, lunchStart, lunchEnd, workEnd } = config.schedule
  const parsed = [workStart, lunchStart, lunchEnd, workEnd].map(parseClockTime)
  if (parsed.some((v) => v === undefined)) return undefined
  const at = (minutes: number): Date => {
    const d = new Date(now)
    d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
    return d
  }
  return {
    workStart: at(parsed[0]!),
    lunchStart: at(parsed[1]!),
    lunchEnd: at(parsed[2]!),
    workEnd: at(parsed[3]!),
  }
}

/** 今天是否工作日。 */
export function isWorkday(now: Date, config: XiabanConfig): boolean {
  return config.schedule.workdays.includes(now.getDay())
}

/**
 * 判断六种工作状态之一。
 *
 * 边界约定（含起不含止）：
 * - 恰好 lunchStart 起算午休；恰好 lunchEnd 起算下午；恰好 workEnd 起算下班。
 */
export function getWorkState(now: Date, config: XiabanConfig): WorkState {
  if (!isWorkday(now, config)) return 'day-off'
  const b = getDayBoundaries(now, config)
  if (!b) return 'off-work'
  const t = now.getTime()
  if (t < b.workStart.getTime()) return 'before-work'
  if (t < b.lunchStart.getTime()) return 'working-morning'
  if (t < b.lunchEnd.getTime()) return 'lunch'
  if (t < b.workEnd.getTime()) return 'working-afternoon'
  return 'off-work'
}

/**
 * 今日有效工作总时长（毫秒），= 上午段 + 下午段，扣除午休。
 * 配置非法时返回 0。
 */
export function getTotalWorkMs(config: XiabanConfig): number {
  const { workStart, lunchStart, lunchEnd, workEnd } = config.schedule
  const ws = parseClockTime(workStart)
  const ls = parseClockTime(lunchStart)
  const le = parseClockTime(lunchEnd)
  const we = parseClockTime(workEnd)
  if (ws === undefined || ls === undefined || le === undefined || we === undefined) return 0
  if (!(ws < ls && ls < le && le < we)) return 0
  return ((ls - ws) + (we - le)) * MINUTE_MS
}

/**
 * 截断函数：把 now 对一段区间取 [0, 段长] 的已流逝毫秒。
 */
function elapsedIn(nowMs: number, startMs: number, endMs: number): number {
  return Math.min(Math.max(nowMs - startMs, 0), endMs - startMs)
}

/**
 * 截至 now 的累计有效工作毫秒数（午休不计入）。
 *
 * 例：09:00-12:00 / 13:30-18:00，15:00 时 = 3h + 1.5h = 4.5h。
 * 非工作日返回 0。
 */
export function getWorkedMs(now: Date, config: XiabanConfig): number {
  if (!isWorkday(now, config)) return 0
  const b = getDayBoundaries(now, config)
  if (!b) return 0
  const t = now.getTime()
  const morning = elapsedIn(t, b.workStart.getTime(), b.lunchStart.getTime())
  const afternoon = elapsedIn(t, b.lunchEnd.getTime(), b.workEnd.getTime())
  return morning + afternoon
}

/**
 * 今日工作进度 0..1，已扣除午休。
 *
 * 12:45（午休中）= 上午 3h / 总 7.5h = 40%，而不是按墙上时间的 50%。
 */
export function getWorkProgress(now: Date, config: XiabanConfig): number {
  const total = getTotalWorkMs(config)
  if (total <= 0) return 0
  return Math.min(getWorkedMs(now, config) / total, 1)
}

/** 剩余时间的目标语义。 */
export type RemainingTarget = 'workStart' | 'workEnd' | 'lunchEnd' | 'none'

/**
 * 距离下一个阶段切换的毫秒数。
 *
 * - 上班前：到上班时间；
 * - 上午/下午：到下班时间（午休不扣 —— 现实的 15:00→18:00 就是 3 小时）；
 * - 午休：到午休结束；
 * - 下班后：已下班时长（向上累计，用于"下班 00:04:32"展示）；
 * - 非工作日：0。
 */
export function getRemainingTime(now: Date, config: XiabanConfig): { target: RemainingTarget; ms: number } {
  const state = getWorkState(now, config)
  const b = getDayBoundaries(now, config)
  if (!b) return { target: 'none', ms: 0 }
  const t = now.getTime()
  switch (state) {
    case 'before-work':
      return { target: 'workStart', ms: b.workStart.getTime() - t }
    case 'working-morning':
    case 'working-afternoon':
      return { target: 'workEnd', ms: b.workEnd.getTime() - t }
    case 'lunch':
      return { target: 'lunchEnd', ms: b.lunchEnd.getTime() - t }
    case 'off-work':
      return { target: 'none', ms: t - b.workEnd.getTime() }
    case 'day-off':
      return { target: 'none', ms: 0 }
  }
}

/** 毫秒 → { h, m, s }（非负）。 */
export function splitDuration(ms: number): { h: number; m: number; s: number } {
  const total = Math.max(0, Math.floor(ms / 1000))
  return { h: Math.floor(total / 3600), m: Math.floor((total % 3600) / 60), s: total % 60 }
}

/** 补零到两位。 */
export function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** 本地日历日 "YYYY-MM-DD"（提醒去重 key 用）。 */
export function formatDayStamp(now: Date): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`
}

/** 格式化为 "HH : MM : SS"（倒计时主显示）。 */
export function formatCountdown(ms: number): string {
  const { h, m, s } = splitDuration(ms)
  return `${pad2(h)} : ${pad2(m)} : ${pad2(s)}`
}

/** 格式化为 "Xh Ym"（已工作时长等辅助显示）。 */
export function formatHoursMinutes(ms: number): string {
  const { h, m } = splitDuration(ms)
  return h > 0 ? `${h}h ${pad2(m)}m` : `${m}m`
}
