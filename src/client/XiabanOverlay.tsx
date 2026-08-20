/**
 * 全局浮层（shell.overlay 槽位）：详细面板 + 久坐提醒卡 + 下班庆祝。
 * shell.overlay 本身是 click-through 的，各卡片自己恢复 pointer-events。
 */
import { useEffect, useMemo } from 'react'
import { useXiaban } from './useXiaban.ts'
import { XiabanPanel } from './XiabanPanel.tsx'
import { ProgressBar } from './ProgressBar.tsx'
import type { XiabanController, ReminderSurface } from './controller.ts'
import { bindPanelDismissal } from './layout-compat.ts'
import { REMINDER_TITLE } from '../core/reminder.ts'

const CONFETTI = ['🎉', '✨', '🎊', '🎈', '⭐']

interface ConfettiPiece {
  left: number
  delay: number
  duration: number
  emoji: string
}

/** 下班庆祝：3～5 秒的 CSS 动画，不用图片资源。 */
function Celebration({ message }: { message: string }) {
  const pieces = useMemo<ConfettiPiece[]>(() => {
    const list: ConfettiPiece[] = []
    for (let i = 0; i < 22; i += 1) {
      list.push({
        left: Math.random() * 100,
        delay: Math.random() * 1.6,
        duration: 2.2 + Math.random() * 1.8,
        emoji: CONFETTI[i % CONFETTI.length],
      })
    }
    return list
  }, [])

  return (
    <div className='xb-celebrate'>
      {pieces.map((piece, index) => (
        <span
          key={index}
          className='xb-confetti-piece'
          style={{
            left: piece.left + '%',
            animationDelay: piece.delay + 's',
            animationDuration: piece.duration + 's',
          }}
        >
          {piece.emoji}
        </span>
      ))}
      <div>🎉🎉🎉🎉🎉🎉🎉🎉</div>
      <div className='xb-celebrate-title'>下 班 ！</div>
      {/* 副文案走 messages 随机抽取（off-work 场景），空时兜底固定文案 */}
      <div className='xb-celebrate-sub'>{message !== '' ? message : '你今天已经失去了继续工作的权限。'}</div>
      <div className='xb-celebrate-bar'>
        <ProgressBar percent={100} label='今日生存进度' />
      </div>
    </div>
  )
}

/** 久坐提醒卡：只有 [知道了]，不提供稍后/关闭（方案 §13）。 */
function ReminderCard({ reminder, onDone }: { reminder: ReminderSurface; onDone: () => void }) {
  return (
    <div className='xb-reminder'>
      <div className='xb-reminder-title'>{REMINDER_TITLE}</div>
      <div className='xb-reminder-body'>{reminder.message !== '' ? reminder.message : '起来走两分钟。顺便喝口水。'}</div>
      <button className='xb-btn' onClick={onDone}>知道了</button>
    </div>
  )
}

export interface XiabanOverlayProps {
  controller: XiabanController
}

export function XiabanOverlay({ controller }: XiabanOverlayProps) {
  const snap = useXiaban(controller)
  useEffect(() => {
    if (!snap.panelOpen || typeof document === 'undefined') return
    return bindPanelDismissal(document, () => controller.togglePanel(false))
  }, [controller, snap.panelOpen])

  const empty = !snap.panelOpen && snap.reminder === null && !snap.celebrating
  if (empty) return null
  return (
    <div className='xb-overlay-root'>
      {snap.celebrating && <Celebration message={snap.vm.message} />}
      {snap.reminder !== null && (
        <ReminderCard reminder={snap.reminder} onDone={() => controller.dismissReminder()} />
      )}
      {snap.panelOpen && (
        <div className='xb-panel-boundary' data-xiaban-panel-boundary>
          <XiabanPanel
            vm={snap.vm}
            showSeconds={snap.showSeconds}
            onClose={() => controller.togglePanel(false)}
          />
        </div>
      )}
    </div>
  )
}
