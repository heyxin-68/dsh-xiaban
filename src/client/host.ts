/**
 * DSH 宿主注入面的最小结构化类型。
 *
 * 宿主没有导出浏览器半侧（settingsScope / connection / slots）的公共类型，
 * 这里按插件实际用到的形状声明结构接口。宿主日后导出公共类型时，
 * 用官方类型整文件替换。
 */

/** settingsScope 快照（宿主 settings 客户端代理的形状）。 */
export interface SettingsSnapshot {
  status: 'loading' | 'ready' | 'unavailable'
  /** ready 时的已解析命名空间值。 */
  value?: unknown
  /** 设置文档是否可写。 */
  writable?: boolean
  /** 用户层的单调修订号；写入时作为 expectedRevision 回传。 */
  revision?: number
}

/** ctx.settingsScope.bind(...) 返回的命名空间客户端。 */
export interface SettingsClientScope {
  subscribe(listener: () => void): () => void
  getSnapshot(): SettingsSnapshot
}

/** connection.api：settings.mutate 的传输面。 */
export interface ConnectionApi {
  settings: {
    mutate(request: unknown): Promise<unknown>
  }
}

/** 浏览器半侧插件 apply(ctx) 用到的宿主能力。 */
export interface XiabanClientCtx {
  effect(setup: () => (() => void) | void, label?: string): void
  get(name: 'connection'): { api: ConnectionApi }
  settingsScope: {
    bind(options: { namespace: string }): SettingsClientScope
  }
  slots: {
    inject(name: string, factory: () => unknown): void
    register(meta: Record<string, unknown>, component: unknown): unknown
  }
}
