import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as layoutCompat from '../src/client/layout-compat.ts'

interface CompatEvent {
  target?: unknown
  key?: string
}

type CompatListener = (event: CompatEvent) => void

class FakeEventTarget {
  private listeners = new Map<string, Set<CompatListener>>()

  addEventListener(type: string, listener: CompatListener): void {
    const listeners = this.listeners.get(type) ?? new Set<CompatListener>()
    listeners.add(listener)
    this.listeners.set(type, listeners)
  }

  removeEventListener(type: string, listener: CompatListener): void {
    this.listeners.get(type)?.delete(listener)
  }

  emit(type: string, event: CompatEvent): void {
    for (const listener of this.listeners.get(type) ?? []) listener(event)
  }
}

type BindPanelDismissal = (target: FakeEventTarget, onDismiss: () => void) => () => void

function getPanelDismissalBinder(): BindPanelDismissal {
  const binder = (layoutCompat as typeof layoutCompat & { bindPanelDismissal?: BindPanelDismissal }).bindPanelDismissal
  assert.equal(typeof binder, 'function')
  return binder
}

test('提醒文案优先于场景文案，提醒关闭后恢复场景文案', () => {
  assert.equal(layoutCompat.resolveDisplayMessage({ message: '起来走两分钟。' }, '自由正在接近。'), '起来走两分钟。')
  assert.equal(layoutCompat.resolveDisplayMessage(null, '自由正在接近。'), '自由正在接近。')
  assert.equal(layoutCompat.resolveDisplayMessage(null, ''), '')
})

test('展开/收起不再由 footer 注册数量驱动', () => {
  assert.equal('resolveSidebarChipMode' in layoutCompat, false)
  assert.equal('getSidebarFooterEntryCount' in layoutCompat, false)
})

test('鱼进度位置转换为 0..100 的整数百分比', () => {
  assert.equal(layoutCompat.fishProgressPercent(-0.1), 0)
  assert.equal(layoutCompat.fishProgressPercent(0), 0)
  assert.equal(layoutCompat.fishProgressPercent(0.426), 43)
  assert.equal(layoutCompat.fishProgressPercent(1), 100)
  assert.equal(layoutCompat.fishProgressPercent(1.2), 100)
  assert.equal(layoutCompat.fishProgressPercent(Number.NaN), 0)
})

test('面板内和自身触发器的 pointerdown 不关闭，外部 pointerdown 关闭', () => {
  const target = new FakeEventTarget()
  let dismissCount = 0
  getPanelDismissalBinder()(target, () => { dismissCount += 1 })

  target.emit('pointerdown', {
    target: { closest: (selector: string) => selector.includes('[data-xiaban-panel-boundary]') ? {} : null },
  })
  target.emit('pointerdown', {
    target: { closest: (selector: string) => selector.includes('[data-xiaban-trigger]') ? {} : null },
  })
  assert.equal(dismissCount, 0)

  target.emit('pointerdown', { target: { closest: () => null } })
  assert.equal(dismissCount, 1)
})

test('Escape 关闭面板，其他按键不关闭', () => {
  const target = new FakeEventTarget()
  let dismissCount = 0
  getPanelDismissalBinder()(target, () => { dismissCount += 1 })

  target.emit('keydown', { key: 'Enter' })
  assert.equal(dismissCount, 0)
  target.emit('keydown', { key: 'Escape' })
  assert.equal(dismissCount, 1)
})

test('面板卸载后外部点击与 Escape 不再触发关闭', () => {
  const target = new FakeEventTarget()
  let dismissCount = 0
  const cleanup = getPanelDismissalBinder()(target, () => { dismissCount += 1 })
  cleanup()

  target.emit('pointerdown', { target: { closest: () => null } })
  target.emit('keydown', { key: 'Escape' })
  assert.equal(dismissCount, 0)
})
