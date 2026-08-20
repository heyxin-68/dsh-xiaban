/** 将 view model 的 0..1 进度转换为可安全渲染的位置百分比。 */
export function fishProgressPercent(progress: number): number {
  if (!Number.isFinite(progress)) return 0
  return Math.round(Math.max(0, Math.min(1, progress)) * 100)
}

/** 侧栏展示文案：久坐提醒文案优先，其次 ViewModel 场景文案；皆无则空串。 */
export function resolveDisplayMessage(reminder: { message: string } | null, vmMessage: string): string {
  return reminder?.message || vmMessage
}

const XIABAN_OWNED_TARGETS = '[data-xiaban-trigger], [data-xiaban-panel-boundary]'

interface ClosestTarget {
  closest: (selector: string) => unknown
}

function hasClosest(target: unknown): target is ClosestTarget {
  if (typeof target !== 'object' || target === null || !('closest' in target)) return false
  return typeof target.closest === 'function'
}

function isXiabanOwnedTarget(target: unknown): boolean {
  return hasClosest(target) && target.closest(XIABAN_OWNED_TARGETS) !== null
}

/**
 * 详细面板打开期间的协作关闭规则。
 * 只识别本插件标记：其他插件的触发器属于“外部”，会让当前面板先关闭。
 */
export function bindPanelDismissal(target: EventTarget, onDismiss: () => void): () => void {
  const onPointerDown = (event: Event): void => {
    if (!isXiabanOwnedTarget(event.target)) onDismiss()
  }
  const onKeyDown = (event: Event): void => {
    if ('key' in event && event.key === 'Escape') onDismiss()
  }

  target.addEventListener('pointerdown', onPointerDown, true)
  target.addEventListener('keydown', onKeyDown)
  return () => {
    target.removeEventListener('pointerdown', onPointerDown, true)
    target.removeEventListener('keydown', onKeyDown)
  }
}
