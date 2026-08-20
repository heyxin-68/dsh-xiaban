import type { XiabanConfig } from '../types.ts'

/** V0.1 默认配置：09:00-18:00，午休 12:00-13:30，周一到周五。 */
export const DEFAULT_CONFIG: XiabanConfig = {
  schedule: {
    workStart: '09:00',
    lunchStart: '12:00',
    lunchEnd: '13:30',
    workEnd: '18:00',
    workdays: [1, 2, 3, 4, 5],
  },
  reminder: {
    enabled: true,
    intervalMinutes: 60,
  },
  countdown: {
    showSeconds: true,
  },
  messageStyle: 'cow',
}

/** 深拷贝默认配置，避免调用方修改常量。 */
export function cloneDefaultConfig(): XiabanConfig {
  return {
    schedule: { ...DEFAULT_CONFIG.schedule, workdays: [...DEFAULT_CONFIG.schedule.workdays] },
    reminder: { ...DEFAULT_CONFIG.reminder },
    countdown: { ...DEFAULT_CONFIG.countdown },
    messageStyle: DEFAULT_CONFIG.messageStyle,
  }
}
