// src/index.ts
import { settingsNamespace } from "@deepseek-ai/dsh-settings";

// src/config/schema.ts
import z from "@deepseek-ai/schemastery";

// src/namespace.ts
var XIABAN_SETTINGS_NAMESPACE = "xiaban";

// src/types.ts
var MESSAGE_STYLES = ["normal", "cow", "crazy"];

// src/config/schema.ts
var XiabanSettingsSchema = z.object({
  /** 上班时间，"HH:MM"。 */
  workStart: z.string().default("09:00"),
  /** 午休开始，"HH:MM"。 */
  lunchStart: z.string().default("12:00"),
  /** 午休结束，"HH:MM"。 */
  lunchEnd: z.string().default("13:30"),
  /** 下班时间，"HH:MM"。 */
  workEnd: z.string().default("18:00"),
  /** 工作日，JS Date.getDay() 约定（1=周一 … 5=周五）。 */
  workdays: z.array(z.number()).default([1, 2, 3, 4, 5]),
  /** 是否启用久坐提醒。 */
  reminderEnabled: z.boolean().default(true),
  /** 每累计多少个有效工作分钟提醒一次，最小 15。 */
  reminderIntervalMinutes: z.number().step(1).min(15).default(60),
  /** 倒计时是否显示秒。 */
  showSeconds: z.boolean().default(true),
  /** 文案风格：normal 正常 / cow 牛马 / crazy 发疯。取值由 MESSAGE_STYLES 单点驱动。 */
  messageStyle: z.union(MESSAGE_STYLES).default("cow"),
  /** 浏览器系统通知（用户主动开启，默认关）。 */
  browserNotifications: z.boolean().default(false)
});

// src/index.ts
var name = "workbuddy";
var inject = ["settings"];
var Config = XiabanSettingsSchema;
function apply(ctx, config) {
  ctx.settings.register(settingsNamespace(XIABAN_SETTINGS_NAMESPACE), XiabanSettingsSchema, {
    // config 是 cordis.yml 组合层子集，形状与 schema 输出（wire section）一致。
    base: config
  });
}
export {
  Config,
  apply,
  inject,
  name
};
//# sourceMappingURL=index.js.map
