# Sidebar Message Ticker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 侧栏展开时左侧鱼进度 + 右侧镜像 Controller 单一文案源的 CSS 跑马灯；收起时迷你鱼入口；按宿主实际分配宽度用 container query 降级。

**Architecture:** `XiabanChip` 只消费 snapshot：展示文案 = `reminder.message || vm.message`（纯函数 `resolveDisplayMessage`，可单测）。跑马灯独立为 `MessageTicker`（输入仅 `message: string`，溢出才滚动，key 绑定文案本身实现换文案重启、每秒 tick 不重启）。宽度降级完全交给根按钮 `container-type: inline-size` + container query；删除 `footerEntryCount` 注册数驱动的模式函数。

**Tech Stack:** TypeScript 7, React 18（DSH 宿主提供）, Node test runner（无 DOM/React 渲染测试设施，纯函数才可单测）, esbuild build。

## Global Constraints

- 文案单一来源：跑马灯不维护第二套文案库，只镜像 `XiabanController` 写入 `vm.message` 的文案；`XiabanChip` 不调用 `getSceneMessage()`、不随机选文案。
- 久坐提醒文案优先：`snapshot.reminder?.message` > `snapshot.vm.message` > `''`；提醒关闭立即恢复场景文案。
- 跑马灯不自行定时换文案；动画 key 只与展示文案相关，每秒 tick 不得重启动画。
- 降级顺序不可变：宽度充足 = 鱼 + 跑马灯；< 约 110px = 隐藏跑马灯；< 约 48px = 隐藏轨道只留迷你鱼；`wide !== true` = 直接迷你鱼。
- 根按钮为普通 flex item：不用 `position: absolute/fixed`、不设全局 z-index、不改宿主父容器。
- 可访问性：根为原生 `button`；鱼区 `role="progressbar"` + aria-valuemin/max/now；动画文本容器 `aria-hidden="true"`；迷你鱼 `aria-hidden="true"`；根按钮 aria-label = 倒计时或状态 + 当前展示文案；`prefers-reduced-motion: reduce` 下关动画、单行静态 + 省略号。
- `progress` clamp 到 0..1 再转百分比，`NaN` 回退 0%（复用 `fishProgressPercent`）。
- 不实现 AI/provider/消息历史/新文案库；不动配置 schema、设置卡、提醒算法、时间算法、DSH 宿主 DOM。
- 不新增依赖。鱼头始终朝右（🐟 默认朝左，`scaleX(-1)`）。

## 现状关键事实（已核对源码）

- `src/client/XiabanChip.tsx` 现有三态（full/compact/hidden）由 `resolveSidebarChipMode(wide, footerEntryCount)` 驱动；本计划整体重写该组件。
- `XiabanPanel.tsx` import 了 `XiabanChip.tsx` 的 `stateGlyph`——重写后必须保留该导出。
- 鱼的既有 CSS（`.xb-fish-track/.xb-fish-fill/.xb-fish`）几何已满足「0%/100% 不越界」：track `margin: 0 10px` + 鱼 `right: -10px; width: 20px` 相互抵消；`scaleX(-1)` 已使鱼头朝右。直接复用，不改这三条规则。
- `wide` prop 由 DSH 宿主注入（现状代码已按此假设运行），本次不改注入方式。
- 仓库尚无任何 git commit（`main` 分支空历史）；用户未要求提交，本计划不含 commit 步骤。
- 测试设施 = `node --test` + `--experimental-strip-types`，无 DOM、无 React 渲染；`.tsx` 不能被测试 import（含 JSX）。故可单测的只有 `.ts` 纯函数。

---

### Task 1: `MessageTicker` 跑马灯组件

**Files:**
- Create: `src/client/MessageTicker.tsx`

**Interfaces:**
- Produces: `MessageTicker({ message }: { message: string })`；`message === ''` 时返回 `null`。
- Consumes: 无（不读 Controller）。

说明：仓库无 React 渲染测试设施，本组件不做单测；行为验证靠 typecheck/build + 真实 DSH 页面人工核对（见 Task 5）。溢出检测用 `ResizeObserver`，侧栏宽度变化时自动复测。

- [ ] **Step 1: 创建 `src/client/MessageTicker.tsx`**

```tsx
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
```

要点：
- 两个分支的 `.xb-ticker` 根 span 同型同位，React 复用同一 DOM 节点，`zoneRef` 与 ResizeObserver 跨分支稳定。
- 测量目标用 `querySelector('.xb-ticker-text')`（第一份文本），静态/滚动两分支下都取到同一语义的元素；`offsetWidth` 不受 transform 动画影响。

### Task 2: layout-compat 纯逻辑（TDD）+ XiabanChip 重写 + index 接线

