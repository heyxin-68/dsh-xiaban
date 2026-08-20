/**
 * ViewModel 装配：Time Engine → ViewModel。
 *
 * React 只消费 XiabanViewModel，不做任何时间判断。
 */
import type { MessageScene, WorkState, XiabanConfig, XiabanViewModel } from '../types.ts'
import { getDayBoundaries, getRemainingTime, getWorkProgress, getWorkState, getWorkedMs } from './time.ts'
import { getNextReminderMs } from './reminder.ts'

/** 特殊阶段的剩余阈值（毫秒）。 */
export const PHASE_ONE_HOUR_MS = 60 * 60_000
export const PHASE_THIRTY_MIN_MS = 30 * 60_000
export const PHASE_TEN_MIN_MS = 10 * 60_000
export const PHASE_ONE_MIN_MS = 60_000

/**
 * 依据状态与剩余时间选择文案场景。
 * 工作中的最后阶段按剩余时间覆盖 morning/afternoon。
 */
export function pickScene(state: WorkState, remainingMs: number): MessageScene {
  switch (state) {
    case 'day-off': return 'day-off'
    case 'before-work': return 'before-work'
    case 'lunch': return 'lunch'
    case 'off-work': return 'off-work'
    case 'working-morning':
    case 'working-afternoon':
      if (remainingMs <= PHASE_ONE_MIN_MS) return 'one-minute-left'
      if (remainingMs <= PHASE_TEN_MIN_MS) return 'ten-minutes-left'
      if (remainingMs <= PHASE_THIRTY_MIN_MS) return 'thirty-minutes-left'
      if (remainingMs <= PHASE_ONE_HOUR_MS) return 'one-hour-left'
      return state === 'working-morning' ? 'morning' : 'afternoon'
  }
}

/**
 * 组装一帧视图模型。
 *
 * @param now - 当前时刻（每次 tick 重新取 Date，绝不递减）。
 * @param config - 当前生效配置。
 * @param message - 当前场景文案（场景变化时由控制器重新抽取）。
 */
export function buildViewModel(now: Date, config: XiabanConfig, message: string): XiabanViewModel {
  const state = getWorkState(now, config)
  const remaining = getRemainingTime(now, config)
  const progress = getWorkProgress(now, config)
  const scene = pickScene(state, remaining.ms)
  const showReminder = state === 'working-morning' || state === 'working-afternoon' || state === 'lunch'
  const b = getDayBoundaries(now, config)
  const configValid = b !== undefined
    && b.workStart.getTime() < b.lunchStart.getTime()
    && b.lunchStart.getTime() < b.lunchEnd.getTime()
    && b.lunchEnd.getTime() < b.workEnd.getTime()
  return {
    configValid,
    state,
    remainingMs: remaining.ms,
    progress,
    workedMs: getWorkedMs(now, config),
    nextReminderMs: showReminder ? getNextReminderMs(now, config) : undefined,
    message,
    scene,
  }
}
