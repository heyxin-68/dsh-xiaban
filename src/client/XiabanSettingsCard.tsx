/**
 * 设置卡片：注册到 settings.plugin.item（key = xiaban 命名空间），
 * 由 Plugins 设置页按"宿主已提供的命名空间"自动分发渲染。
 *
 * 外观与交互对齐官方插件卡（终端 / Agent 循环 / 网页搜索）：
 * 可折叠 li 卡片 —— header 显示名称与说明，带"未保存"角标与旋转箭头，
 * body 内是表单，底部统一 放弃/保存 按钮。
 *
 * 保存管线（见 src/client/save.ts）：
 * - 保存前整体校验，非法时间表显示具体错误，而不是通用"保存失败"；
 * - 差异字段打包成一次 settings.mutate（多 ops 单调用，宿主原子落盘），
 *   不逐字段写，杜绝部分成功；
 * - 直接消费 mutate 响应信封判定成功/拒绝/冲突/异常，
 *   不靠"写完立刻读快照"猜结果；
 * - 成功给出短反馈；失败保留草稿并显示明确原因。
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { ConnectionApi, SettingsClientScope } from './host.ts'
import type { XiabanWireSection } from '../config/wire.ts'
import { validateWireDraft } from '../config/validate.ts'
import { completeEditorSave, diffSaveOps, interpretMutateResponse, reconcileEditorState } from './save.ts'
import { XIABAN_SETTINGS_NAMESPACE } from '../namespace.ts'
import type { MessageStyle } from '../types.ts'

/** 周一到周日的展示顺序（getDay 值）。 */
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]
const DAY_LABELS: Record<number, string> = {
  1: '周一', 2: '周二', 3: '周三', 4: '周四', 5: '周五', 6: '周六', 0: '周日',
}
const STYLE_LABELS: Array<{ value: MessageStyle; label: string }> = [
  { value: 'normal', label: '正常' },
  { value: 'cow', label: '牛马' },
  { value: 'crazy', label: '发疯' },
]

function sameWire(a: XiabanWireSection, b: XiabanWireSection): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

/** 与官方卡片一致的向下箭头（14px outline chevron）。 */
function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={open ? 'xb-card-chevron xb-card-chevron-open' : 'xb-card-chevron'}
      width='14'
      height='14'
      viewBox='0 0 14 14'
      fill='none'
      aria-hidden='true'
    >
      <path d='M2.5 5L7 9.5L11.5 5' stroke='currentColor' strokeWidth='1.4' strokeLinecap='round' strokeLinejoin='round' />
    </svg>
  )
}

export interface XiabanSettingsCardProps {
  /** ctx.settingsScope.bind({ namespace: 'xiaban' }) 的返回值。 */
  scope: SettingsClientScope
  /** connection.api：settings.mutate 的传输面（与 scope 内部同源）。 */
  api: ConnectionApi
}

export function XiabanSettingsCard({ scope, api }: XiabanSettingsCardProps) {
  // useSyncExternalStore 要求两个回调引用稳定，且 scope 方法需带接收者调用
  const subscribe = useCallback((listener: () => void) => scope.subscribe(listener), [scope])
  const getSnapshot = useCallback(() => scope.getSnapshot(), [scope])
  const snap = useSyncExternalStore(subscribe, getSnapshot)
  if (snap.status === 'loading') {
    return <li className='xb-card'><div className='xb-card-body'><p className='xb-card-readonly'>设置加载中…</p></div></li>
  }
  if (snap.status === 'unavailable' || snap.value === undefined) {
    // 与官方卡片一致：命名空间不可用时不留痕迹
    return null
  }
  return <SettingsCard api={api} value={snap.value as XiabanWireSection} writable={snap.writable} revision={snap.revision} />
}

interface SettingsCardProps {
  api: ConnectionApi
  value: XiabanWireSection
  writable: boolean | undefined
  revision: number | undefined
}

