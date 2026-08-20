# DSH 多插件布局兼容设计

> 状态：已被 `2026-08-20-sidebar-message-ticker-design.md` 取代；本文仅保留为历史设计记录。

## 背景

`dsh-xiaban` 同时注册 `sidebar.footer.action` 和 `shell.overlay` 两个列表槽位。DSH 会让多个注册项共存，但侧栏容器是不换行的横向 flex，overlay 容器不会为子项自动错位。因此，第二个同类插件可能压缩或溢出侧栏，也可能与详细面板重叠。

## 目标

- 单独安装时保持当前完整倒计时 chip。
- 宽侧栏存在其他 footer action 时，降级为固定 36px 的紧凑图标。
- 窄侧栏存在其他 footer action 时，隐藏本插件入口，不为 36px 容器增加溢出。展开侧栏后入口恢复。
- 详细面板点击外部或按 `Escape` 时关闭，从而在用户打开另一个插件时主动让出 overlay。
- 不影响久坐提醒和下班庆祝的原有关闭规则。
- 不读写其他插件 DOM，仅使用 DSH 公开的 slots ledger 和自身 DOM 标记。

## 设计

### 侧栏模式

新增纯函数 `resolveSidebarChipMode(wide, footerEntryCount)`，返回 `full | compact | hidden`。`src/client/index.ts` 在 slot inject 时通过 `ctx.slots.entries('sidebar.footer.action').length` 传入当前注册数。槽位 ledger 变化会促使列表重渲染，不需要监听宿主 DOM。

| 侧栏 | footer 注册数 | 模式 |
|---|---:|---|
| 宽 | 0–1 | `full` |
| 宽 | 2+ | `compact` |
| 窄 | 0–1 | `compact` |
| 窄 | 2+ | `hidden` |

### 面板让位

新增 `bindPanelDismissal()`，在面板打开期间注册 capture `pointerdown` 和普通 `keydown` 监听。点击自身触发器或面板边界内不处理；点击其他位置或按 `Escape` 时只执行 `controller.togglePanel(false)`。effect 卸载时必须移除两个监听。

`shell.overlay` 本身已高于 DSH 三栏内容，因此移除 `.xb-overlay-root` 的 `z-index: 1200`，让同槽位插件按 DSH 正常渲染顺序叠放。

## 验证

- 单元测试覆盖四种侧栏模式、面板内点击、自身触发器、外部点击、`Escape` 和监听器清理。
- 运行全量 `pnpm test`、`pnpm typecheck`、`pnpm build` 与 `pnpm pack --dry-run --json`。
- 在真实 DSH 页面验证详细面板的外部点击、`Escape` 以及计算后 `z-index: auto`。
