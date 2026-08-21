/**
 * dsh-workbuddy 宿主插件（Node 半侧）。
 *
 * 宿主侧只做一件事：把 xiaban 设置命名空间注册进 ctx.settings。
 * 时间计算、倒计时、提醒与动画全部在浏览器半侧（./client）。
 */
import { settingsNamespace } from '@deepseek-ai/dsh-settings'
import type { SettingsProvider } from '@deepseek-ai/dsh-settings'
import { XIABAN_SETTINGS_NAMESPACE, XiabanSettingsSchema } from './config/schema.ts'

export const name = 'workbuddy'

/** 等待 settings 提供者挂载（dsh-settings-file 由 dsh-base 提供）。 */
export const inject = ['settings']

/** loader 条目配置：与 schema 同形，允许在 cordis.yml 里预置组合层。 */
export const Config = XiabanSettingsSchema

export function apply(ctx: { settings: SettingsProvider }, config: unknown) {
  ctx.settings.register(settingsNamespace(XIABAN_SETTINGS_NAMESPACE), XiabanSettingsSchema, {
    // config 是 cordis.yml 组合层子集，形状与 schema 输出（wire section）一致。
    base: config as object | undefined,
  })
}