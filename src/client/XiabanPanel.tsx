/**
 * 详细面板：按六种状态分支展示（实施方案 §3、§6-§11）。
 * 最后 1 分钟切换为"准备跑路"版式；最后 10 秒显示巨型秒数。
 */
import type { XiabanViewModel } from '../types.ts'
import { formatCountdown, formatHoursMinutes, splitDuration } from '../core/time.ts'
import { stateGlyph } from './XiabanChip.tsx'
import { ProgressBar } from './ProgressBar.tsx'

function sceneTitle(vm: XiabanViewModel): string {
  switch (vm.scene) {
    case 'before-work': return '☕ 距离上班还有'
    case 'morning': return '🐂 今日生存进度'
    case 'lunch': return '🍚 午休中'
    case 'afternoon': return '🐟 下午场'
    case 'one-hour-left': return '👀 最后一个小时'
    case 'thirty-minutes-left': return '🏃 三十分钟冲刺'
    case 'ten-minutes-left': return '🚪 最后十分钟'
    case 'one-minute-left': return '🚀 准备跑路'
    case 'off-work': return '✅ 今日工作已结束'
    case 'day-off': return '😎 今天不用上班'
    case 'stand-up': return stateGlyph(vm) + ' 今日生存进度'
  }
}

function countdownCaption(vm: XiabanViewModel): string {
  switch (vm.state) {
    case 'before-work': return '距离上班'
    case 'lunch': return '距离继续上班'
    case 'off-work': return '已经下班'
    case 'day-off': return ''
    default: return '距离下班'
  }
}

export interface XiabanPanelProps {
  vm: XiabanViewModel
  showSeconds: boolean
  onClose: () => void
}

export function XiabanPanel({ vm, showSeconds, onClose }: XiabanPanelProps) {
  const percent = Math.round(vm.progress * 100)
  const isWorking = vm.state === 'working-morning' || vm.state === 'working-afternoon'
  const lastMinute = isWorking && vm.remainingMs <= 60_000
  const lastTenSeconds = isWorking && vm.remainingMs <= 10_000

  // 最后 10 秒：巨型秒数
  if (lastTenSeconds) {
    const seconds = splitDuration(vm.remainingMs).s
    return (
      <div className='xb-panel'>
        <div className='xb-panel-head'>
          <span>{sceneTitle(vm)}</span>
          <button className='xb-panel-close' onClick={onClose}>✕</button>
        </div>
        <div className='xb-run'>
          <hr className='xb-run-rule' />
          <div className='xb-giant'>{seconds}</div>
          <div className='xb-run-label'>准备跑路</div>
          <hr className='xb-run-rule' />
        </div>
      </div>
    )
  }

  // 最后 1 分钟：跑路版式
  if (lastMinute) {
    return (
      <div className='xb-panel'>
        <div className='xb-panel-head'>
          <span>{sceneTitle(vm)}</span>
          <button className='xb-panel-close' onClick={onClose}>✕</button>
        </div>
        <div className='xb-run'>
          <hr className='xb-run-rule' />
          <div className='xb-big'>{formatCountdown(vm.remainingMs)}</div>
          <div className='xb-run-label'>准备跑路</div>
          <hr className='xb-run-rule' />
        </div>
        {vm.message !== '' && <div className='xb-message'>{vm.message}</div>}
      </div>
    )
  }

  const countdownText = vm.state === 'off-work' && !showSeconds
    ? formatCountdown(vm.remainingMs).slice(0, 5)
    : formatCountdown(vm.remainingMs)

  return (
    <div className='xb-panel'>
      <div className='xb-panel-head'>
        <span>{sceneTitle(vm)}</span>
        <button className='xb-panel-close' onClick={onClose}>✕</button>
      </div>

      {!vm.configValid && (
        <div className='xb-settings-error' role='alert'>时间表配置有误，请在插件设置中检查上下班与午休时间。</div>
      )}

      {countdownCaption(vm) !== '' && <div className='xb-caption'>{countdownCaption(vm)}</div>}
      {vm.state !== 'day-off' && <div className='xb-big'>{countdownText}</div>}

      {(isWorking || vm.state === 'off-work' || vm.state === 'lunch') && (
        <div className='xb-bar-block'>
          <div className='xb-bar-label'>
            <span>今日生存进度</span>
            <span>{percent}%</span>
          </div>
          <ProgressBar percent={percent} label='今日生存进度' />
        </div>
      )}

      <dl className='xb-rows'>
        {isWorking && (
          <>
            <dt>已工作</dt><dd>{formatHoursMinutes(vm.workedMs)}</dd>
            <dt>剩余</dt><dd>{formatHoursMinutes(vm.remainingMs)}</dd>
          </>
        )}
        {vm.state === 'lunch' && (
          <>
            <dt>上午已工作</dt><dd>{formatHoursMinutes(vm.workedMs)}</dd>
          </>
        )}
        {vm.nextReminderMs !== undefined && (
          <>
            <dt>下一次起来走走</dt><dd>{Math.max(1, Math.ceil(vm.nextReminderMs / 60_000))} min</dd>
          </>
        )}
        {vm.state === 'day-off' && (
          <>
            <dt>安排</dt><dd>无</dd>
          </>
        )}
      </dl>

      {vm.message !== '' && <div className='xb-message'>{vm.message}</div>}
    </div>
  )
}