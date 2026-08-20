/**
 * 设置文档（settings.yaml 的扁平 section）与插件内部配置之间的映射。
 *
 * 设置命名空间使用扁平字段，这样浏览器端可以按字段逐个
 * 写入（scope.set(field, value)），每个字段的"用户覆盖"
 * 状态也能被设置界面独立标记与还原。
 */
import type { MessageStyle, XiabanConfig } from '../types.ts'
import { MESSAGE_STYLES } from '../types.ts'
import { DEFAULT_CONFIG, cloneDefaultConfig } from './defaults.ts'
import { validateConfig } from './validate.ts'
import { parseClockTime } from '../core/time.ts'

/** settings.yaml 中 xiaban 命名空间的扁平结构。 */
export interface XiabanWireSection {
  workStart: string
  lunchStart: string
  lunchEnd: string
  workEnd: string
  workdays: number[]
  reminderEnabled: boolean
  reminderIntervalMinutes: number
  showSeconds: boolean
  messageStyle: MessageStyle
  browserNotifications: boolean
}

/** wire 层默认值（与 DEFAULT_CONFIG 一一对应）。 */
export function wireDefaults(): XiabanWireSection {
  return {
    workStart: DEFAULT_CONFIG.schedule.workStart,
    lunchStart: DEFAULT_CONFIG.schedule.lunchStart,
    lunchEnd: DEFAULT_CONFIG.schedule.lunchEnd,
    workEnd: DEFAULT_CONFIG.schedule.workEnd,
    workdays: [...DEFAULT_CONFIG.schedule.workdays],
    reminderEnabled: DEFAULT_CONFIG.reminder.enabled,
    reminderIntervalMinutes: DEFAULT_CONFIG.reminder.intervalMinutes,
    showSeconds: DEFAULT_CONFIG.countdown.showSeconds,
    messageStyle: DEFAULT_CONFIG.messageStyle,
    browserNotifications: false,
  }
}

/** 内部配置 → wire。 */
export function configToWire(config: XiabanConfig, browserNotifications = false): XiabanWireSection {
  return {
    workStart: config.schedule.workStart,
    lunchStart: config.schedule.lunchStart,
    lunchEnd: config.schedule.lunchEnd,
    workEnd: config.schedule.workEnd,
    workdays: [...config.schedule.workdays],
    reminderEnabled: config.reminder.enabled,
    reminderIntervalMinutes: config.reminder.intervalMinutes,
    showSeconds: config.countdown.showSeconds,
    messageStyle: config.messageStyle,
    browserNotifications,
  }
}

function asClock(value: unknown, fallback: string): string {
  // 用 parseClockTime 做完整校验（格式 + 时/分范围），与时间引擎同一标准，
  // 避免 "25:00" 这类值在中间状态短暂"合法"。
  return typeof value === 'string' && parseClockTime(value) !== undefined ? value : fallback
}

/**
 * wire section（未知形状的 JSON）→ 内部配置。
 *
 * 逐字段防御：非法值回退默认值，保证返回值永远可用。
 * 同时返回按字段合并前的原始 wire（便于 UI 展示覆盖状态）。
 */
export function configFromWire(raw: unknown): XiabanConfig {
  const config = cloneDefaultConfig()
  if (typeof raw !== 'object' || raw === null) return config
  const section = raw as Partial<XiabanWireSection>

  config.schedule.workStart = asClock(section.workStart, config.schedule.workStart)
  config.schedule.lunchStart = asClock(section.lunchStart, config.schedule.lunchStart)
  config.schedule.lunchEnd = asClock(section.lunchEnd, config.schedule.lunchEnd)
  config.schedule.workEnd = asClock(section.workEnd, config.schedule.workEnd)

  if (Array.isArray(section.workdays)) {
    const days = section.workdays.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6)
    if (days.length > 0) config.schedule.workdays = [...new Set(days)]
  }

  if (typeof section.reminderEnabled === 'boolean') config.reminder.enabled = section.reminderEnabled
  if (typeof section.reminderIntervalMinutes === 'number' && Number.isFinite(section.reminderIntervalMinutes) && section.reminderIntervalMinutes >= 15) {
    config.reminder.intervalMinutes = Math.floor(section.reminderIntervalMinutes)
  }
  if (typeof section.showSeconds === 'boolean') config.countdown.showSeconds = section.showSeconds
  if (typeof section.messageStyle === 'string' && MESSAGE_STYLES.includes(section.messageStyle as MessageStyle)) {
    config.messageStyle = section.messageStyle as MessageStyle
  }

  // 整体顺序非法（例如用户手改 settings.yaml）时回退默认时间表
  if (validateConfig(config).some((issue) => issue.path.startsWith('schedule.') && issue.path !== 'schedule.workdays')) {
    const fallback = cloneDefaultConfig()
    config.schedule = fallback.schedule
  }
  return config
}

/** raw section 中的 browserNotifications 开关（默认 false）。 */
export function notificationsFromWire(raw: unknown): boolean {
  if (typeof raw !== 'object' || raw === null) return false
  return (raw as Partial<XiabanWireSection>).browserNotifications === true
}