function SettingsCard({ api, value, writable, revision }: SettingsCardProps) {
  const [open, setOpen] = useState(false)
  const [editor, setEditor] = useState(() => ({ draft: value, base: value, revision }))
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [failed, setFailed] = useState<string | null>(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const [notice, setNotice] = useState('')
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { draft, base, revision: baseRevision } = editor
  const dirty = !sameWire(draft, base)

  // 外部变化且本地无草稿时同步；有草稿时保留原基线 revision，保存必然走冲突保护。
  useEffect(() => {
    setEditor((current) => reconcileEditorState(current, value, revision))
  }, [revision, value])

  useEffect(() => () => {
    if (flashTimer.current !== null) clearTimeout(flashTimer.current)
  }, [])

  const set = <K extends keyof XiabanWireSection>(field: K, fieldValue: XiabanWireSection[K]) => {
    setEditor((current) => ({
      ...current,
      draft: { ...current.draft, [field]: fieldValue },
    }))
    setErrors([])
    setFailed(null)
    setSavedFlash(false)
  }

  const toggleDay = (day: number) => {
    const days = draft.workdays.includes(day)
      ? draft.workdays.filter((d) => d !== day)
      : [...draft.workdays, day]
    set('workdays', days)
  }

  const save = async () => {
    // 1) 先校验 RAW 草稿：非法值给具体错误，绝不走到写入
    //    （不能用 configFromWire 的容错转换，那会把非法输入掩盖成合法）
    const issues = validateWireDraft(draft)
    if (issues.length > 0) {
      setErrors(issues.map((issue) => issue.message))
      return
    }
    const ops = diffSaveOps(draft, base)
    if (ops.length === 0) return
    if (baseRevision === undefined) {
      setFailed('无法确认当前设置版本，请刷新设置页后重试。')
      return
    }
    const submittedDraft = draft

    setSaving(true)
    setErrors([])
    setFailed(null)
    setSavedFlash(false)
    try {
      // 2) 通知权限必须在用户手势窗口内发起；放到 mutate 的 await 之后
      //    激活可能已失效，请求会被静默拒绝
      if (submittedDraft.browserNotifications && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        await Notification.requestPermission()
      }
      // 3) 多字段一次 mutate：宿主单队列单持久化，原子落盘
      const response = await api.settings.mutate({
        ns: XIABAN_SETTINGS_NAMESPACE,
        ops,
        expectedRevision: baseRevision,
      })
      // 4) 用响应信封判定，不猜
      const outcome = interpretMutateResponse(response)
      if (outcome.kind === 'ok') {
        setEditor((current) => completeEditorSave(current, submittedDraft))
        setSavedFlash(true)
        if (flashTimer.current !== null) clearTimeout(flashTimer.current)
        flashTimer.current = setTimeout(() => setSavedFlash(false), 2000)
        if (submittedDraft.browserNotifications && typeof Notification !== 'undefined' && Notification.permission === 'denied') {
          setNotice('浏览器阻止了通知权限，系统通知不会弹出（页面内提醒不受影响）。')
        }
      } else if (outcome.kind === 'conflict') {
        setFailed('设置刚被其他端修改过（' + outcome.reason + '）。请放弃草稿，基于最新值重新修改。')
      } else {
        setFailed(outcome.reason)
      }
    } catch (error) {
      // 传输层异常：明确反馈，草稿保留
      setFailed('保存请求失败：' + String(error))
    } finally {
      setSaving(false)
    }
  }

  const discard = () => {
    setEditor({ draft: value, base: value, revision })
    setErrors([])
    setFailed(null)
    setSavedFlash(false)
    setNotice('')
  }

  const ariaLabel = (open ? '收起设置' : '展开设置') + ': 下班倒计时'
  return (
    <li className={open ? 'xb-card xb-card-open' : 'xb-card'}>
      <button
        type='button'
        className='xb-card-header'
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen(!open)}
      >
        <span className='xb-card-headtext'>
          <span className='xb-card-name'>下班倒计时</span>
          <span className='xb-card-desc'>工作时间、工作日、久坐提醒与文案风格</span>
        </span>
        {dirty && <span className='xb-card-pending'>未保存</span>}
        <Chevron open={open} />
      </button>

      {open && (
        <div className='xb-card-body'>
          {!writable && <p className='xb-card-readonly' role='status'>当前设置文档只读，无法保存。</p>}

          <div className='xb-form'>
            <div className='xb-settings-group'>
              <div className='xb-settings-legend'>工作时间</div>
              <div className='xb-settings-row'>
                <label htmlFor='xb-f-workStart'>上班</label>
                <input id='xb-f-workStart' className='xb-input' type='time' value={draft.workStart} onChange={(e) => set('workStart', e.target.value)} />
              </div>
              <div className='xb-settings-row'>
                <label htmlFor='xb-f-lunchStart'>午休</label>
                <input id='xb-f-lunchStart' className='xb-input' type='time' value={draft.lunchStart} onChange={(e) => set('lunchStart', e.target.value)} />
                <span aria-hidden='true'>→</span>
                <input id='xb-f-lunchEnd' aria-label='午休结束' className='xb-input' type='time' value={draft.lunchEnd} onChange={(e) => set('lunchEnd', e.target.value)} />
              </div>
              <div className='xb-settings-row'>
                <label htmlFor='xb-f-workEnd'>下班</label>
                <input id='xb-f-workEnd' className='xb-input' type='time' value={draft.workEnd} onChange={(e) => set('workEnd', e.target.value)} />
              </div>
            </div>

            <div className='xb-settings-group'>
              <div className='xb-settings-legend'>工作日</div>
              <div className='xb-days'>
                {DAY_ORDER.map((day) => (
                  <label key={day} className={draft.workdays.includes(day) ? 'xb-day xb-day-on' : 'xb-day'}>
                    <input type='checkbox' checked={draft.workdays.includes(day)} onChange={() => toggleDay(day)} />
                    {DAY_LABELS[day]}
                  </label>
                ))}
              </div>
            </div>

            <div className='xb-settings-group'>
              <div className='xb-settings-legend'>久坐提醒</div>
              <div className='xb-settings-row'>
                <label htmlFor='xb-f-reminderEnabled'>提醒开关</label>
                <input id='xb-f-reminderEnabled' type='checkbox' checked={draft.reminderEnabled} onChange={(e) => set('reminderEnabled', e.target.checked)} />
              </div>
              <div className='xb-settings-row'>
                <label htmlFor='xb-f-interval'>提醒间隔</label>
                每
                <input
                  id='xb-f-interval'
                  className='xb-input xb-input-number'
                  type='number'
                  min={15}
                  step={5}
                  value={draft.reminderIntervalMinutes}
                  onChange={(e) => set('reminderIntervalMinutes', Number(e.target.value))}
                />
                个有效工作分钟（午休不计入）
              </div>
            </div>

            <div className='xb-settings-group'>
              <div className='xb-settings-legend'>显示与文案</div>
              <div className='xb-settings-row'>
                <label htmlFor='xb-f-showSeconds'>倒计时显示秒</label>
                <input id='xb-f-showSeconds' type='checkbox' checked={draft.showSeconds} onChange={(e) => set('showSeconds', e.target.checked)} />
              </div>
              <div className='xb-settings-row'>
                <label>文案风格</label>
                <div className='xb-radio-row'>
                  {STYLE_LABELS.map((style) => (
                    <label key={style.value}>
                      <input
                        type='radio'
                        name='xb-message-style'
                        checked={draft.messageStyle === style.value}
                        onChange={() => set('messageStyle', style.value)}
                      />
                      {style.label}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className='xb-settings-group'>
              <div className='xb-settings-legend'>系统通知（可选）</div>
              <div className='xb-settings-row'>
                <label htmlFor='xb-f-browserNotifications'>浏览器通知</label>
                <input id='xb-f-browserNotifications' type='checkbox' checked={draft.browserNotifications} onChange={(e) => set('browserNotifications', e.target.checked)} />
                <span className='xb-settings-note'>默认关闭；久坐与下班时推送系统通知</span>
              </div>
            </div>

            {errors.length > 0 && <div className='xb-settings-error' role='alert'>{errors.join('\n')}</div>}
            {notice !== '' && <div className='xb-settings-note'>{notice}</div>}
          </div>

          <div className='xb-card-footer'>
            {failed !== null && <p className='xb-card-failed' role='alert'>{failed}</p>}
            {failed === null && savedFlash && <p className='xb-card-saved' role='status'>已保存</p>}
            <button type='button' className='xb-card-discard' disabled={!dirty || saving} onClick={discard}>放弃</button>
            <button type='button' className='xb-card-save' disabled={!dirty || saving || !writable} onClick={save}>
              {saving ? '保存中…' : '保存'}
            </button>
          </div>
        </div>
      )}
    </li>
  )
}
