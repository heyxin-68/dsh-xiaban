/**
 * 进度条唯一实现：chip、面板、庆祝动画共用。
 * 带 progressbar 语义（aria-valuemin/max/now），
 * 轨道与填充均为块级盒（span 默认 inline 会导致 0×0，见样式注释）。
 */
export interface ProgressBarProps {
  /** 0..100 */
  percent: number
  /** 可访问名称，例如"今日生存进度"。 */
  label: string
}

export function ProgressBar({ percent, label }: ProgressBarProps) {
  const now = Math.max(0, Math.min(100, Math.round(percent)))
  return (
    <span
      className='xb-bar'
      role='progressbar'
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={now}
    >
      <span className='xb-bar-fill' style={{ width: now + '%' }} />
    </span>
  )
}