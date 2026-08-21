/**
 * XiabanController：客户端唯一的状态中枢（不依赖 React）。
 *
 * 职责：
 * 1. 订阅 settings scope，把 wire section 转成内部配置；
 * 2. 每 1 秒用绝对时间重新计算 ViewModel（绝不递减，防休眠漂移）；
 * 3. 久坐提醒的触发与去重（localStorage key：2026-08-20:work-minute:60）；
 * 4. 下班庆祝、面板开关等 UI 状态；
 * 5. 可选的浏览器系统通知（必须用户主动开启）。
 */
import type { XiabanConfig, XiabanViewModel } from '../types.ts'
import { cloneDefaultConfig } from '../config/defaults.ts'
import { configFromWire, notificationsFromWire } from '../config/wire.ts'
import { buildViewModel } from '../core/viewmodel.ts'
import { getReminderFireCount, REMINDER_TITLE, reminderKey, sampleReminderFireCount } from '../core/reminder.ts'
import { formatDayStamp, getDayBoundaries, isWorkday } from '../core/time.ts'
import { getSceneMessage } from '../core/messages.ts'
import type { WorkState } from '../types.ts'
import type { SettingsClientScope, XiabanClientCtx } from './host.ts'

/** 浏览器通知与提醒的兜底文案。 */
const STAND_UP_NOTIFICATION_BODY = '起来走两分钟。顺便喝口水。'
const OFF_WORK_NOTIFICATION_TITLE = '🎉 下班！'
const OFF_WORK_NOTIFICATION_BODY = '你今天已经失去了继续工作的权限。'

const REMINDER_LOG_KEY = 'dsh-workbuddy:reminder-log'
/** tick 间隔超过该值视为休眠/挂起，跨越的边界静默同步而不触发。 */
const WAKE_GAP_MS = 120_000
/** 下班庆祝动画时长（方案 §11：3～5 秒）。 */
const CELEBRATION_MS = 5_000

export interface ReminderSurface {
  fireIndex: number
  message: string
}

export interface XiabanSnapshot {
  vm: XiabanViewModel
  /** 倒计时是否显示秒（来自设置）。 */
  showSeconds: boolean
  panelOpen: boolean
  reminder: ReminderSurface | null
  celebrating: boolean
}

interface ReminderLog {
  day: string
  keys: string[]
}

function readReminderLog(now: Date): ReminderLog {
  try {
    const raw = localStorage.getItem(REMINDER_LOG_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as ReminderLog
      if (parsed && typeof parsed.day === 'string' && Array.isArray(parsed.keys) && parsed.day === formatDayStamp(now)) {
        return parsed
      }
    }
  } catch { /* 存储不可用时退化为内存去重 */ }
  return { day: formatDayStamp(now), keys: [] }
}

function writeReminderLog(log: ReminderLog): void {
  try {
    localStorage.setItem(REMINDER_LOG_KEY, JSON.stringify(log))
  } catch { /* 忽略配额/隐私模式错误 */ }
}

export class XiabanController {
  private scope: SettingsClientScope
  private config: XiabanConfig = cloneDefaultConfig()
  private notificationsWanted = false
  private listeners = new Set<() => void>()
  private timer: ReturnType<typeof setInterval> | null = null
  /** 庆祝开始的墙上时刻（0 = 未在庆祝）。结束由 tick 绝对时间判定，不设第二个定时器。 */
  private celebrationStartMs = 0
  private lastTickMs = 0
  private lastFireCount = -1
  private prevState: WorkState | null = null
  private lastScene: string | null = null
  private message = ''
  private disposed = false

  private snapshot: XiabanSnapshot

