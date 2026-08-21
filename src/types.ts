/**
 * dsh-workbuddy 核心类型定义。
 * 核心层（src/core、src/config）不依赖 React、不依赖 DSH，只依赖本文件。
 */

/** 一天中的六种工作状态。 */
export type WorkState =
  | 'before-work'       // 上班前
  | 'working-morning'   // 上午工作中
  | 'lunch'             // 午休
  | 'working-afternoon' // 下午工作中
  | 'off-work'          // 已下班
  | 'day-off'           // 非工作日

/** 文案风格。 */
export type MessageStyle = 'normal' | 'cow' | 'crazy'

/** 全部文案风格取值（唯一来源；schema union 与各处校验都引用它）。 */
export const MESSAGE_STYLES = ['normal', 'cow', 'crazy'] as const satisfies readonly MessageStyle[]

/** 文案场景。 */
export type MessageScene =
  | 'morning'
  | 'lunch'
  | 'afternoon'
  | 'one-hour-left'
  | 'thirty-minutes-left'
  | 'ten-minutes-left'
  | 'one-minute-left'
  | 'stand-up'
  | 'off-work'
  | 'before-work'
  | 'day-off'

/** "HH:MM" 24 小时制时间点。 */
export type ClockTime = string

/**
 * 插件配置。
 *
 * schedule.workdays 使用 JS Date.getDay() 约定：
 * 0 = 周日，1 = 周一 …… 6 = 周六。默认 [1,2,3,4,5]。
 */
export interface XiabanConfig {
  schedule: {
    workStart: ClockTime
    lunchStart: ClockTime
    lunchEnd: ClockTime
    workEnd: ClockTime
    workdays: number[]
  }

  reminder: {
    enabled: boolean
    /** 每累计多少个有效工作分钟提醒一次，最小 15。 */
    intervalMinutes: number
  }

  countdown: {
    showSeconds: boolean
  }

  messageStyle: MessageStyle
}

/** 配置校验错误。 */
export interface ConfigIssue {
  /** 出错字段路径，如 schedule.lunchEnd。 */
  path: string
  /** 可直接展示给用户的中文错误信息。 */
  message: string
}

/**
 * 展示层使用的视图模型。
 * React 组件只消费它，不做任何时间判断。
 */
export interface XiabanViewModel {
  /** 时间表配置是否可用。false 时 UI 应提示检查设置，而不是假装已下班。 */
  configValid: boolean
  state: WorkState
  /** 距离下一个阶段切换的毫秒数（下班倒计时 / 上班倒计时 / 午休结束倒计时）。 */
  remainingMs: number
  /** 今日工作进度 0..1（已扣除午休）。 */
  progress: number
  /** 今日已累计有效工作毫秒数。 */
  workedMs: number
  /** 距离下一次久坐提醒的毫秒数；无提醒时为 undefined。 */
  nextReminderMs?: number
  /** 当前场景的随机文案。 */
  message: string
  /** 当前场景（用于 UI 分支与测试）。 */
  scene: MessageScene
}
