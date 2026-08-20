/**
 * 宿主侧：settings 命名空间与 schema。
 *
 * 设置采用扁平字段，浏览器端可以逐字段写入（scope.set(field, value)），
 * 设置界面也能独立标记/还原每个字段的"用户覆盖"状态。
 * 跨日班次、节假日、多班次等不在 V0.1 范围内（见实施方案 §18/§30）。
 */
import z from '@deepseek-ai/schemastery'
import { XIABAN_SETTINGS_NAMESPACE } from '../namespace.ts'
import { MESSAGE_STYLES } from '../types.ts'

export { XIABAN_SETTINGS_NAMESPACE }

/** xiaban 命名空间的 section schema。 */
export const XiabanSettingsSchema = z.object({
  /** 上班时间，"HH:MM"。 */
  workStart: z.string().default('09:00'),
  /** 午休开始，"HH:MM"。 */
  lunchStart: z.string().default('12:00'),
  /** 午休结束，"HH:MM"。 */
  lunchEnd: z.string().default('13:30'),
  /** 下班时间，"HH:MM"。 */
  workEnd: z.string().default('18:00'),
  /** 工作日，JS Date.getDay() 约定（1=周一 … 5=周五）。 */
  workdays: z.array(z.number()).default([1, 2, 3, 4, 5]),
  /** 是否启用久坐提醒。 */
  reminderEnabled: z.boolean().default(true),
  /** 每累计多少个有效工作分钟提醒一次，最小 15。 */
  reminderIntervalMinutes: z.number().step(1).min(15).default(60),
  /** 倒计时是否显示秒。 */
  showSeconds: z.boolean().default(true),
  /** 文案风格：normal 正常 / cow 牛马 / crazy 发疯。取值由 MESSAGE_STYLES 单点驱动。 */
  messageStyle: z.union(MESSAGE_STYLES).default('cow'),
  /** 浏览器系统通知（用户主动开启，默认关）。 */
  browserNotifications: z.boolean().default(false),
})