  constructor(ctx: XiabanClientCtx, scope: SettingsClientScope) {
    this.scope = scope
    this.snapshot = {
      vm: buildViewModel(new Date(), this.config, ''),
      showSeconds: this.config.countdown.showSeconds,
      panelOpen: false,
      reminder: null,
      celebrating: false,
    }
    ctx.effect(() => this.scope.subscribe(() => this.onSettingsChanged()), 'xiaban: settings subscription')
    this.onSettingsChanged()
    this.timer = setInterval(() => this.tick(), 1000)
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility)
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    if (this.timer !== null) clearInterval(this.timer)
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibility)
    }
  }

  /** useSyncExternalStore 的订阅入口（箭头函数保证引用稳定）。 */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  /** useSyncExternalStore 的快照入口。 */
  getSnapshot = (): XiabanSnapshot => this.snapshot

  togglePanel(open?: boolean): void {
    this.publish({ ...this.snapshot, panelOpen: open ?? !this.snapshot.panelOpen })
  }

  dismissReminder(): void {
    this.publish({ ...this.snapshot, reminder: null })
  }

  private onVisibility = (): void => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') this.tick()
  }

  private onSettingsChanged(): void {
    const shot = this.scope.getSnapshot()
    if (shot.status === 'ready' && shot.value !== undefined) {
      this.config = configFromWire(shot.value)
      this.notificationsWanted = notificationsFromWire(shot.value)
      if (this.notificationsWanted) void this.ensureNotificationPermission()
    }
    this.tick()
  }

  private tick(): void {
    if (this.disposed) return
    const now = new Date()
    const t = now.getTime()
    const gap = this.lastTickMs === 0 ? 1000 : t - this.lastTickMs
    const config = this.config

    // 场景切换时才重新抽取文案，避免每秒闪变
    const probe = buildViewModel(now, config, this.message)
    if (probe.scene !== this.lastScene) {
      this.lastScene = probe.scene
      this.message = getSceneMessage(probe.scene, config.messageStyle)
    }
    const vm = buildViewModel(now, config, this.message)

    // ---- 久坐提醒：计数恰升一档 + 工作中状态（含午休开始边界）+ 未去重 → 触发 ----
    let reminder = this.snapshot.reminder
    const count = getReminderFireCount(now, config)
    const sample = sampleReminderFireCount(this.lastFireCount, count, vm.state)
    this.lastFireCount = sample.nextCount
    // gap 检查留在采样层：间隔异常（> WAKE_GAP_MS）视为休眠跳跃，静默同步
    if (sample.fireIndex > 0 && gap <= WAKE_GAP_MS) {
      const key = reminderKey(now, config, sample.fireIndex)
      const log = readReminderLog(now)
      if (!log.keys.includes(key)) {
        log.keys.push(key)
        writeReminderLog(log)
        reminder = { fireIndex: sample.fireIndex, message: getSceneMessage('stand-up', config.messageStyle) }
        this.notify(REMINDER_TITLE, STAND_UP_NOTIFICATION_BODY)
      }
    }

    // ---- 下班瞬间：庆祝一次 ----
    let celebrating = this.snapshot.celebrating
    const wasWorking = this.prevState === 'working-morning' || this.prevState === 'working-afternoon'
    // 首次 tick 补偿：恰好在下班瞬间附近刷新页面时 prevState 为 null，
    // 庆祝会永久丢失；改用绝对时间判断"刚下班"（与休眠唤醒同一窗口）。
    let justOffWork = wasWorking && gap <= WAKE_GAP_MS
    if (!justOffWork && this.prevState === null) {
      const b = getDayBoundaries(now, config)
      justOffWork = b !== undefined && isWorkday(now, config)
        && t > b.workEnd.getTime() && t - b.workEnd.getTime() <= WAKE_GAP_MS
    }
    if (justOffWork && vm.state === 'off-work') {
      celebrating = true
      this.celebrationStartMs = t
      this.notify(OFF_WORK_NOTIFICATION_TITLE, OFF_WORK_NOTIFICATION_BODY)
    }
    // 庆祝结束由 tick 的绝对时间判定，与引擎"绝不递减"原则一致，
    // 庆祝中途休眠也不会把动画拖到唤醒之后
    if (celebrating && this.celebrationStartMs > 0 && t - this.celebrationStartMs >= CELEBRATION_MS) {
      celebrating = false
      this.celebrationStartMs = 0
    }
    this.prevState = vm.state
    this.lastTickMs = t

    this.publish({ vm, showSeconds: config.countdown.showSeconds, panelOpen: this.snapshot.panelOpen, reminder, celebrating })
  }

  private publish(next: XiabanSnapshot): void {
    this.snapshot = next
    for (const listener of [...this.listeners]) listener()
  }

  private async ensureNotificationPermission(): Promise<void> {
    try {
      if (typeof Notification === 'undefined') return
      if (Notification.permission === 'default') await Notification.requestPermission()
    } catch { /* 浏览器策略限制 */ }
  }

  private notify(title: string, body: string): void {
    if (!this.notificationsWanted) return
    try {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification(title, { body })
      }
    } catch { /* 忽略 */ }
  }
}
