/**
 * 跑马灯：镜像单条文案。文案溢出可视区才滚动，否则单行静态。
 * 两份视觉文本（各带右间距）形成无断点循环；key 绑定文案本身，
 * 文案变化即重挂载重启动画，每秒 tick（文案不变）不重启。
 * 不读 Controller，不持业务状态。
 */
import { useEffect, useRef, useState } from 'react'

export interface MessageTickerProps {
  message: string
}

export function MessageTicker({ message }: MessageTickerProps) {
  const zoneRef = useRef<HTMLSpanElement>(null)
  const [overflowing, setOverflowing] = useState(false)

  useEffect(() => {
    const zone = zoneRef.current
    if (zone === null) return
    const measure = (): void => {
      const text = zone.querySelector('.xb-ticker-text')
      setOverflowing(text instanceof HTMLElement && text.offsetWidth > zone.clientWidth)
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(zone)
    return () => observer.disconnect()
  }, [message])

  if (message === '') return null

  if (!overflowing) {
    return (
      <span className='xb-ticker' ref={zoneRef} aria-hidden='true'>
        <span className='xb-ticker-text'>{message}</span>
      </span>
    )
  }

  return (
    <span className='xb-ticker' ref={zoneRef} aria-hidden='true'>
      <span className='xb-ticker-inner' key={message}>
        <span className='xb-ticker-text'>{message}</span>
        <span className='xb-ticker-text'>{message}</span>
      </span>
    </span>
  )
}
