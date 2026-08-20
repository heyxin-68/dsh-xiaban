/**
 * React 与控制器之间的唯一桥梁。
 * 组件通过这个 hook 读取快照，不直接订阅任何东西。
 */
import { useSyncExternalStore } from 'react'
import type { XiabanController, XiabanSnapshot } from './controller.ts'

export function useXiaban(controller: XiabanController): XiabanSnapshot {
  return useSyncExternalStore(controller.subscribe, controller.getSnapshot)
}