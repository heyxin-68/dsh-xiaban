/**
 * dsh-workbuddy 全部样式。
 *
 * 颜色走 DSH 设计令牌（--dsw-alias-*），随亮/暗主题自动适配。
 * 类名统一 xb- 前缀，避免与宿主样式冲突。
 */
export const XIABAN_CSS = `
.xb-chip {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  height: 36px;
  padding: 0 8px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #666);
  font-size: 12px;
  cursor: pointer;
  container-type: inline-size;
}
.xb-chip:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); }
.xb-chip:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #3f7cff); outline-offset: -2px; }
.xb-minifish {
  display: inline-block;
  font-size: 16px;
  line-height: 1;
  transform: scaleX(-1);
}
.xb-chip .xb-minifish-fallback { display: none; }
.xb-fish-zone {
  position: relative;
  display: flex;
  align-items: center;
  flex: 0 1 72px;
  min-width: 0;
}
.xb-chip-rail {
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 8px;
  background: transparent;
  font-size: 16px;
  cursor: pointer;
}
.xb-chip-rail:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); }
.xb-chip-compact { flex: 0 0 36px; }
.xb-fish-track {
  position: relative;
  display: block;
  width: calc(100% - 20px);
  height: 3px;
  margin: 0 10px;
  border-radius: 2px;
  background: var(--dsw-alias-label-tertiary, #888);
}
.xb-fish-fill {
  position: absolute;
  inset: 0 auto 0 0;
  height: 100%;
  border-radius: 2px;
  background: var(--dsw-alias-state-business-primary, #3f7cff);
  transition: width .5s linear;
}
.xb-fish {
  position: absolute;
  top: 50%;
  right: -4px;
  width: 20px;
  font-size: 14px;
  line-height: 1;
  text-align: center;
  transform: translateY(-50%) scaleX(-1);
  transform-origin: center;
}
.xb-ticker-zone {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  align-items: center;
  overflow: hidden;
}
.xb-ticker {
  display: block;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--dsw-alias-label-secondary, #666);
}
.xb-ticker-inner { display: inline-flex; animation: xb-ticker-scroll 14s linear infinite; }
/* 份间距用 margin 而非 padding：offsetWidth 不含 margin，MessageTicker 溢出测量不被间距干扰。 */
.xb-ticker-text { display: inline-block; flex: none; margin-right: 48px; }
@keyframes xb-ticker-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
.xb-chip:hover .xb-ticker-inner,
.xb-chip:focus-visible .xb-ticker-inner { animation-play-state: paused; }
/* 宽度降级（顺序不可变）：<110px 藏跑马灯，<48px 藏轨道换迷你鱼。
   wide !== true 的收起态由组件直接渲染迷你鱼，不经过 query。 */
@container (max-width: 110px) {
  .xb-ticker-zone { display: none; }
}
@container (max-width: 48px) {
  .xb-fish-zone { display: none; }
  .xb-chip .xb-minifish-fallback { display: inline-block; }
}
@media (prefers-reduced-motion: reduce) {
  .xb-ticker-inner {
    animation: none;
    display: block;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  .xb-ticker-inner .xb-ticker-text:nth-child(2) { display: none; }
  .xb-ticker-text { margin-right: 0; }
}
.xb-bar {
  display: block;
  height: 4px;
  border-radius: 2px;
  background: var(--dsw-alias-border-l2, rgba(127,127,127,.25));
  overflow: hidden;
}
.xb-bar-fill {
  display: block;
  height: 100%;
  border-radius: 2px;
  background: var(--dsw-alias-state-business-primary, #3f7cff);
  transition: width .5s linear;
}
.xb-overlay-root {
  position: fixed;
  inset: 0;
  pointer-events: none;
}
.xb-panel-boundary { display: contents; }
.xb-panel {
  pointer-events: auto;
  position: fixed;
  left: 12px;
  bottom: 64px;
  width: min(320px, calc(100vw - 24px));
  box-sizing: border-box;
  padding: 16px;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));
  background: var(--dsw-alias-bg-base, #fff);
  box-shadow: 0 12px 32px rgba(0,0,0,.18);
  color: var(--dsw-alias-label-primary, #222);
  animation: xb-pop .18s ease-out;
}
@keyframes xb-pop {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.xb-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 600;
}
.xb-panel-close {
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #999);
  cursor: pointer;
  font-size: 14px;
  width: 24px;
  height: 24px;
  border-radius: 6px;
}
.xb-panel-close:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12)); }
.xb-caption {
  color: var(--dsw-alias-label-tertiary, #999);
  font-size: 12px;
  margin: 2px 0;
  text-align: center;
}
.xb-big {
  font-size: 34px;
  font-weight: 700;
  letter-spacing: 2px;
  font-variant-numeric: tabular-nums;
  text-align: center;
  margin: 8px 0 4px;
}
.xb-bar-block { margin: 12px 0 4px; }
.xb-bar-label {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #666);
  margin-bottom: 4px;
}
.xb-rows { margin-top: 10px; display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font-size: 12px; }
.xb-rows dt { color: var(--dsw-alias-label-tertiary, #999); margin: 0; }
.xb-rows dd { color: var(--dsw-alias-label-primary, #222); margin: 0; font-variant-numeric: tabular-nums; text-align: right; }
.xb-message {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--dsw-alias-border-l1, rgba(127,127,127,.25));
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary, #666);
  white-space: pre-line;
}
.xb-run { text-align: center; padding: 10px 0; }
.xb-run-rule {
  border: none;
  border-top: 2px solid var(--dsw-alias-state-business-primary, #3f7cff);
  margin: 10px 0;
}
.xb-run-label {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 6px;
  color: var(--dsw-alias-label-primary, #222);
}
.xb-giant {
  font-size: 72px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-state-business-primary, #3f7cff);
  animation: xb-pulse 1s ease-in-out infinite;
}
@keyframes xb-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.12); }
}
.xb-reminder {
  pointer-events: auto;
  position: fixed;
  top: 18vh;
  left: 50%;
  transform: translateX(-50%);
  width: min(340px, calc(100vw - 32px));
  box-sizing: border-box;
  padding: 18px 20px;
  text-align: center;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.2));
  background: var(--dsw-alias-bg-base, #fff);
  box-shadow: 0 16px 48px rgba(0,0,0,.25);
  color: var(--dsw-alias-label-primary, #222);
  animation: xb-pop .2s ease-out;
}
.xb-reminder-title { font-size: 15px; font-weight: 700; margin-bottom: 8px; }
.xb-reminder-body { font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary, #666); margin-bottom: 14px; white-space: pre-line; }
.xb-btn {
  border: none;
  border-radius: 8px;
  padding: 6px 22px;
  font-size: 13px;
  cursor: pointer;
  background: var(--dsw-alias-state-business-primary, #3f7cff);
  color: #fff;
}
.xb-btn:hover { filter: brightness(1.08); }
.xb-celebrate {
  position: fixed;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base, #fff) 82%, transparent);
  backdrop-filter: blur(2px);
  overflow: hidden;
  text-align: center;
}
.xb-celebrate-title {
  font-size: 44px;
  font-weight: 800;
  letter-spacing: 10px;
  color: var(--dsw-alias-label-primary, #222);
}
.xb-celebrate-sub { font-size: 14px; color: var(--dsw-alias-label-secondary, #666); }
.xb-celebrate-bar { width: min(360px, 70vw); }
.xb-confetti-piece {
  position: absolute;
  top: -8%;
  font-size: 20px;
  animation-name: xb-fall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
@keyframes xb-fall {
  from { transform: translateY(0) rotate(0deg); opacity: 1; }
  to { transform: translateY(115vh) rotate(340deg); opacity: .85; }
}
.xb-off-stamp {
  font-size: 16px;
  font-weight: 700;
  text-align: center;
  margin: 8px 0;
}

/* ---------- 设置卡片（对齐官方 PluginCard 观感：可折叠 li 卡片） ---------- */
.xb-card {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.3));
  background: var(--dsw-alias-bg-layer-3, rgba(127,127,127,.04));
  border-radius: 12px;
  list-style: none;
  transition: border-color .16s, background .16s;
}
.xb-card:hover { border-color: var(--dsw-alias-label-dimmed, #aaa); }
.xb-card-open {
  background: var(--dsw-alias-bg-layer-2, rgba(127,127,127,.07));
  border-color: var(--dsw-alias-label-dimmed, #aaa);
}
.xb-card-header {
  appearance: none;
  width: 100%;
  font: inherit;
  color: inherit;
  text-align: left;
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: 12px;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  display: flex;
}
.xb-card-header:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3f7cff); outline-offset: -2px; }
.xb-card-headtext { flex-direction: column; flex: 1; gap: 4px; min-width: 0; display: flex; }
.xb-card-name { color: var(--dsw-alias-label-primary, #222); font-size: 15px; font-weight: 600; line-height: 1.4; }
.xb-card-desc { color: var(--dsw-alias-label-tertiary, #999); font-size: 13px; line-height: 1.5; }
.xb-card-chevron { color: var(--dsw-alias-label-tertiary, #999); flex: none; transition: transform .16s; }
.xb-card-chevron-open { transform: rotate(180deg); }
.xb-card-pending {
  white-space: nowrap;
  background: var(--dsw-alias-bg-module-platform, rgba(127,127,127,.15));
  color: var(--dsw-alias-label-secondary, #666);
  border-radius: 999px;
  flex: none;
  padding: 1px 8px;
  font-size: 11px;
  font-weight: 500;
  line-height: 17px;
}
.xb-card-body { border-top: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.3)); margin: 0 16px; padding-bottom: 8px; }
.xb-card-readonly { color: var(--dsw-alias-label-tertiary, #999); margin: 12px 0 0; font-size: 12px; line-height: 1.5; }
.xb-card-footer {
  border-top: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.3));
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
  padding: 12px 0 4px;
  display: flex;
}
.xb-card-failed { min-width: 0; color: var(--dsw-alias-label-error, #d4380d); flex: 1; margin: 0; font-size: 12px; line-height: 1.5; }
.xb-card-saved { color: var(--dsw-alias-label-secondary, #666); flex: 1; margin: 0; font-size: 12px; line-height: 1.5; }
.xb-card-discard, .xb-card-save {
  appearance: none;
  font: inherit;
  cursor: pointer;
  border: 1px solid transparent;
  border-radius: 8px;
  padding: 5px 14px;
  font-size: 13px;
  line-height: 1.5;
}
.xb-card-discard { border-color: var(--dsw-alias-border-l2, rgba(127,127,127,.3)); color: var(--dsw-alias-label-secondary, #666); background: transparent; }
.xb-card-discard:hover:not(:disabled) { color: var(--dsw-alias-label-primary, #222); border-color: var(--dsw-alias-label-dimmed, #aaa); }
.xb-card-save { background: var(--dsw-alias-label-primary, #222); color: var(--dsw-alias-bg-layer-3, #fff); }
.xb-card-discard:disabled, .xb-card-save:disabled { opacity: .4; cursor: default; }
.xb-card-discard:focus-visible, .xb-card-save:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary, #3f7cff); outline-offset: 1px; }

/* ---------- 设置卡内部表单 ---------- */
.xb-form { display: flex; flex-direction: column; gap: 18px; padding: 12px 0 8px; }
.xb-settings-group { display: flex; flex-direction: column; gap: 8px; }
.xb-settings-legend { font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-primary, #222); }
.xb-settings-row { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--dsw-alias-label-secondary, #666); }
.xb-settings-row label { min-width: 84px; flex: none; }
.xb-input {
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.3));
  border-radius: 6px;
  background: var(--dsw-alias-bg-base, #fff);
  color: var(--dsw-alias-label-primary, #222);
  font-size: 13px;
  outline: none;
}
.xb-input:focus { border-color: var(--dsw-alias-state-business-primary, #3f7cff); }
.xb-input-number { width: 72px; }
.xb-days { display: flex; gap: 6px; flex-wrap: wrap; }
.xb-day {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.3));
  font-size: 12px;
  cursor: pointer;
  color: var(--dsw-alias-label-secondary, #666);
  user-select: none;
}
.xb-day input { margin: 0; }
.xb-day-on {
  border-color: var(--dsw-alias-state-business-primary, #3f7cff);
  color: var(--dsw-alias-state-business-primary, #3f7cff);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary, #3f7cff) 10%, transparent);
}
.xb-radio-row { display: flex; gap: 14px; font-size: 13px; color: var(--dsw-alias-label-secondary, #666); }
.xb-radio-row label { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
.xb-settings-error {
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-state-error-primary, #d4380d);
  white-space: pre-line;
  margin: 4px 0 0;
}
.xb-settings-note { font-size: 12px; color: var(--dsw-alias-label-tertiary, #999); }
`