**Files:**
- Modify: `test/layout-compat.test.ts`
- Modify: `src/client/layout-compat.ts`
- Modify: `src/client/XiabanChip.tsx`（整体重写）
- Modify: `src/client/index.ts`
- Modify: `src/client/host.ts`（删除仅被废弃函数使用的 `entriesOfSlot` 接口成员）

**Interfaces:**
- Produces: `resolveDisplayMessage(reminder: { message: string } | null, vmMessage: string): string`（提醒优先；`reminder.message` 为空串时回退 `vmMessage`，与 `reminder?.message || vmMessage` 链一致）。
- Removes: `SidebarChipMode`、`resolveSidebarChipMode`、`getSidebarFooterEntryCount`。
- Keeps: `fishProgressPercent`、`bindPanelDismissal`（规格 §10：保留纯进度归一化与面板关闭逻辑）。

- [ ] **Step 1: 先改测试——删旧增新**

`test/layout-compat.test.ts` 改动：

删除：
- `type GetFooterEntryCount` 与 `getFooterEntryCounter()`；
- test「侧栏独占时宽态完整显示，窄态显示图标」；
- test「侧栏有其他 footer action 时宽态紧凑、窄态让位」；
- test「热重载的被遮蔽注册不计入实际 footer action 数量」。

保留不动：`fishProgressPercent` 边界测试、三个面板关闭测试（pointerdown / Escape / 卸载后失效）。

新增：

```ts
test('提醒文案优先于场景文案，提醒关闭后恢复场景文案', () => {
  assert.equal(layoutCompat.resolveDisplayMessage({ message: '起来走两分钟。' }, '自由正在接近。'), '起来走两分钟。')
  assert.equal(layoutCompat.resolveDisplayMessage(null, '自由正在接近。'), '自由正在接近。')
  assert.equal(layoutCompat.resolveDisplayMessage(null, ''), '')
})

test('展开/收起不再由 footer 注册数量驱动', () => {
  assert.equal('resolveSidebarChipMode' in layoutCompat, false)
  assert.equal('getSidebarFooterEntryCount' in layoutCompat, false)
})
```

- [ ] **Step 2: 跑测试确认按预期失败**

Run: `pnpm test`
Expected: layout-compat 相关新测试失败（`resolveDisplayMessage` 不存在）；旧 mode 测试已删。

- [ ] **Step 3: 改 `src/client/layout-compat.ts`**

删除 `SidebarChipMode`、`resolveSidebarChipMode`、`ActiveSlotEntries`、`getSidebarFooterEntryCount`。保留 `fishProgressPercent` 与 `bindPanelDismissal` 及其私有辅助。新增：

```ts
/** 侧栏展示文案：久坐提醒文案优先，其次 ViewModel 场景文案；皆无则空串。 */
export function resolveDisplayMessage(reminder: { message: string } | null, vmMessage: string): string {
  return reminder?.message || vmMessage
}
```

- [ ] **Step 4: 重写 `src/client/XiabanChip.tsx`**

```tsx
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
```

要点：
- `stateGlyph`、`compactCountdown` 原样保留（`XiabanPanel` 依赖 `stateGlyph`）。
- 空文案时不渲染 `.xb-ticker-zone`（规格 §5：空文案隐藏跑马灯区，鱼区保持可用）。
- `xb-minifish-fallback` 默认隐藏，仅在 container ≤48px 时由 CSS 显示（降级第三档）。

- [ ] **Step 5: 改 `src/client/index.ts`**

删除 `import { getSidebarFooterEntryCount } from './layout-compat.ts'`；`sidebar.footer.action` 的 inject 改为：

```ts
inject: () => ({
  controller,
}),
```

- [ ] **Step 6: 改 `src/client/host.ts`**

从 `XiabanClientCtx['slots']` 删除 `entriesOfSlot(name: string): readonly unknown[]` 及其注释（该成员只被已删除的 `getSidebarFooterEntryCount` 使用）。

- [ ] **Step 7: 跑测试确认通过**

Run: `pnpm test`
Expected: 全绿。

### Task 3: styles.ts 样式切换

**Files:**
- Modify: `src/client/styles.ts`

**Interfaces:**
- Consumes: Task 2 引入的类名：`.xb-chip`（重写）、`.xb-fish-zone`、`.xb-ticker-zone`、`.xb-ticker`、`.xb-ticker-inner`、`.xb-ticker-text`、`.xb-minifish`、`.xb-minifish-fallback`；沿用 `.xb-chip-rail`、`.xb-chip-compact`、`.xb-fish-track`、`.xb-fish-fill`、`.xb-fish`。

