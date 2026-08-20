/**
 * 配置校验：保存前必须通过。
 *
 * 规则（V0.1 只支持普通日班）：
 *   workStart < lunchStart < lunchEnd < workEnd
 *   intervalMinutes >= 15
 */
import type { ConfigIssue, XiabanConfig } from '../types.ts'
import { MESSAGE_STYLES } from '../types.ts'
import type { XiabanWireSection } from './wire.ts'
import { parseClockTime } from '../core/time.ts'

/** 时间表顺序校验（读取/写入两入口共用，prefix 区分字段路径）。 */
function timeOrderIssues(
  ws: number | undefined,
  ls: number | undefined,
  le: number | undefined,
  we: number | undefined,
  prefix: string,
): ConfigIssue[] {
  const issues: ConfigIssue[] = []
  if (ws !== undefined && ls !== undefined && ws >= ls) {
    issues.push({ path: prefix + 'lunchStart', message: '午休开始时间必须晚于上班时间。' })
  }
  if (ls !== undefined && le !== undefined && ls >= le) {
    issues.push({ path: prefix + 'lunchEnd', message: '午休结束时间必须晚于午休开始时间。' })
  }
  if (le !== undefined && we !== undefined && le >= we) {
    issues.push({ path: prefix + 'workEnd', message: '下班时间必须晚于午休结束时间。' })
  }
  if (ws !== undefined && we !== undefined && ws >= we) {
    issues.push({ path: prefix + 'workEnd', message: '下班时间必须晚于上班时间。' })
  }
  return issues
}

/** 工作日校验（读取/写入两入口共用）。 */
function workdaysIssues(workdays: unknown, path: string): ConfigIssue[] {
  if (!Array.isArray(workdays) || workdays.length === 0) {
    return [{ path, message: '请至少勾选一个工作日。' }]
  }
  if (workdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
    return [{ path, message: '工作日取值必须在 0（周日）到 6（周六）之间。' }]
  }
  return []
}

/** 提醒间隔校验（读取/写入两入口共用；宿主 schema step(1) 要求整数）。 */
function intervalIssues(interval: unknown, path: string): ConfigIssue[] {
  if (typeof interval !== 'number' || !Number.isFinite(interval) || !Number.isInteger(interval)) {
    return [{ path, message: '久坐提醒间隔必须是不小于 15 的整数。' }]
  }
  if (interval < 15) {
    return [{ path, message: '久坐提醒间隔不能少于 15 分钟。' }]
  }
  return []
}

/** 校验完整配置；返回全部问题（空数组 = 通过）。 */
export function validateConfig(config: XiabanConfig): ConfigIssue[] {
  const issues: ConfigIssue[] = []
  const { workStart, lunchStart, lunchEnd, workEnd, workdays } = config.schedule

  const times: Array<[string, string]> = [
    ['schedule.workStart', workStart],
    ['schedule.lunchStart', lunchStart],
    ['schedule.lunchEnd', lunchEnd],
    ['schedule.workEnd', workEnd],
  ]
  const minutes: Array<number | undefined> = []
  for (const [path, value] of times) {
    const parsed = parseClockTime(value)
    if (parsed === undefined) issues.push({ path, message: `时间格式应为 HH:MM，例如 09:00（当前：${value}）` })
    minutes.push(parsed)
  }

  const [ws, ls, le, we] = minutes
  issues.push(...timeOrderIssues(ws, ls, le, we, 'schedule.'))
  issues.push(...workdaysIssues(workdays, 'schedule.workdays'))
  issues.push(...intervalIssues(config.reminder.intervalMinutes, 'reminder.intervalMinutes'))

  return issues
}

/** 校验单个 "HH:MM" 字段；非法时返回错误信息。 */
export function validateClockField(value: string): string | undefined {
  return parseClockTime(value) === undefined ? '时间格式应为 HH:MM，例如 09:00' : undefined
}

/**
 * 保存路径专用：直接校验 RAW wire 草稿，不做任何容错回退。
 *
 * 与 validateConfig 的分工：
 * - validateConfig 校验内部配置（读取侧，configFromWire 已容错）；
 * - validateWireDraft 校验即将原样发给宿主的草稿 —— 宿主 schema
 *   会拒绝什么（min 15、step 1、union、时间顺序），这里必须先拦住，
 *   并给出具体中文原因，而不是等宿主拒绝后显示通用失败。
 */
export function validateWireDraft(draft: XiabanWireSection): ConfigIssue[] {
  const issues: ConfigIssue[] = []

  const times: Array<[string, string]> = [
    ['workStart', draft.workStart],
    ['lunchStart', draft.lunchStart],
    ['lunchEnd', draft.lunchEnd],
    ['workEnd', draft.workEnd],
  ]
  const minutes: Array<number | undefined> = []
  for (const [path, value] of times) {
    const parsed = typeof value === 'string' ? parseClockTime(value) : undefined
    if (parsed === undefined) issues.push({ path, message: '时间格式应为 HH:MM，例如 09:00。' })
    minutes.push(parsed)
  }
  const [ws, ls, le, we] = minutes
  issues.push(...timeOrderIssues(ws, ls, le, we, ''))
  issues.push(...workdaysIssues(draft.workdays, 'workdays'))
  issues.push(...intervalIssues(draft.reminderIntervalMinutes, 'reminderIntervalMinutes'))

  if (!MESSAGE_STYLES.includes(draft.messageStyle)) {
    issues.push({ path: 'messageStyle', message: '文案风格只能是 正常 / 牛马 / 发疯。' })
  }

  const booleans: Array<[string, unknown]> = [
    ['reminderEnabled', draft.reminderEnabled],
    ['showSeconds', draft.showSeconds],
    ['browserNotifications', draft.browserNotifications],
  ]
  for (const [path, value] of booleans) {
    if (typeof value !== 'boolean') issues.push({ path, message: '该字段必须是开或关。' })
  }

  return issues
}
