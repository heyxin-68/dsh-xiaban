/**
 * dsh-workbuddy 浏览器半侧入口。
 *
 * 注册三处：
 * 1. sidebar.footer.action —— 侧栏底部倒计时 chip（点击展开面板）；
 * 2. shell.overlay —— 详细面板 / 久坐提醒 / 下班庆祝（全局浮层）；
 * 3. settings.plugin.item（key = xiaban）—— Plugins 设置页里的设置卡片。
 *
 * 只使用 DSH 提供的 Client Module / UI Slot 扩展，不触碰官方 DOM。
 */
import { XiabanController } from './controller.ts'
import type { XiabanClientCtx } from './host.ts'
import { XIABAN_CSS } from './styles.ts'
import { XiabanChip } from './XiabanChip.tsx'
import { XiabanOverlay } from './XiabanOverlay.tsx'
import { XiabanSettingsCard } from './XiabanSettingsCard.tsx'
import { XIABAN_SETTINGS_NAMESPACE } from '../namespace.ts'

// CSS 必须在 factory 物化时注入（bundle 加载本身没有副作用窗口）
const CSS_TAG_ID = 'dsh-workbuddy/xiaban.css'
if (typeof document !== 'undefined' && document.querySelector('style[data-plugin-css=' + JSON.stringify(CSS_TAG_ID) + ']') === null) {
  const tag = document.createElement('style')
  tag.dataset.plugin = 'dsh-workbuddy'
  tag.dataset.pluginCss = CSS_TAG_ID
  tag.textContent = XIABAN_CSS
  document.head.appendChild(tag)
}

/**
 * slots：UI 槽位注册。
 * settingsScope：绑定 xiaban 命名空间（实现位于 ui-settings，服务代理按调用方 ctx 解析传输层）。
 * connection / remote：settingsScope.bind 在调用方 ctx 上解析传输与失效事件。
 */
export const inject = ['slots', 'connection', 'remote', 'settingsScope']

export function apply(ctx: XiabanClientCtx) {
  const scope = ctx.settingsScope.bind({ namespace: XIABAN_SETTINGS_NAMESPACE })
  // settings.mutate 的传输面：设置卡用它做原子批量写入（与 scope 内部同源）
  const api = ctx.get('connection').api
  const controller = new XiabanController(ctx, scope)
  ctx.effect(() => () => controller.dispose(), 'xiaban: controller lifecycle')

  ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
    name: 'sidebar.footer.action',
    id: 'xiaban',
    order: 100,
    inject: () => ({
      controller,
    }),
  }, XiabanChip))

  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'xiaban',
    order: 100,
    inject: () => ({ controller }),
  }, XiabanOverlay))

  ctx.slots.inject('settings.plugin.item', () => ctx.slots.register({
    name: 'settings.plugin.item',
    key: XIABAN_SETTINGS_NAMESPACE,
    inject: () => ({ scope, api }),
  }, XiabanSettingsCard))
}
