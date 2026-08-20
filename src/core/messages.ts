/**
 * 文案系统：不写死在组件里。
 *
 * messages[style][scene] → 候选文案数组，运行时随机取一条。
 * 欢迎社区贡献新文案。
 */
import type { MessageScene, MessageStyle } from '../types.ts'

type MessageTable = Partial<Record<MessageScene, string[]>>

const normal: MessageTable = {
  'before-work': [
    '距离上班还有一点时间。',
    '先吃个早饭吧。',
    '今天也按点开始。',
  ],
  morning: [
    '上午工作进行中。',
    '新的一天，稳步进行。',
    '专注当下，按节奏来。',
  ],
  lunch: [
    '午休时间，好好休息。',
    '别看代码，看饭。',
    '下午还没开始，先回血。',
  ],
  afternoon: [
    '下午工作进行中。',
    '今天剩下的时间不多了。',
    '保持节奏，正常收尾。',
  ],
  'one-hour-left': [
    '还有一个小时下班。',
    '最后一小时，适合收尾。',
  ],
  'thirty-minutes-left': [
    '还剩 30 分钟。',
    '半小时后就可以走了。',
  ],
  'ten-minutes-left': [
    '还剩 10 分钟。',
    '整理一下今天的东西吧。',
  ],
  'one-minute-left': [
    '还剩不到 1 分钟。',
    '准备收工。',
  ],
  'stand-up': [
    '坐了一段时间了，起来走两分钟，顺便喝口水。',
    '该活动一下了，站起来伸展伸展。',
    '休息一下眼睛，走动走动。',
  ],
  'off-work': [
    '今日工作已结束。',
    '今天到此为止，晚上好好休息。',
  ],
  'day-off': [
    '今天不是工作日。',
    '今天不上班，好好休息。',
  ],
}

const cow: MessageTable = {
  'before-work': [
    '距离被资本家得到你，还有一小会儿。',
    '能跑就跑。',
    '牛马入场倒计时。',
  ],
  morning: [
    '今日生存进度加载中。',
    '熬着熬着就习惯了。',
    '牛马的一天开始了。',
  ],
  lunch: [
    '午休是牛马唯一的合法权利。',
    '上午已经结束。别看代码。',
    '这顿饭是应得的。',
  ],
  afternoon: [
    '自由正在接近。',
    '下午场，熬住。',
    '胜利的轮廓出现了。',
  ],
  'one-hour-left': [
    '距离资本家暂时失去你，还有一小时。',
    '最后一个小时，不要在这个时候接大需求。',
  ],
  'thirty-minutes-left': [
    '今天已经熬过大半了。胜利在望。',
    '距离自由还有 30 分钟。开始进行精神上的关机。',
  ],
  'ten-minutes-left': [
    '10 分钟。现在出现的新需求，原则上属于明天。',
    '再坐下去，你的腰准备先下班了。',
  ],
  'one-minute-left': [
    '系统即将解除牛马状态。',
    '缰绳已解，随时跑路。',
  ],
  'stand-up': [
    '再坐下去，你的腰准备先下班了。起来走两分钟。',
    '牛马也需要加水。起来喝口水。',
    '你的椅子已经开始想你离开它了。',
  ],
  'off-work': [
    '你今天已经失去了继续工作的权限。',
    '牛马归山。',
    '今日份的熬，到此结束。',
  ],
  'day-off': [
    '今天不用上班。你为什么打开了 DSH？',
    '今天不是工作日。请立即关闭电脑。',
    '牛马休息日，请勿打扰。',
  ],
}

const crazy: MessageTable = {
  'before-work': [
    '警告：上班事件即将发生。',
    '系统检测到即将开始营业。无法阻止。',
  ],
  morning: [
    '员工在线。灵魂不在线。',
    '检测到键盘活动。判定为在工作。',
    '今日营业中。请勿投喂需求。',
  ],
  lunch: [
    '午休协议生效。一切工作请求将被拒绝。',
    '系统进入低功耗模式。别叫我。',
  ],
  afternoon: [
    '下班进程已在后台运行。',
    '检测到自由信号正在增强。',
    '灵魂已开始打包行李。',
  ],
  'one-hour-left': [
    '检测到距离下班只有一小时。进入防御姿态。',
    '最后 60 分钟。任何新需求都将进入排队黑洞。',
  ],
  'thirty-minutes-left': [
    '检测到距离下班只有三十分钟。开始关闭非必要人格。',
    '精神关机程序：30%……',
  ],
  'ten-minutes-left': [
    '检测到距离下班只有十分钟。现在任何超过十分钟的任务均属于非法需求。',
    '最后 10 分钟。本员工已进入不可获取状态。',
  ],
  'one-minute-left': [
    '⚠️ 系统即将解除牛马状态',
    '倒计时进行中。请勿在此刻说话。',
  ],
  'stand-up': [
    '检测到久坐。你的脊椎发来一条报错日志。请立即起身重启双腿。',
    '血液循环服务已停止响应。起来走两分钟以恢复连接。',
  ],
  'off-work': [
    'SYSTEM ERROR：员工已下班。',
    '该员工已不存在。如需寻找，请于明日上班时间重试。',
  ],
  'day-off': [
    '今日无营业计划。你的出现属于异常访问。',
    '检测到非工作日登录。建议立即断开与工作的所有连接。',
  ],
}

const TABLES: Record<MessageStyle, MessageTable> = { normal, cow, crazy }

/**
 * 取一条场景文案。
 *
 * 命中顺序：指定风格 → normal 兜底 → 空字符串。
 * random 参数便于测试注入。
 */
export function getSceneMessage(
  scene: MessageScene,
  style: MessageStyle,
  random: () => number = Math.random,
): string {
  const pick = (table: MessageTable): string | undefined => {
    const list = table[scene]
    if (!list || list.length === 0) return undefined
    return list[Math.min(Math.floor(random() * list.length), list.length - 1)]
  }
  return pick(TABLES[style] ?? {}) ?? pick(normal) ?? ''
}
