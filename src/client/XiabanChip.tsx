/**
 * 侧栏底部的紧凑入口（sidebar.footer.action 槽位）。
 * 展开：左侧鱼进度 + 右侧场景文案跑马灯；收起：仅迷你鱼按钮。
 * 点击任意形态打开详细面板。
 * 展示文案镜像 Controller 单一来源：提醒文案优先，其次 vm.message。
 */
import type { XiabanViewModel } from '../types.ts'
import { formatCountdown } from '../core/time.ts'
import { useXiaban } from './useXiaban.ts'
import { MessageTicker } from './MessageTicker.tsx'
import type { XiabanController } from './controller.ts'
import { fishProgressPercent, resolveDisplayMessage } from './layout-compat.ts'

/** 紧凑时间：02:58:14（showSeconds 关闭时 02:58）。 */
export function compactCountdown(ms: number, showSeconds: boolean): string {
  const full = formatCountdown(ms).replace(/ : /g, ':')
  return showSeconds ? full : full.slice(0, 5)
}

export function stateGlyph(vm: XiabanViewModel): string {
  switch (vm.state) {
    case 'before-work': return '☕'
    case 'working-morning': return '🐂'
    case 'working-afternoon': return '🐟'
    case 'lunch': return '🍚'
    case 'off-work': return '🎉'
    case 'day-off': return '😎'
  }
}

function chipLabel(vm: XiabanViewModel, showSeconds: boolean): string {
  const time = compactCountdown(vm.remainingMs, showSeconds)
  switch (vm.state) {
    case 'before-work': return time + ' 后上班'
    case 'working-morning':
    case 'working-afternoon': return time + ' 后下班'
    case 'lunch': return time + ' 后继续'
    case 'off-work': return '已下班'
    case 'day-off': return '今天不上班'
  }
}

export interface XiabanChipProps {
  /** sidebar 是否处于展开态（56px 窄轨时为 false）。 */
  wide?: boolean
  controller: XiabanController
}

export function XiabanChip({ wide, controller }: XiabanChipProps) {
  const snap = useXiaban(controller)
  const vm = snap.vm
  const message = resolveDisplayMessage(snap.reminder, vm.message)
  const status = chipLabel(vm, snap.showSeconds)
  const label = message === '' ? status : status + '，' + message
  const open = () => controller.togglePanel()

  if (wide !== true) {
    return (
      <button
        className='xb-chip-rail xb-chip-compact'
        data-xiaban-trigger
        aria-label={label}
        title={label}
        onClick={open}
      >
        <span className='xb-minifish' aria-hidden='true'>🐟</span>
      </button>
    )
  }

  const percent = fishProgressPercent(vm.progress)
  return (
    <button className='xb-chip' data-xiaban-trigger aria-label={label} title={label} onClick={open}>
      <span
        className='xb-fish-zone'
        role='progressbar'
        aria-label='今日生存进度'
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span className='xb-fish-track'>
          <span className='xb-fish-fill' style={{ width: percent + '%' }}>
            <span className='xb-fish' aria-hidden='true'>🐟</span>
          </span>
        </span>
      </span>
      {message !== '' && (
        <span className='xb-ticker-zone'>
          <MessageTicker message={message} />
        </span>
      )}
      <span className='xb-minifish xb-minifish-fallback' aria-hidden='true'>🐟</span>
    </button>
  )
}
