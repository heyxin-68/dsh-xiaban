/**
 * 保存管线（纯函数，可单测）：
 *
 * - diffSaveOps：草稿与宿主已解析值的差异 → 一次 settings.mutate 的 ops。
 *   多字段一次调用提交，宿主端单队列单持久化，天然原子，
 *   不再逐字段 await、杜绝部分成功。
 * - interpretMutateResponse：把 typert 响应信封翻译成明确结果。
 *   scope.set 的失败是静默的（拒绝时只回读不抛错），所以这里直接
 *   消费 mutate 的原始响应：成功、拒绝、revision 冲突、传输异常各有明确结论，
 *   不靠"写完立刻读快照猜结果"。
 */
import type { XiabanWireSection } from '../config/wire.ts'

/** settings.mutate 的单条路径编辑（与宿主 settingsPathOpSchema 同形）。 */
export interface SaveOp {
  op: 'set'
  path: [string]
  value: unknown
}

export interface SettingsEditorState {
  draft: XiabanWireSection
  base: XiabanWireSection
  revision: number | undefined
}

/** 本地无草稿时接收外部快照；有草稿时保留原基线与 revision，让保存触发冲突。 */
export function reconcileEditorState(
  current: SettingsEditorState,
  value: XiabanWireSection,
  revision: number | undefined,
): SettingsEditorState {
  if (diffSaveOps(current.draft, current.base).length === 0) {
    return { draft: value, base: value, revision }
  }
  if (diffSaveOps(current.base, value).length === 0) {
    return { ...current, revision: revision ?? current.revision }
  }
  return current
}

/** 保存成功只确认本次提交快照；请求期间产生的新草稿继续保持未保存。 */
export function completeEditorSave(
  current: SettingsEditorState,
  submitted: XiabanWireSection,
): SettingsEditorState {
  return { ...current, base: submitted }
}

/** 计算需要写入的 ops；无差异返回空数组。 */
export function diffSaveOps(draft: XiabanWireSection, value: XiabanWireSection): SaveOp[] {
  const ops: SaveOp[] = []
  for (const field of Object.keys(draft) as Array<keyof XiabanWireSection>) {
    if (JSON.stringify(draft[field]) !== JSON.stringify(value[field])) {
      ops.push({ op: 'set', path: [field as string], value: draft[field] })
    }
  }
  return ops
}

export type SaveOutcome =
  | { kind: 'ok' }
  /** 其他端在保存前改过设置（revision 冲突）：需要用户基于最新值重试。 */
  | { kind: 'conflict'; reason: string }
  /** 宿主明确拒绝写入。 */
  | { kind: 'rejected'; reason: string }
  /** 传输层/响应形状异常。 */
  | { kind: 'error'; reason: string }

/** 把 typert server-response 信封翻译成 SaveOutcome；任何非明确成功都不报 ok。 */
export function interpretMutateResponse(response: unknown): SaveOutcome {
  if (typeof response !== 'object' || response === null) {
    return { kind: 'error', reason: '设置服务没有返回有效响应。' }
  }
  const envelope = response as {
    result?: { ok?: unknown; value?: unknown }
    error?: unknown
  }
  if (envelope.result && envelope.result.ok === true) return { kind: 'ok' }

  if (envelope.error !== undefined) {
    const message = errorText(envelope.error)
    // 优先匹配结构化错误码（宿主 SettingsConflictError.code = 'SETTINGS_CONFLICT'），
    // 文本正则是兜底：错误消息文案改变不至于漏判冲突
    if (errorCode(envelope.error) === 'SETTINGS_CONFLICT'
      || /revision/i.test(message) || /SettingsConflictError/i.test(message)) {
      return { kind: 'conflict', reason: message }
    }
    return { kind: 'rejected', reason: message }
  }
  if (envelope.result && envelope.result.ok === false) {
    return { kind: 'rejected', reason: '宿主拒绝了这次写入。' }
  }
  return { kind: 'error', reason: '设置服务返回了无法识别的响应。' }
}

function errorText(error: unknown): string {
  if (typeof error === 'string') return error
  if (typeof error === 'object' && error !== null) {
    const e = error as { message?: unknown }
    if (typeof e.message === 'string' && e.message.length > 0) return e.message
  }
  return String(error)
}

function errorCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null) {
    const code = (error as { code?: unknown }).code
    if (typeof code === 'string') return code
  }
  return undefined
}