- [ ] **Step 1: 替换 chip 段样式**

替换现有 `.xb-chip {...}` 与 `.xb-chip:hover {...}`（旧：文字 chip），删除孤儿样式 `.xb-chip-glyph`、`.xb-chip-main`、`.xb-chip-time`、`.xb-fish-chip`、`.xb-fish-chip-wide`、`.xb-fish-chip-narrow`、`.xb-fish-chip:hover`、`.xb-fish-chip:focus-visible`（全部只被本次重写的旧代码使用）。`.xb-chip-rail`、`.xb-chip-rail:hover`、`.xb-chip-compact` 保留不动。

新 chip 段（放在原 `.xb-chip` 位置）：

```css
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
```

说明：
- `container-type: inline-size` 使按钮宽度只由宿主分配、不受内容影响，container query 按实际分配宽度降级（规格 §4.3 推荐做法）。
- 鱼区 `flex: 0 1 72px`：目标宽 72px（规格 §4.1「约 72px」），48~80px 的极窄容器下可收缩避免溢出，≤48px 直接被 query 隐藏。
- `.xb-fish-track/.xb-fish-fill/.xb-fish` 三条既有规则不改：几何已保证 0%/100% 鱼框不越出按钮、鱼头朝右。

- [ ] **Step 2: 追加跑马灯与降级样式**

在鱼相关样式之后追加：

```css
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
```

说明：
- 两份 `.xb-ticker-text` 各带 `margin-right: 48px`（份间距；用 margin 是因为 `offsetWidth` 不含 margin，MessageTicker 的溢出测量不被间距干扰），inner 总宽 = 2×(文宽+48px)，`translateX(-50%)` 恰好把第二份移到第一份原位，循环无断点。
- 只用 transform 动画 + 容器 `overflow: hidden`，不改布局宽度、不产生横向滚动条。
- 降级 query 中 `.xb-chip .xb-minifish-fallback` 选择器特异性高于前面的隐藏规则且源码位置更靠后，保证生效。
- reduced-motion 下 inner 变块级 + 省略号，第二份隐藏——溢出与否都是单行静态可读文本。

### Task 4: 全量验证

- [ ] **Step 1: 跑全部自动化验证**

Run: `pnpm test && pnpm typecheck && pnpm build`
Expected: 测试全绿；tsc 无错误；esbuild 产出 lib。

- [ ] **Step 2: 跑打包检查**

Run: `pnpm pack --dry-run --json`
Expected: 文件清单与现状一致（lib、cordis.patch.yml、docs 图片、README、LICENSE），无多余文件。

- [ ] **Step 3: 真实 DSH 页面人工验证清单（由用户执行，Claude 只指挥与取证）**

- 展开宽态：左鱼右文案滚动，文案与详情面板底部一致（「自由正在接近。」逐字核对）。
- 久坐提醒出现跑马灯立即切提醒文案，点「知道了」恢复场景文案。
- 收起侧栏：只剩迷你鱼，无轨道无文字；hover title 含倒计时与文案。
- 窄宽降级：隐藏跑马灯 → 隐藏轨道留迷你鱼，顺序正确；与宿主设置按钮等并存无覆盖。
- 悬停/键盘 Tab 聚焦暂停滚动；文案变化重启动画；每秒 tick 不重启。
- 鱼头朝右；0% 与 100% 不越界。
- 点击打开详情、外部点击关闭、Escape 关闭行为不变。
- 浏览器开启 reduced-motion：无动画、单行省略号可读。

---

## 自我审查记录

- 规格 §3 单一来源 → Task 2（resolveDisplayMessage + chip 消费）✓
- §4 布局降级 → Task 2（结构）+ Task 3（container query）✓
- §5 跑马灯行为 → Task 1 + Task 3 ✓（14s 在规格建议 12~16s 区间内）
- §6 可访问性 → Task 2（aria 属性/原生 button）+ Task 3（reduced-motion）✓
- §7 组件边界 → FishProgress 内联于 XiabanChip（JSX 短，规格允许）；MessageTicker 独立 ✓
- §8/§9/§10/§11 → Global Constraints + 各 Task 要点 ✓（§10 之外多改 host.ts 一处：仅删除只服务于废弃函数的接口成员）
- §12 验证计划：纯函数边界/注册数解耦/提醒优先级/面板关闭回归 → Task 2 测试；午休暂停等既有回归由 `pnpm test` 全量覆盖；真实页面项 → Task 4 Step 3（用户操作）✓
- 已知不可单测项：MessageTicker 的 ResizeObserver 溢出检测与动画重启（仓库无 React 渲染测试设施）——依赖 typecheck + 真实页面验证，不为此新建测试框架（YAGNI）。
