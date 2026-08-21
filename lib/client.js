window.__ModuleLoader__.load({
	id: "dsh-workbuddy",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/config/defaults.ts
var DEFAULT_CONFIG = {
  schedule: {
    workStart: "09:00",
    lunchStart: "12:00",
    lunchEnd: "13:30",
    workEnd: "18:00",
    workdays: [1, 2, 3, 4, 5]
  },
  reminder: {
    enabled: true,
    intervalMinutes: 60
  },
  countdown: {
    showSeconds: true
  },
  messageStyle: "cow"
};
function cloneDefaultConfig() {
  return {
    schedule: { ...DEFAULT_CONFIG.schedule, workdays: [...DEFAULT_CONFIG.schedule.workdays] },
    reminder: { ...DEFAULT_CONFIG.reminder },
    countdown: { ...DEFAULT_CONFIG.countdown },
    messageStyle: DEFAULT_CONFIG.messageStyle
  };
}

// src/types.ts
var MESSAGE_STYLES = ["normal", "cow", "crazy"];

// src/core/time.ts
var MINUTE_MS = 6e4;
function parseClockTime(value) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return void 0;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return void 0;
  return hours * 60 + minutes;
}
function getDayBoundaries(now, config) {
  const { workStart, lunchStart, lunchEnd, workEnd } = config.schedule;
  const parsed = [workStart, lunchStart, lunchEnd, workEnd].map(parseClockTime);
  if (parsed.some((v) => v === void 0)) return void 0;
  const at = (minutes) => {
    const d = new Date(now);
    d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    return d;
  };
  return {
    workStart: at(parsed[0]),
    lunchStart: at(parsed[1]),
    lunchEnd: at(parsed[2]),
    workEnd: at(parsed[3])
  };
}
function isWorkday(now, config) {
  return config.schedule.workdays.includes(now.getDay());
}
function getWorkState(now, config) {
  if (!isWorkday(now, config)) return "day-off";
  const b = getDayBoundaries(now, config);
  if (!b) return "off-work";
  const t = now.getTime();
  if (t < b.workStart.getTime()) return "before-work";
  if (t < b.lunchStart.getTime()) return "working-morning";
  if (t < b.lunchEnd.getTime()) return "lunch";
  if (t < b.workEnd.getTime()) return "working-afternoon";
  return "off-work";
}
function getTotalWorkMs(config) {
  const { workStart, lunchStart, lunchEnd, workEnd } = config.schedule;
  const ws = parseClockTime(workStart);
  const ls = parseClockTime(lunchStart);
  const le = parseClockTime(lunchEnd);
  const we = parseClockTime(workEnd);
  if (ws === void 0 || ls === void 0 || le === void 0 || we === void 0) return 0;
  if (!(ws < ls && ls < le && le < we)) return 0;
  return (ls - ws + (we - le)) * MINUTE_MS;
}
function elapsedIn(nowMs, startMs, endMs) {
  return Math.min(Math.max(nowMs - startMs, 0), endMs - startMs);
}
function getWorkedMs(now, config) {
  if (!isWorkday(now, config)) return 0;
  const b = getDayBoundaries(now, config);
  if (!b) return 0;
  const t = now.getTime();
  const morning = elapsedIn(t, b.workStart.getTime(), b.lunchStart.getTime());
  const afternoon = elapsedIn(t, b.lunchEnd.getTime(), b.workEnd.getTime());
  return morning + afternoon;
}
function getWorkProgress(now, config) {
  const total = getTotalWorkMs(config);
  if (total <= 0) return 0;
  return Math.min(getWorkedMs(now, config) / total, 1);
}
function getRemainingTime(now, config) {
  const state = getWorkState(now, config);
  const b = getDayBoundaries(now, config);
  if (!b) return { target: "none", ms: 0 };
  const t = now.getTime();
  switch (state) {
    case "before-work":
      return { target: "workStart", ms: b.workStart.getTime() - t };
    case "working-morning":
    case "working-afternoon":
      return { target: "workEnd", ms: b.workEnd.getTime() - t };
    case "lunch":
      return { target: "lunchEnd", ms: b.lunchEnd.getTime() - t };
    case "off-work":
      return { target: "none", ms: t - b.workEnd.getTime() };
    case "day-off":
      return { target: "none", ms: 0 };
  }
}
function splitDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1e3));
  return { h: Math.floor(total / 3600), m: Math.floor(total % 3600 / 60), s: total % 60 };
}
function pad2(n) {
  return String(n).padStart(2, "0");
}
function formatDayStamp(now) {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}
function formatCountdown(ms) {
  const { h, m, s } = splitDuration(ms);
  return `${pad2(h)} : ${pad2(m)} : ${pad2(s)}`;
}
function formatHoursMinutes(ms) {
  const { h, m } = splitDuration(ms);
  return h > 0 ? `${h}h ${pad2(m)}m` : `${m}m`;
}

// src/config/validate.ts
function timeOrderIssues(ws, ls, le, we, prefix) {
  const issues = [];
  if (ws !== void 0 && ls !== void 0 && ws >= ls) {
    issues.push({ path: prefix + "lunchStart", message: "\u5348\u4F11\u5F00\u59CB\u65F6\u95F4\u5FC5\u987B\u665A\u4E8E\u4E0A\u73ED\u65F6\u95F4\u3002" });
  }
  if (ls !== void 0 && le !== void 0 && ls >= le) {
    issues.push({ path: prefix + "lunchEnd", message: "\u5348\u4F11\u7ED3\u675F\u65F6\u95F4\u5FC5\u987B\u665A\u4E8E\u5348\u4F11\u5F00\u59CB\u65F6\u95F4\u3002" });
  }
  if (le !== void 0 && we !== void 0 && le >= we) {
    issues.push({ path: prefix + "workEnd", message: "\u4E0B\u73ED\u65F6\u95F4\u5FC5\u987B\u665A\u4E8E\u5348\u4F11\u7ED3\u675F\u65F6\u95F4\u3002" });
  }
  if (ws !== void 0 && we !== void 0 && ws >= we) {
    issues.push({ path: prefix + "workEnd", message: "\u4E0B\u73ED\u65F6\u95F4\u5FC5\u987B\u665A\u4E8E\u4E0A\u73ED\u65F6\u95F4\u3002" });
  }
  return issues;
}
function workdaysIssues(workdays, path) {
  if (!Array.isArray(workdays) || workdays.length === 0) {
    return [{ path, message: "\u8BF7\u81F3\u5C11\u52FE\u9009\u4E00\u4E2A\u5DE5\u4F5C\u65E5\u3002" }];
  }
  if (workdays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) {
    return [{ path, message: "\u5DE5\u4F5C\u65E5\u53D6\u503C\u5FC5\u987B\u5728 0\uFF08\u5468\u65E5\uFF09\u5230 6\uFF08\u5468\u516D\uFF09\u4E4B\u95F4\u3002" }];
  }
  return [];
}
function intervalIssues(interval, path) {
  if (typeof interval !== "number" || !Number.isFinite(interval) || !Number.isInteger(interval)) {
    return [{ path, message: "\u4E45\u5750\u63D0\u9192\u95F4\u9694\u5FC5\u987B\u662F\u4E0D\u5C0F\u4E8E 15 \u7684\u6574\u6570\u3002" }];
  }
  if (interval < 15) {
    return [{ path, message: "\u4E45\u5750\u63D0\u9192\u95F4\u9694\u4E0D\u80FD\u5C11\u4E8E 15 \u5206\u949F\u3002" }];
  }
  return [];
}
function validateConfig(config) {
  const issues = [];
  const { workStart, lunchStart, lunchEnd, workEnd, workdays } = config.schedule;
  const times = [
    ["schedule.workStart", workStart],
    ["schedule.lunchStart", lunchStart],
    ["schedule.lunchEnd", lunchEnd],
    ["schedule.workEnd", workEnd]
  ];
  const minutes = [];
  for (const [path, value] of times) {
    const parsed = parseClockTime(value);
    if (parsed === void 0) issues.push({ path, message: `\u65F6\u95F4\u683C\u5F0F\u5E94\u4E3A HH:MM\uFF0C\u4F8B\u5982 09:00\uFF08\u5F53\u524D\uFF1A${value}\uFF09` });
    minutes.push(parsed);
  }
  const [ws, ls, le, we] = minutes;
  issues.push(...timeOrderIssues(ws, ls, le, we, "schedule."));
  issues.push(...workdaysIssues(workdays, "schedule.workdays"));
  issues.push(...intervalIssues(config.reminder.intervalMinutes, "reminder.intervalMinutes"));
  return issues;
}
function validateWireDraft(draft) {
  const issues = [];
  const times = [
    ["workStart", draft.workStart],
    ["lunchStart", draft.lunchStart],
    ["lunchEnd", draft.lunchEnd],
    ["workEnd", draft.workEnd]
  ];
  const minutes = [];
  for (const [path, value] of times) {
    const parsed = typeof value === "string" ? parseClockTime(value) : void 0;
    if (parsed === void 0) issues.push({ path, message: "\u65F6\u95F4\u683C\u5F0F\u5E94\u4E3A HH:MM\uFF0C\u4F8B\u5982 09:00\u3002" });
    minutes.push(parsed);
  }
  const [ws, ls, le, we] = minutes;
  issues.push(...timeOrderIssues(ws, ls, le, we, ""));
  issues.push(...workdaysIssues(draft.workdays, "workdays"));
  issues.push(...intervalIssues(draft.reminderIntervalMinutes, "reminderIntervalMinutes"));
  if (!MESSAGE_STYLES.includes(draft.messageStyle)) {
    issues.push({ path: "messageStyle", message: "\u6587\u6848\u98CE\u683C\u53EA\u80FD\u662F \u6B63\u5E38 / \u725B\u9A6C / \u53D1\u75AF\u3002" });
  }
  const booleans = [
    ["reminderEnabled", draft.reminderEnabled],
    ["showSeconds", draft.showSeconds],
    ["browserNotifications", draft.browserNotifications]
  ];
  for (const [path, value] of booleans) {
    if (typeof value !== "boolean") issues.push({ path, message: "\u8BE5\u5B57\u6BB5\u5FC5\u987B\u662F\u5F00\u6216\u5173\u3002" });
  }
  return issues;
}

// src/config/wire.ts
function asClock(value, fallback) {
  return typeof value === "string" && parseClockTime(value) !== void 0 ? value : fallback;
}
function configFromWire(raw) {
  const config = cloneDefaultConfig();
  if (typeof raw !== "object" || raw === null) return config;
  const section = raw;
  config.schedule.workStart = asClock(section.workStart, config.schedule.workStart);
  config.schedule.lunchStart = asClock(section.lunchStart, config.schedule.lunchStart);
  config.schedule.lunchEnd = asClock(section.lunchEnd, config.schedule.lunchEnd);
  config.schedule.workEnd = asClock(section.workEnd, config.schedule.workEnd);
  if (Array.isArray(section.workdays)) {
    const days = section.workdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
    if (days.length > 0) config.schedule.workdays = [...new Set(days)];
  }
  if (typeof section.reminderEnabled === "boolean") config.reminder.enabled = section.reminderEnabled;
  if (typeof section.reminderIntervalMinutes === "number" && Number.isFinite(section.reminderIntervalMinutes) && section.reminderIntervalMinutes >= 15) {
    config.reminder.intervalMinutes = Math.floor(section.reminderIntervalMinutes);
  }
  if (typeof section.showSeconds === "boolean") config.countdown.showSeconds = section.showSeconds;
  if (typeof section.messageStyle === "string" && MESSAGE_STYLES.includes(section.messageStyle)) {
    config.messageStyle = section.messageStyle;
  }
  if (validateConfig(config).some((issue) => issue.path.startsWith("schedule.") && issue.path !== "schedule.workdays")) {
    const fallback = cloneDefaultConfig();
    config.schedule = fallback.schedule;
  }
  return config;
}
function notificationsFromWire(raw) {
  if (typeof raw !== "object" || raw === null) return false;
  return raw.browserNotifications === true;
}

// src/core/reminder.ts
var REMINDER_TITLE = "\u{1F9CD} \u8BE5\u8D77\u6765\u6D3B\u52A8\u4E00\u4E0B\u4E86";
function getReminderFireCount(now, config) {
  if (!config.reminder.enabled) return 0;
  const interval = config.reminder.intervalMinutes;
  if (!Number.isFinite(interval) || interval < 1) return 0;
  if (!isWorkday(now, config)) return 0;
  const b = getDayBoundaries(now, config);
  if (!b) return 0;
  const t = now.getTime();
  if (t < b.workStart.getTime()) return 0;
  const workedMinutes = Math.floor(getWorkedMs(now, config) / MINUTE_MS);
  return Math.floor(workedMinutes / interval);
}
function reminderKey(now, config, fireIndex) {
  const minute = fireIndex * config.reminder.intervalMinutes;
  return `${formatDayStamp(now)}:work-minute:${minute}`;
}
function shouldTriggerReminder(previous, current, state) {
  if (current !== previous + 1) return 0;
  if (state !== "working-morning" && state !== "working-afternoon" && state !== "lunch") return 0;
  return current;
}
function sampleReminderFireCount(previous, current, state) {
  if (previous === -1) return { nextCount: current, fireIndex: 0 };
  return { nextCount: current, fireIndex: shouldTriggerReminder(previous, current, state) };
}
function getNextReminderMs(now, config) {
  if (!config.reminder.enabled) return void 0;
  const interval = config.reminder.intervalMinutes;
  if (!Number.isFinite(interval) || interval < 1) return void 0;
  if (!isWorkday(now, config)) return void 0;
  const b = getDayBoundaries(now, config);
  if (!b) return void 0;
  const t = now.getTime();
  if (t < b.workStart.getTime()) return void 0;
  if (t >= b.workEnd.getTime()) return void 0;
  const intervalMs = interval * MINUTE_MS;
  const worked = getWorkedMs(now, config);
  const total = getTotalWorkMs(config);
  const nextTargetMs = (Math.floor(worked / intervalMs) + 1) * intervalMs;
  if (nextTargetMs > total) return void 0;
  const morningMs = b.lunchStart.getTime() - b.workStart.getTime();
  const targetWallMs = nextTargetMs <= morningMs ? b.workStart.getTime() + nextTargetMs : b.lunchEnd.getTime() + (nextTargetMs - morningMs);
  return Math.max(targetWallMs - t, 0);
}

// src/core/viewmodel.ts
var PHASE_ONE_HOUR_MS = 60 * 6e4;
var PHASE_THIRTY_MIN_MS = 30 * 6e4;
var PHASE_TEN_MIN_MS = 10 * 6e4;
var PHASE_ONE_MIN_MS = 6e4;
function pickScene(state, remainingMs) {
  switch (state) {
    case "day-off":
      return "day-off";
    case "before-work":
      return "before-work";
    case "lunch":
      return "lunch";
    case "off-work":
      return "off-work";
    case "working-morning":
    case "working-afternoon":
      if (remainingMs <= PHASE_ONE_MIN_MS) return "one-minute-left";
      if (remainingMs <= PHASE_TEN_MIN_MS) return "ten-minutes-left";
      if (remainingMs <= PHASE_THIRTY_MIN_MS) return "thirty-minutes-left";
      if (remainingMs <= PHASE_ONE_HOUR_MS) return "one-hour-left";
      return state === "working-morning" ? "morning" : "afternoon";
  }
}
function buildViewModel(now, config, message) {
  const state = getWorkState(now, config);
  const remaining = getRemainingTime(now, config);
  const progress = getWorkProgress(now, config);
  const scene = pickScene(state, remaining.ms);
  const showReminder = state === "working-morning" || state === "working-afternoon" || state === "lunch";
  const b = getDayBoundaries(now, config);
  const configValid = b !== void 0 && b.workStart.getTime() < b.lunchStart.getTime() && b.lunchStart.getTime() < b.lunchEnd.getTime() && b.lunchEnd.getTime() < b.workEnd.getTime();
  return {
    configValid,
    state,
    remainingMs: remaining.ms,
    progress,
    workedMs: getWorkedMs(now, config),
    nextReminderMs: showReminder ? getNextReminderMs(now, config) : void 0,
    message,
    scene
  };
}

// src/core/messages.ts
var normal = {
  "before-work": [
    "\u8DDD\u79BB\u4E0A\u73ED\u8FD8\u6709\u4E00\u70B9\u65F6\u95F4\u3002",
    "\u5148\u5403\u4E2A\u65E9\u996D\u5427\u3002",
    "\u4ECA\u5929\u4E5F\u6309\u70B9\u5F00\u59CB\u3002"
  ],
  morning: [
    "\u4E0A\u5348\u5DE5\u4F5C\u8FDB\u884C\u4E2D\u3002",
    "\u65B0\u7684\u4E00\u5929\uFF0C\u7A33\u6B65\u8FDB\u884C\u3002",
    "\u4E13\u6CE8\u5F53\u4E0B\uFF0C\u6309\u8282\u594F\u6765\u3002"
  ],
  lunch: [
    "\u5348\u4F11\u65F6\u95F4\uFF0C\u597D\u597D\u4F11\u606F\u3002",
    "\u522B\u770B\u4EE3\u7801\uFF0C\u770B\u996D\u3002",
    "\u4E0B\u5348\u8FD8\u6CA1\u5F00\u59CB\uFF0C\u5148\u56DE\u8840\u3002"
  ],
  afternoon: [
    "\u4E0B\u5348\u5DE5\u4F5C\u8FDB\u884C\u4E2D\u3002",
    "\u4ECA\u5929\u5269\u4E0B\u7684\u65F6\u95F4\u4E0D\u591A\u4E86\u3002",
    "\u4FDD\u6301\u8282\u594F\uFF0C\u6B63\u5E38\u6536\u5C3E\u3002"
  ],
  "one-hour-left": [
    "\u8FD8\u6709\u4E00\u4E2A\u5C0F\u65F6\u4E0B\u73ED\u3002",
    "\u6700\u540E\u4E00\u5C0F\u65F6\uFF0C\u9002\u5408\u6536\u5C3E\u3002"
  ],
  "thirty-minutes-left": [
    "\u8FD8\u5269 30 \u5206\u949F\u3002",
    "\u534A\u5C0F\u65F6\u540E\u5C31\u53EF\u4EE5\u8D70\u4E86\u3002"
  ],
  "ten-minutes-left": [
    "\u8FD8\u5269 10 \u5206\u949F\u3002",
    "\u6574\u7406\u4E00\u4E0B\u4ECA\u5929\u7684\u4E1C\u897F\u5427\u3002"
  ],
  "one-minute-left": [
    "\u8FD8\u5269\u4E0D\u5230 1 \u5206\u949F\u3002",
    "\u51C6\u5907\u6536\u5DE5\u3002"
  ],
  "stand-up": [
    "\u5750\u4E86\u4E00\u6BB5\u65F6\u95F4\u4E86\uFF0C\u8D77\u6765\u8D70\u4E24\u5206\u949F\uFF0C\u987A\u4FBF\u559D\u53E3\u6C34\u3002",
    "\u8BE5\u6D3B\u52A8\u4E00\u4E0B\u4E86\uFF0C\u7AD9\u8D77\u6765\u4F38\u5C55\u4F38\u5C55\u3002",
    "\u4F11\u606F\u4E00\u4E0B\u773C\u775B\uFF0C\u8D70\u52A8\u8D70\u52A8\u3002"
  ],
  "off-work": [
    "\u4ECA\u65E5\u5DE5\u4F5C\u5DF2\u7ED3\u675F\u3002",
    "\u4ECA\u5929\u5230\u6B64\u4E3A\u6B62\uFF0C\u665A\u4E0A\u597D\u597D\u4F11\u606F\u3002"
  ],
  "day-off": [
    "\u4ECA\u5929\u4E0D\u662F\u5DE5\u4F5C\u65E5\u3002",
    "\u4ECA\u5929\u4E0D\u4E0A\u73ED\uFF0C\u597D\u597D\u4F11\u606F\u3002"
  ]
};
var cow = {
  "before-work": [
    "\u8DDD\u79BB\u88AB\u8D44\u672C\u5BB6\u5F97\u5230\u4F60\uFF0C\u8FD8\u6709\u4E00\u5C0F\u4F1A\u513F\u3002",
    "\u80FD\u8DD1\u5C31\u8DD1\u3002",
    "\u725B\u9A6C\u5165\u573A\u5012\u8BA1\u65F6\u3002"
  ],
  morning: [
    "\u4ECA\u65E5\u751F\u5B58\u8FDB\u5EA6\u52A0\u8F7D\u4E2D\u3002",
    "\u71AC\u7740\u71AC\u7740\u5C31\u4E60\u60EF\u4E86\u3002",
    "\u725B\u9A6C\u7684\u4E00\u5929\u5F00\u59CB\u4E86\u3002"
  ],
  lunch: [
    "\u5348\u4F11\u662F\u725B\u9A6C\u552F\u4E00\u7684\u5408\u6CD5\u6743\u5229\u3002",
    "\u4E0A\u5348\u5DF2\u7ECF\u7ED3\u675F\u3002\u522B\u770B\u4EE3\u7801\u3002",
    "\u8FD9\u987F\u996D\u662F\u5E94\u5F97\u7684\u3002"
  ],
  afternoon: [
    "\u81EA\u7531\u6B63\u5728\u63A5\u8FD1\u3002",
    "\u4E0B\u5348\u573A\uFF0C\u71AC\u4F4F\u3002",
    "\u80DC\u5229\u7684\u8F6E\u5ED3\u51FA\u73B0\u4E86\u3002"
  ],
  "one-hour-left": [
    "\u8DDD\u79BB\u8D44\u672C\u5BB6\u6682\u65F6\u5931\u53BB\u4F60\uFF0C\u8FD8\u6709\u4E00\u5C0F\u65F6\u3002",
    "\u6700\u540E\u4E00\u4E2A\u5C0F\u65F6\uFF0C\u4E0D\u8981\u5728\u8FD9\u4E2A\u65F6\u5019\u63A5\u5927\u9700\u6C42\u3002"
  ],
  "thirty-minutes-left": [
    "\u4ECA\u5929\u5DF2\u7ECF\u71AC\u8FC7\u5927\u534A\u4E86\u3002\u80DC\u5229\u5728\u671B\u3002",
    "\u8DDD\u79BB\u81EA\u7531\u8FD8\u6709 30 \u5206\u949F\u3002\u5F00\u59CB\u8FDB\u884C\u7CBE\u795E\u4E0A\u7684\u5173\u673A\u3002"
  ],
  "ten-minutes-left": [
    "10 \u5206\u949F\u3002\u73B0\u5728\u51FA\u73B0\u7684\u65B0\u9700\u6C42\uFF0C\u539F\u5219\u4E0A\u5C5E\u4E8E\u660E\u5929\u3002",
    "\u518D\u5750\u4E0B\u53BB\uFF0C\u4F60\u7684\u8170\u51C6\u5907\u5148\u4E0B\u73ED\u4E86\u3002"
  ],
  "one-minute-left": [
    "\u7CFB\u7EDF\u5373\u5C06\u89E3\u9664\u725B\u9A6C\u72B6\u6001\u3002",
    "\u7F30\u7EF3\u5DF2\u89E3\uFF0C\u968F\u65F6\u8DD1\u8DEF\u3002"
  ],
  "stand-up": [
    "\u518D\u5750\u4E0B\u53BB\uFF0C\u4F60\u7684\u8170\u51C6\u5907\u5148\u4E0B\u73ED\u4E86\u3002\u8D77\u6765\u8D70\u4E24\u5206\u949F\u3002",
    "\u725B\u9A6C\u4E5F\u9700\u8981\u52A0\u6C34\u3002\u8D77\u6765\u559D\u53E3\u6C34\u3002",
    "\u4F60\u7684\u6905\u5B50\u5DF2\u7ECF\u5F00\u59CB\u60F3\u4F60\u79BB\u5F00\u5B83\u4E86\u3002"
  ],
  "off-work": [
    "\u4F60\u4ECA\u5929\u5DF2\u7ECF\u5931\u53BB\u4E86\u7EE7\u7EED\u5DE5\u4F5C\u7684\u6743\u9650\u3002",
    "\u725B\u9A6C\u5F52\u5C71\u3002",
    "\u4ECA\u65E5\u4EFD\u7684\u71AC\uFF0C\u5230\u6B64\u7ED3\u675F\u3002"
  ],
  "day-off": [
    "\u4ECA\u5929\u4E0D\u7528\u4E0A\u73ED\u3002\u4F60\u4E3A\u4EC0\u4E48\u6253\u5F00\u4E86 DSH\uFF1F",
    "\u4ECA\u5929\u4E0D\u662F\u5DE5\u4F5C\u65E5\u3002\u8BF7\u7ACB\u5373\u5173\u95ED\u7535\u8111\u3002",
    "\u725B\u9A6C\u4F11\u606F\u65E5\uFF0C\u8BF7\u52FF\u6253\u6270\u3002"
  ]
};
var crazy = {
  "before-work": [
    "\u8B66\u544A\uFF1A\u4E0A\u73ED\u4E8B\u4EF6\u5373\u5C06\u53D1\u751F\u3002",
    "\u7CFB\u7EDF\u68C0\u6D4B\u5230\u5373\u5C06\u5F00\u59CB\u8425\u4E1A\u3002\u65E0\u6CD5\u963B\u6B62\u3002"
  ],
  morning: [
    "\u5458\u5DE5\u5728\u7EBF\u3002\u7075\u9B42\u4E0D\u5728\u7EBF\u3002",
    "\u68C0\u6D4B\u5230\u952E\u76D8\u6D3B\u52A8\u3002\u5224\u5B9A\u4E3A\u5728\u5DE5\u4F5C\u3002",
    "\u4ECA\u65E5\u8425\u4E1A\u4E2D\u3002\u8BF7\u52FF\u6295\u5582\u9700\u6C42\u3002"
  ],
  lunch: [
    "\u5348\u4F11\u534F\u8BAE\u751F\u6548\u3002\u4E00\u5207\u5DE5\u4F5C\u8BF7\u6C42\u5C06\u88AB\u62D2\u7EDD\u3002",
    "\u7CFB\u7EDF\u8FDB\u5165\u4F4E\u529F\u8017\u6A21\u5F0F\u3002\u522B\u53EB\u6211\u3002"
  ],
  afternoon: [
    "\u4E0B\u73ED\u8FDB\u7A0B\u5DF2\u5728\u540E\u53F0\u8FD0\u884C\u3002",
    "\u68C0\u6D4B\u5230\u81EA\u7531\u4FE1\u53F7\u6B63\u5728\u589E\u5F3A\u3002",
    "\u7075\u9B42\u5DF2\u5F00\u59CB\u6253\u5305\u884C\u674E\u3002"
  ],
  "one-hour-left": [
    "\u68C0\u6D4B\u5230\u8DDD\u79BB\u4E0B\u73ED\u53EA\u6709\u4E00\u5C0F\u65F6\u3002\u8FDB\u5165\u9632\u5FA1\u59FF\u6001\u3002",
    "\u6700\u540E 60 \u5206\u949F\u3002\u4EFB\u4F55\u65B0\u9700\u6C42\u90FD\u5C06\u8FDB\u5165\u6392\u961F\u9ED1\u6D1E\u3002"
  ],
  "thirty-minutes-left": [
    "\u68C0\u6D4B\u5230\u8DDD\u79BB\u4E0B\u73ED\u53EA\u6709\u4E09\u5341\u5206\u949F\u3002\u5F00\u59CB\u5173\u95ED\u975E\u5FC5\u8981\u4EBA\u683C\u3002",
    "\u7CBE\u795E\u5173\u673A\u7A0B\u5E8F\uFF1A30%\u2026\u2026"
  ],
  "ten-minutes-left": [
    "\u68C0\u6D4B\u5230\u8DDD\u79BB\u4E0B\u73ED\u53EA\u6709\u5341\u5206\u949F\u3002\u73B0\u5728\u4EFB\u4F55\u8D85\u8FC7\u5341\u5206\u949F\u7684\u4EFB\u52A1\u5747\u5C5E\u4E8E\u975E\u6CD5\u9700\u6C42\u3002",
    "\u6700\u540E 10 \u5206\u949F\u3002\u672C\u5458\u5DE5\u5DF2\u8FDB\u5165\u4E0D\u53EF\u83B7\u53D6\u72B6\u6001\u3002"
  ],
  "one-minute-left": [
    "\u26A0\uFE0F \u7CFB\u7EDF\u5373\u5C06\u89E3\u9664\u725B\u9A6C\u72B6\u6001",
    "\u5012\u8BA1\u65F6\u8FDB\u884C\u4E2D\u3002\u8BF7\u52FF\u5728\u6B64\u523B\u8BF4\u8BDD\u3002"
  ],
  "stand-up": [
    "\u68C0\u6D4B\u5230\u4E45\u5750\u3002\u4F60\u7684\u810A\u690E\u53D1\u6765\u4E00\u6761\u62A5\u9519\u65E5\u5FD7\u3002\u8BF7\u7ACB\u5373\u8D77\u8EAB\u91CD\u542F\u53CC\u817F\u3002",
    "\u8840\u6DB2\u5FAA\u73AF\u670D\u52A1\u5DF2\u505C\u6B62\u54CD\u5E94\u3002\u8D77\u6765\u8D70\u4E24\u5206\u949F\u4EE5\u6062\u590D\u8FDE\u63A5\u3002"
  ],
  "off-work": [
    "SYSTEM ERROR\uFF1A\u5458\u5DE5\u5DF2\u4E0B\u73ED\u3002",
    "\u8BE5\u5458\u5DE5\u5DF2\u4E0D\u5B58\u5728\u3002\u5982\u9700\u5BFB\u627E\uFF0C\u8BF7\u4E8E\u660E\u65E5\u4E0A\u73ED\u65F6\u95F4\u91CD\u8BD5\u3002"
  ],
  "day-off": [
    "\u4ECA\u65E5\u65E0\u8425\u4E1A\u8BA1\u5212\u3002\u4F60\u7684\u51FA\u73B0\u5C5E\u4E8E\u5F02\u5E38\u8BBF\u95EE\u3002",
    "\u68C0\u6D4B\u5230\u975E\u5DE5\u4F5C\u65E5\u767B\u5F55\u3002\u5EFA\u8BAE\u7ACB\u5373\u65AD\u5F00\u4E0E\u5DE5\u4F5C\u7684\u6240\u6709\u8FDE\u63A5\u3002"
  ]
};
var TABLES = { normal, cow, crazy };
function getSceneMessage(scene, style, random = Math.random) {
  const pick = (table) => {
    const list = table[scene];
    if (!list || list.length === 0) return void 0;
    return list[Math.min(Math.floor(random() * list.length), list.length - 1)];
  };
  return pick(TABLES[style] ?? {}) ?? pick(normal) ?? "";
}

// src/client/controller.ts
var STAND_UP_NOTIFICATION_BODY = "\u8D77\u6765\u8D70\u4E24\u5206\u949F\u3002\u987A\u4FBF\u559D\u53E3\u6C34\u3002";
var OFF_WORK_NOTIFICATION_TITLE = "\u{1F389} \u4E0B\u73ED\uFF01";
var OFF_WORK_NOTIFICATION_BODY = "\u4F60\u4ECA\u5929\u5DF2\u7ECF\u5931\u53BB\u4E86\u7EE7\u7EED\u5DE5\u4F5C\u7684\u6743\u9650\u3002";
var REMINDER_LOG_KEY = "dsh-workbuddy:reminder-log";
var WAKE_GAP_MS = 12e4;
var CELEBRATION_MS = 5e3;
function readReminderLog(now) {
  try {
    const raw = localStorage.getItem(REMINDER_LOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.day === "string" && Array.isArray(parsed.keys) && parsed.day === formatDayStamp(now)) {
        return parsed;
      }
    }
  } catch {
  }
  return { day: formatDayStamp(now), keys: [] };
}
function writeReminderLog(log) {
  try {
    localStorage.setItem(REMINDER_LOG_KEY, JSON.stringify(log));
  } catch {
  }
}
var XiabanController = class {
  constructor(ctx, scope) {
    this.config = cloneDefaultConfig();
    this.notificationsWanted = false;
    this.listeners = /* @__PURE__ */ new Set();
    this.timer = null;
    /** 庆祝开始的墙上时刻（0 = 未在庆祝）。结束由 tick 绝对时间判定，不设第二个定时器。 */
    this.celebrationStartMs = 0;
    this.lastTickMs = 0;
    this.lastFireCount = -1;
    this.prevState = null;
    this.lastScene = null;
    this.message = "";
    this.disposed = false;
    /** useSyncExternalStore 的订阅入口（箭头函数保证引用稳定）。 */
    this.subscribe = (listener) => {
      this.listeners.add(listener);
      return () => {
        this.listeners.delete(listener);
      };
    };
    /** useSyncExternalStore 的快照入口。 */
    this.getSnapshot = () => this.snapshot;
    this.onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") this.tick();
    };
    this.scope = scope;
    this.snapshot = {
      vm: buildViewModel(/* @__PURE__ */ new Date(), this.config, ""),
      showSeconds: this.config.countdown.showSeconds,
      panelOpen: false,
      reminder: null,
      celebrating: false
    };
    ctx.effect(() => this.scope.subscribe(() => this.onSettingsChanged()), "xiaban: settings subscription");
    this.onSettingsChanged();
    this.timer = setInterval(() => this.tick(), 1e3);
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", this.onVisibility);
    }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    if (this.timer !== null) clearInterval(this.timer);
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", this.onVisibility);
    }
  }
  togglePanel(open) {
    this.publish({ ...this.snapshot, panelOpen: open ?? !this.snapshot.panelOpen });
  }
  dismissReminder() {
    this.publish({ ...this.snapshot, reminder: null });
  }
  onSettingsChanged() {
    const shot = this.scope.getSnapshot();
    if (shot.status === "ready" && shot.value !== void 0) {
      this.config = configFromWire(shot.value);
      this.notificationsWanted = notificationsFromWire(shot.value);
      if (this.notificationsWanted) void this.ensureNotificationPermission();
    }
    this.tick();
  }
  tick() {
    if (this.disposed) return;
    const now = /* @__PURE__ */ new Date();
    const t = now.getTime();
    const gap = this.lastTickMs === 0 ? 1e3 : t - this.lastTickMs;
    const config = this.config;
    const probe = buildViewModel(now, config, this.message);
    if (probe.scene !== this.lastScene) {
      this.lastScene = probe.scene;
      this.message = getSceneMessage(probe.scene, config.messageStyle);
    }
    const vm = buildViewModel(now, config, this.message);
    let reminder = this.snapshot.reminder;
    const count = getReminderFireCount(now, config);
    const sample = sampleReminderFireCount(this.lastFireCount, count, vm.state);
    this.lastFireCount = sample.nextCount;
    if (sample.fireIndex > 0 && gap <= WAKE_GAP_MS) {
      const key = reminderKey(now, config, sample.fireIndex);
      const log = readReminderLog(now);
      if (!log.keys.includes(key)) {
        log.keys.push(key);
        writeReminderLog(log);
        reminder = { fireIndex: sample.fireIndex, message: getSceneMessage("stand-up", config.messageStyle) };
        this.notify(REMINDER_TITLE, STAND_UP_NOTIFICATION_BODY);
      }
    }
    let celebrating = this.snapshot.celebrating;
    const wasWorking = this.prevState === "working-morning" || this.prevState === "working-afternoon";
    let justOffWork = wasWorking && gap <= WAKE_GAP_MS;
    if (!justOffWork && this.prevState === null) {
      const b = getDayBoundaries(now, config);
      justOffWork = b !== void 0 && isWorkday(now, config) && t > b.workEnd.getTime() && t - b.workEnd.getTime() <= WAKE_GAP_MS;
    }
    if (justOffWork && vm.state === "off-work") {
      celebrating = true;
      this.celebrationStartMs = t;
      this.notify(OFF_WORK_NOTIFICATION_TITLE, OFF_WORK_NOTIFICATION_BODY);
    }
    if (celebrating && this.celebrationStartMs > 0 && t - this.celebrationStartMs >= CELEBRATION_MS) {
      celebrating = false;
      this.celebrationStartMs = 0;
    }
    this.prevState = vm.state;
    this.lastTickMs = t;
    this.publish({ vm, showSeconds: config.countdown.showSeconds, panelOpen: this.snapshot.panelOpen, reminder, celebrating });
  }
  publish(next) {
    this.snapshot = next;
    for (const listener of [...this.listeners]) listener();
  }
  async ensureNotificationPermission() {
    try {
      if (typeof Notification === "undefined") return;
      if (Notification.permission === "default") await Notification.requestPermission();
    } catch {
    }
  }
  notify(title, body) {
    if (!this.notificationsWanted) return;
    try {
      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        new Notification(title, { body });
      }
    } catch {
    }
  }
};

// src/client/styles.ts
var XIABAN_CSS = `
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
/* \u4EFD\u95F4\u8DDD\u7528 margin \u800C\u975E padding\uFF1AoffsetWidth \u4E0D\u542B margin\uFF0CMessageTicker \u6EA2\u51FA\u6D4B\u91CF\u4E0D\u88AB\u95F4\u8DDD\u5E72\u6270\u3002 */
.xb-ticker-text { display: inline-block; flex: none; margin-right: 48px; }
@keyframes xb-ticker-scroll {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
.xb-chip:hover .xb-ticker-inner,
.xb-chip:focus-visible .xb-ticker-inner { animation-play-state: paused; }
/* \u5BBD\u5EA6\u964D\u7EA7\uFF08\u987A\u5E8F\u4E0D\u53EF\u53D8\uFF09\uFF1A<110px \u85CF\u8DD1\u9A6C\u706F\uFF0C<48px \u85CF\u8F68\u9053\u6362\u8FF7\u4F60\u9C7C\u3002
   wide !== true \u7684\u6536\u8D77\u6001\u7531\u7EC4\u4EF6\u76F4\u63A5\u6E32\u67D3\u8FF7\u4F60\u9C7C\uFF0C\u4E0D\u7ECF\u8FC7 query\u3002 */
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

/* ---------- \u8BBE\u7F6E\u5361\u7247\uFF08\u5BF9\u9F50\u5B98\u65B9 PluginCard \u89C2\u611F\uFF1A\u53EF\u6298\u53E0 li \u5361\u7247\uFF09 ---------- */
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

/* ---------- \u8BBE\u7F6E\u5361\u5185\u90E8\u8868\u5355 ---------- */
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
`;

// src/client/useXiaban.ts
var import_react = require("react");
function useXiaban(controller) {
  return (0, import_react.useSyncExternalStore)(controller.subscribe, controller.getSnapshot);
}

// src/client/MessageTicker.tsx
var import_react2 = require("react");
var import_jsx_runtime = require("react/jsx-runtime");
function MessageTicker({ message }) {
  const zoneRef = (0, import_react2.useRef)(null);
  const [overflowing, setOverflowing] = (0, import_react2.useState)(false);
  (0, import_react2.useEffect)(() => {
    const zone = zoneRef.current;
    if (zone === null) return;
    const measure = () => {
      const text = zone.querySelector(".xb-ticker-text");
      setOverflowing(text instanceof HTMLElement && text.offsetWidth > zone.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(zone);
    return () => observer.disconnect();
  }, [message]);
  if (message === "") return null;
  if (!overflowing) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "xb-ticker", ref: zoneRef, "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "xb-ticker-text", children: message }) });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "xb-ticker", ref: zoneRef, "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "xb-ticker-inner", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "xb-ticker-text", children: message }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "xb-ticker-text", children: message })
  ] }, message) });
}

// src/client/layout-compat.ts
function fishProgressPercent(progress) {
  if (!Number.isFinite(progress)) return 0;
  return Math.round(Math.max(0, Math.min(1, progress)) * 100);
}
function resolveDisplayMessage(reminder, vmMessage) {
  return reminder?.message || vmMessage;
}
var XIABAN_OWNED_TARGETS = "[data-xiaban-trigger], [data-xiaban-panel-boundary]";
function hasClosest(target) {
  if (typeof target !== "object" || target === null || !("closest" in target)) return false;
  return typeof target.closest === "function";
}
function isXiabanOwnedTarget(target) {
  return hasClosest(target) && target.closest(XIABAN_OWNED_TARGETS) !== null;
}
function bindPanelDismissal(target, onDismiss) {
  const onPointerDown = (event) => {
    if (!isXiabanOwnedTarget(event.target)) onDismiss();
  };
  const onKeyDown = (event) => {
    if ("key" in event && event.key === "Escape") onDismiss();
  };
  target.addEventListener("pointerdown", onPointerDown, true);
  target.addEventListener("keydown", onKeyDown);
  return () => {
    target.removeEventListener("pointerdown", onPointerDown, true);
    target.removeEventListener("keydown", onKeyDown);
  };
}

// src/client/XiabanChip.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function compactCountdown(ms, showSeconds) {
  const full = formatCountdown(ms).replace(/ : /g, ":");
  return showSeconds ? full : full.slice(0, 5);
}
function stateGlyph(vm) {
  switch (vm.state) {
    case "before-work":
      return "\u2615";
    case "working-morning":
      return "\u{1F402}";
    case "working-afternoon":
      return "\u{1F41F}";
    case "lunch":
      return "\u{1F35A}";
    case "off-work":
      return "\u{1F389}";
    case "day-off":
      return "\u{1F60E}";
  }
}
function chipLabel(vm, showSeconds) {
  const time = compactCountdown(vm.remainingMs, showSeconds);
  switch (vm.state) {
    case "before-work":
      return time + " \u540E\u4E0A\u73ED";
    case "working-morning":
    case "working-afternoon":
      return time + " \u540E\u4E0B\u73ED";
    case "lunch":
      return time + " \u540E\u7EE7\u7EED";
    case "off-work":
      return "\u5DF2\u4E0B\u73ED";
    case "day-off":
      return "\u4ECA\u5929\u4E0D\u4E0A\u73ED";
  }
}
function XiabanChip({ wide, controller }) {
  const snap = useXiaban(controller);
  const vm = snap.vm;
  const message = resolveDisplayMessage(snap.reminder, vm.message);
  const status = chipLabel(vm, snap.showSeconds);
  const label = message === "" ? status : status + "\uFF0C" + message;
  const open = () => controller.togglePanel();
  if (wide !== true) {
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "button",
      {
        className: "xb-chip-rail xb-chip-compact",
        "data-xiaban-trigger": true,
        "aria-label": label,
        title: label,
        onClick: open,
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "xb-minifish", "aria-hidden": "true", children: "\u{1F41F}" })
      }
    );
  }
  const percent = fishProgressPercent(vm.progress);
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("button", { className: "xb-chip", "data-xiaban-trigger": true, "aria-label": label, title: label, onClick: open, children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
      "span",
      {
        className: "xb-fish-zone",
        role: "progressbar",
        "aria-label": "\u4ECA\u65E5\u751F\u5B58\u8FDB\u5EA6",
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": percent,
        children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "xb-fish-track", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "xb-fish-fill", style: { width: percent + "%" }, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "xb-fish", "aria-hidden": "true", children: "\u{1F41F}" }) }) })
      }
    ),
    message !== "" && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "xb-ticker-zone", children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(MessageTicker, { message }) }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: "xb-minifish xb-minifish-fallback", "aria-hidden": "true", children: "\u{1F41F}" })
  ] });
}

// src/client/XiabanOverlay.tsx
var import_react3 = require("react");

// src/client/ProgressBar.tsx
var import_jsx_runtime3 = require("react/jsx-runtime");
function ProgressBar({ percent, label }) {
  const now = Math.max(0, Math.min(100, Math.round(percent)));
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
    "span",
    {
      className: "xb-bar",
      role: "progressbar",
      "aria-label": label,
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": now,
      children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: "xb-bar-fill", style: { width: now + "%" } })
    }
  );
}

// src/client/XiabanPanel.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
function sceneTitle(vm) {
  switch (vm.scene) {
    case "before-work":
      return "\u2615 \u8DDD\u79BB\u4E0A\u73ED\u8FD8\u6709";
    case "morning":
      return "\u{1F402} \u4ECA\u65E5\u751F\u5B58\u8FDB\u5EA6";
    case "lunch":
      return "\u{1F35A} \u5348\u4F11\u4E2D";
    case "afternoon":
      return "\u{1F41F} \u4E0B\u5348\u573A";
    case "one-hour-left":
      return "\u{1F440} \u6700\u540E\u4E00\u4E2A\u5C0F\u65F6";
    case "thirty-minutes-left":
      return "\u{1F3C3} \u4E09\u5341\u5206\u949F\u51B2\u523A";
    case "ten-minutes-left":
      return "\u{1F6AA} \u6700\u540E\u5341\u5206\u949F";
    case "one-minute-left":
      return "\u{1F680} \u51C6\u5907\u8DD1\u8DEF";
    case "off-work":
      return "\u2705 \u4ECA\u65E5\u5DE5\u4F5C\u5DF2\u7ED3\u675F";
    case "day-off":
      return "\u{1F60E} \u4ECA\u5929\u4E0D\u7528\u4E0A\u73ED";
    case "stand-up":
      return stateGlyph(vm) + " \u4ECA\u65E5\u751F\u5B58\u8FDB\u5EA6";
  }
}
function countdownCaption(vm) {
  switch (vm.state) {
    case "before-work":
      return "\u8DDD\u79BB\u4E0A\u73ED";
    case "lunch":
      return "\u8DDD\u79BB\u7EE7\u7EED\u4E0A\u73ED";
    case "off-work":
      return "\u5DF2\u7ECF\u4E0B\u73ED";
    case "day-off":
      return "";
    default:
      return "\u8DDD\u79BB\u4E0B\u73ED";
  }
}
function XiabanPanel({ vm, showSeconds, onClose }) {
  const percent = Math.round(vm.progress * 100);
  const isWorking = vm.state === "working-morning" || vm.state === "working-afternoon";
  const lastMinute = isWorking && vm.remainingMs <= 6e4;
  const lastTenSeconds = isWorking && vm.remainingMs <= 1e4;
  if (lastTenSeconds) {
    const seconds = splitDuration(vm.remainingMs).s;
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-panel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-panel-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: sceneTitle(vm) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { className: "xb-panel-close", onClick: onClose, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-run", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("hr", { className: "xb-run-rule" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-giant", children: seconds }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-run-label", children: "\u51C6\u5907\u8DD1\u8DEF" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("hr", { className: "xb-run-rule" })
      ] })
    ] });
  }
  if (lastMinute) {
    return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-panel", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-panel-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: sceneTitle(vm) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { className: "xb-panel-close", onClick: onClose, children: "\u2715" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-run", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("hr", { className: "xb-run-rule" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-big", children: formatCountdown(vm.remainingMs) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-run-label", children: "\u51C6\u5907\u8DD1\u8DEF" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("hr", { className: "xb-run-rule" })
      ] }),
      vm.message !== "" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-message", children: vm.message })
    ] });
  }
  const countdownText = vm.state === "off-work" && !showSeconds ? formatCountdown(vm.remainingMs).slice(0, 5) : formatCountdown(vm.remainingMs);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-panel", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-panel-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: sceneTitle(vm) }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("button", { className: "xb-panel-close", onClick: onClose, children: "\u2715" })
    ] }),
    !vm.configValid && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-settings-error", role: "alert", children: "\u65F6\u95F4\u8868\u914D\u7F6E\u6709\u8BEF\uFF0C\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u68C0\u67E5\u4E0A\u4E0B\u73ED\u4E0E\u5348\u4F11\u65F6\u95F4\u3002" }),
    countdownCaption(vm) !== "" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-caption", children: countdownCaption(vm) }),
    vm.state !== "day-off" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-big", children: countdownText }),
    (isWorking || vm.state === "off-work" || vm.state === "lunch") && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-bar-block", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: "xb-bar-label", children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: "\u4ECA\u65E5\u751F\u5B58\u8FDB\u5EA6" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("span", { children: [
          percent,
          "%"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(ProgressBar, { percent, label: "\u4ECA\u65E5\u751F\u5B58\u8FDB\u5EA6" })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("dl", { className: "xb-rows", children: [
      isWorking && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { children: "\u5DF2\u5DE5\u4F5C" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dd", { children: formatHoursMinutes(vm.workedMs) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { children: "\u5269\u4F59" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dd", { children: formatHoursMinutes(vm.remainingMs) })
      ] }),
      vm.state === "lunch" && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { children: "\u4E0A\u5348\u5DF2\u5DE5\u4F5C" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dd", { children: formatHoursMinutes(vm.workedMs) })
      ] }),
      vm.nextReminderMs !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { children: "\u4E0B\u4E00\u6B21\u8D77\u6765\u8D70\u8D70" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("dd", { children: [
          Math.max(1, Math.ceil(vm.nextReminderMs / 6e4)),
          " min"
        ] })
      ] }),
      vm.state === "day-off" && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dt", { children: "\u5B89\u6392" }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("dd", { children: "\u65E0" })
      ] })
    ] }),
    vm.message !== "" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: "xb-message", children: vm.message })
  ] });
}

// src/client/XiabanOverlay.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var CONFETTI = ["\u{1F389}", "\u2728", "\u{1F38A}", "\u{1F388}", "\u2B50"];
function Celebration({ message }) {
  const pieces = (0, import_react3.useMemo)(() => {
    const list = [];
    for (let i = 0; i < 22; i += 1) {
      list.push({
        left: Math.random() * 100,
        delay: Math.random() * 1.6,
        duration: 2.2 + Math.random() * 1.8,
        emoji: CONFETTI[i % CONFETTI.length]
      });
    }
    return list;
  }, []);
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "xb-celebrate", children: [
    pieces.map((piece, index) => /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      "span",
      {
        className: "xb-confetti-piece",
        style: {
          left: piece.left + "%",
          animationDelay: piece.delay + "s",
          animationDuration: piece.duration + "s"
        },
        children: piece.emoji
      },
      index
    )),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { children: "\u{1F389}\u{1F389}\u{1F389}\u{1F389}\u{1F389}\u{1F389}\u{1F389}\u{1F389}" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "xb-celebrate-title", children: "\u4E0B \u73ED \uFF01" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "xb-celebrate-sub", children: message !== "" ? message : "\u4F60\u4ECA\u5929\u5DF2\u7ECF\u5931\u53BB\u4E86\u7EE7\u7EED\u5DE5\u4F5C\u7684\u6743\u9650\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "xb-celebrate-bar", children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(ProgressBar, { percent: 100, label: "\u4ECA\u65E5\u751F\u5B58\u8FDB\u5EA6" }) })
  ] });
}
function ReminderCard({ reminder, onDone }) {
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "xb-reminder", children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "xb-reminder-title", children: REMINDER_TITLE }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "xb-reminder-body", children: reminder.message !== "" ? reminder.message : "\u8D77\u6765\u8D70\u4E24\u5206\u949F\u3002\u987A\u4FBF\u559D\u53E3\u6C34\u3002" }),
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("button", { className: "xb-btn", onClick: onDone, children: "\u77E5\u9053\u4E86" })
  ] });
}
function XiabanOverlay({ controller }) {
  const snap = useXiaban(controller);
  (0, import_react3.useEffect)(() => {
    if (!snap.panelOpen || typeof document === "undefined") return;
    return bindPanelDismissal(document, () => controller.togglePanel(false));
  }, [controller, snap.panelOpen]);
  const empty = !snap.panelOpen && snap.reminder === null && !snap.celebrating;
  if (empty) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: "xb-overlay-root", children: [
    snap.celebrating && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(Celebration, { message: snap.vm.message }),
    snap.reminder !== null && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(ReminderCard, { reminder: snap.reminder, onDone: () => controller.dismissReminder() }),
    snap.panelOpen && /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("div", { className: "xb-panel-boundary", "data-xiaban-panel-boundary": true, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      XiabanPanel,
      {
        vm: snap.vm,
        showSeconds: snap.showSeconds,
        onClose: () => controller.togglePanel(false)
      }
    ) })
  ] });
}

// src/client/XiabanSettingsCard.tsx
var import_react4 = require("react");

// src/client/save.ts
function reconcileEditorState(current, value, revision) {
  if (diffSaveOps(current.draft, current.base).length === 0) {
    return { draft: value, base: value, revision };
  }
  if (diffSaveOps(current.base, value).length === 0) {
    return { ...current, revision: revision ?? current.revision };
  }
  return current;
}
function completeEditorSave(current, submitted) {
  return { ...current, base: submitted };
}
function diffSaveOps(draft, value) {
  const ops = [];
  for (const field of Object.keys(draft)) {
    if (JSON.stringify(draft[field]) !== JSON.stringify(value[field])) {
      ops.push({ op: "set", path: [field], value: draft[field] });
    }
  }
  return ops;
}
function interpretMutateResponse(response) {
  if (typeof response !== "object" || response === null) {
    return { kind: "error", reason: "\u8BBE\u7F6E\u670D\u52A1\u6CA1\u6709\u8FD4\u56DE\u6709\u6548\u54CD\u5E94\u3002" };
  }
  const envelope = response;
  if (envelope.result && envelope.result.ok === true) return { kind: "ok" };
  if (envelope.error !== void 0) {
    const message = errorText(envelope.error);
    if (errorCode(envelope.error) === "SETTINGS_CONFLICT" || /revision/i.test(message) || /SettingsConflictError/i.test(message)) {
      return { kind: "conflict", reason: message };
    }
    return { kind: "rejected", reason: message };
  }
  if (envelope.result && envelope.result.ok === false) {
    return { kind: "rejected", reason: "\u5BBF\u4E3B\u62D2\u7EDD\u4E86\u8FD9\u6B21\u5199\u5165\u3002" };
  }
  return { kind: "error", reason: "\u8BBE\u7F6E\u670D\u52A1\u8FD4\u56DE\u4E86\u65E0\u6CD5\u8BC6\u522B\u7684\u54CD\u5E94\u3002" };
}
function errorText(error) {
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null) {
    const e = error;
    if (typeof e.message === "string" && e.message.length > 0) return e.message;
  }
  return String(error);
}
function errorCode(error) {
  if (typeof error === "object" && error !== null) {
    const code = error.code;
    if (typeof code === "string") return code;
  }
  return void 0;
}

// src/namespace.ts
var XIABAN_SETTINGS_NAMESPACE = "xiaban";

// src/client/XiabanSettingsCard.tsx
var import_jsx_runtime6 = require("react/jsx-runtime");
var DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
var DAY_LABELS = {
  1: "\u5468\u4E00",
  2: "\u5468\u4E8C",
  3: "\u5468\u4E09",
  4: "\u5468\u56DB",
  5: "\u5468\u4E94",
  6: "\u5468\u516D",
  0: "\u5468\u65E5"
};
var STYLE_LABELS = [
  { value: "normal", label: "\u6B63\u5E38" },
  { value: "cow", label: "\u725B\u9A6C" },
  { value: "crazy", label: "\u53D1\u75AF" }
];
function sameWire(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}
function Chevron({ open }) {
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
    "svg",
    {
      className: open ? "xb-card-chevron xb-card-chevron-open" : "xb-card-chevron",
      width: "14",
      height: "14",
      viewBox: "0 0 14 14",
      fill: "none",
      "aria-hidden": "true",
      children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("path", { d: "M2.5 5L7 9.5L11.5 5", stroke: "currentColor", strokeWidth: "1.4", strokeLinecap: "round", strokeLinejoin: "round" })
    }
  );
}
function XiabanSettingsCard({ scope, api }) {
  const subscribe = (0, import_react4.useCallback)((listener) => scope.subscribe(listener), [scope]);
  const getSnapshot = (0, import_react4.useCallback)(() => scope.getSnapshot(), [scope]);
  const snap = (0, import_react4.useSyncExternalStore)(subscribe, getSnapshot);
  if (snap.status === "loading") {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("li", { className: "xb-card", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-card-body", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "xb-card-readonly", children: "\u8BBE\u7F6E\u52A0\u8F7D\u4E2D\u2026" }) }) });
  }
  if (snap.status === "unavailable" || snap.value === void 0) {
    return null;
  }
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(SettingsCard, { api, value: snap.value, writable: snap.writable, revision: snap.revision });
}
function SettingsCard({ api, value, writable, revision }) {
  const [open, setOpen] = (0, import_react4.useState)(false);
  const [editor, setEditor] = (0, import_react4.useState)(() => ({ draft: value, base: value, revision }));
  const [saving, setSaving] = (0, import_react4.useState)(false);
  const [errors, setErrors] = (0, import_react4.useState)([]);
  const [failed, setFailed] = (0, import_react4.useState)(null);
  const [savedFlash, setSavedFlash] = (0, import_react4.useState)(false);
  const [notice, setNotice] = (0, import_react4.useState)("");
  const flashTimer = (0, import_react4.useRef)(null);
  const { draft, base, revision: baseRevision } = editor;
  const dirty = !sameWire(draft, base);
  (0, import_react4.useEffect)(() => {
    setEditor((current) => reconcileEditorState(current, value, revision));
  }, [revision, value]);
  (0, import_react4.useEffect)(() => () => {
    if (flashTimer.current !== null) clearTimeout(flashTimer.current);
  }, []);
  const set = (field, fieldValue) => {
    setEditor((current) => ({
      ...current,
      draft: { ...current.draft, [field]: fieldValue }
    }));
    setErrors([]);
    setFailed(null);
    setSavedFlash(false);
  };
  const toggleDay = (day) => {
    const days = draft.workdays.includes(day) ? draft.workdays.filter((d) => d !== day) : [...draft.workdays, day];
    set("workdays", days);
  };
  const save = async () => {
    const issues = validateWireDraft(draft);
    if (issues.length > 0) {
      setErrors(issues.map((issue) => issue.message));
      return;
    }
    const ops = diffSaveOps(draft, base);
    if (ops.length === 0) return;
    if (baseRevision === void 0) {
      setFailed("\u65E0\u6CD5\u786E\u8BA4\u5F53\u524D\u8BBE\u7F6E\u7248\u672C\uFF0C\u8BF7\u5237\u65B0\u8BBE\u7F6E\u9875\u540E\u91CD\u8BD5\u3002");
      return;
    }
    const submittedDraft = draft;
    setSaving(true);
    setErrors([]);
    setFailed(null);
    setSavedFlash(false);
    try {
      if (submittedDraft.browserNotifications && typeof Notification !== "undefined" && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      const response = await api.settings.mutate({
        ns: XIABAN_SETTINGS_NAMESPACE,
        ops,
        expectedRevision: baseRevision
      });
      const outcome = interpretMutateResponse(response);
      if (outcome.kind === "ok") {
        setEditor((current) => completeEditorSave(current, submittedDraft));
        setSavedFlash(true);
        if (flashTimer.current !== null) clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(() => setSavedFlash(false), 2e3);
        if (submittedDraft.browserNotifications && typeof Notification !== "undefined" && Notification.permission === "denied") {
          setNotice("\u6D4F\u89C8\u5668\u963B\u6B62\u4E86\u901A\u77E5\u6743\u9650\uFF0C\u7CFB\u7EDF\u901A\u77E5\u4E0D\u4F1A\u5F39\u51FA\uFF08\u9875\u9762\u5185\u63D0\u9192\u4E0D\u53D7\u5F71\u54CD\uFF09\u3002");
        }
      } else if (outcome.kind === "conflict") {
        setFailed("\u8BBE\u7F6E\u521A\u88AB\u5176\u4ED6\u7AEF\u4FEE\u6539\u8FC7\uFF08" + outcome.reason + "\uFF09\u3002\u8BF7\u653E\u5F03\u8349\u7A3F\uFF0C\u57FA\u4E8E\u6700\u65B0\u503C\u91CD\u65B0\u4FEE\u6539\u3002");
      } else {
        setFailed(outcome.reason);
      }
    } catch (error) {
      setFailed("\u4FDD\u5B58\u8BF7\u6C42\u5931\u8D25\uFF1A" + String(error));
    } finally {
      setSaving(false);
    }
  };
  const discard = () => {
    setEditor({ draft: value, base: value, revision });
    setErrors([]);
    setFailed(null);
    setSavedFlash(false);
    setNotice("");
  };
  const ariaLabel = (open ? "\u6536\u8D77\u8BBE\u7F6E" : "\u5C55\u5F00\u8BBE\u7F6E") + ": \u4E0B\u73ED\u5012\u8BA1\u65F6";
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("li", { className: open ? "xb-card xb-card-open" : "xb-card", children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)(
      "button",
      {
        type: "button",
        className: "xb-card-header",
        "aria-expanded": open,
        "aria-label": ariaLabel,
        onClick: () => setOpen(!open),
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("span", { className: "xb-card-headtext", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "xb-card-name", children: "\u4E0B\u73ED\u5012\u8BA1\u65F6" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "xb-card-desc", children: "\u5DE5\u4F5C\u65F6\u95F4\u3001\u5DE5\u4F5C\u65E5\u3001\u4E45\u5750\u63D0\u9192\u4E0E\u6587\u6848\u98CE\u683C" })
          ] }),
          dirty && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "xb-card-pending", children: "\u672A\u4FDD\u5B58" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(Chevron, { open })
        ]
      }
    ),
    open && /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-card-body", children: [
      !writable && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "xb-card-readonly", role: "status", children: "\u5F53\u524D\u8BBE\u7F6E\u6587\u6863\u53EA\u8BFB\uFF0C\u65E0\u6CD5\u4FDD\u5B58\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-form", children: [
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-settings-legend", children: "\u5DE5\u4F5C\u65F6\u95F4" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { htmlFor: "xb-f-workStart", children: "\u4E0A\u73ED" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { id: "xb-f-workStart", className: "xb-input", type: "time", value: draft.workStart, onChange: (e) => set("workStart", e.target.value) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { htmlFor: "xb-f-lunchStart", children: "\u5348\u4F11" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { id: "xb-f-lunchStart", className: "xb-input", type: "time", value: draft.lunchStart, onChange: (e) => set("lunchStart", e.target.value) }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { "aria-hidden": "true", children: "\u2192" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { id: "xb-f-lunchEnd", "aria-label": "\u5348\u4F11\u7ED3\u675F", className: "xb-input", type: "time", value: draft.lunchEnd, onChange: (e) => set("lunchEnd", e.target.value) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { htmlFor: "xb-f-workEnd", children: "\u4E0B\u73ED" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { id: "xb-f-workEnd", className: "xb-input", type: "time", value: draft.workEnd, onChange: (e) => set("workEnd", e.target.value) })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-settings-legend", children: "\u5DE5\u4F5C\u65E5" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-days", children: DAY_ORDER.map((day) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { className: draft.workdays.includes(day) ? "xb-day xb-day-on" : "xb-day", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { type: "checkbox", checked: draft.workdays.includes(day), onChange: () => toggleDay(day) }),
            DAY_LABELS[day]
          ] }, day)) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-settings-legend", children: "\u4E45\u5750\u63D0\u9192" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { htmlFor: "xb-f-reminderEnabled", children: "\u63D0\u9192\u5F00\u5173" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { id: "xb-f-reminderEnabled", type: "checkbox", checked: draft.reminderEnabled, onChange: (e) => set("reminderEnabled", e.target.checked) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { htmlFor: "xb-f-interval", children: "\u63D0\u9192\u95F4\u9694" }),
            "\u6BCF",
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
              "input",
              {
                id: "xb-f-interval",
                className: "xb-input xb-input-number",
                type: "number",
                min: 15,
                step: 5,
                value: draft.reminderIntervalMinutes,
                onChange: (e) => set("reminderIntervalMinutes", Number(e.target.value))
              }
            ),
            "\u4E2A\u6709\u6548\u5DE5\u4F5C\u5206\u949F\uFF08\u5348\u4F11\u4E0D\u8BA1\u5165\uFF09"
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-settings-legend", children: "\u663E\u793A\u4E0E\u6587\u6848" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { htmlFor: "xb-f-showSeconds", children: "\u5012\u8BA1\u65F6\u663E\u793A\u79D2" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { id: "xb-f-showSeconds", type: "checkbox", checked: draft.showSeconds, onChange: (e) => set("showSeconds", e.target.checked) })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { children: "\u6587\u6848\u98CE\u683C" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-radio-row", children: STYLE_LABELS.map((style) => /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("label", { children: [
              /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
                "input",
                {
                  type: "radio",
                  name: "xb-message-style",
                  checked: draft.messageStyle === style.value,
                  onChange: () => set("messageStyle", style.value)
                }
              ),
              style.label
            ] }, style.value)) })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-group", children: [
          /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-settings-legend", children: "\u7CFB\u7EDF\u901A\u77E5\uFF08\u53EF\u9009\uFF09" }),
          /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-settings-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("label", { htmlFor: "xb-f-browserNotifications", children: "\u6D4F\u89C8\u5668\u901A\u77E5" }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("input", { id: "xb-f-browserNotifications", type: "checkbox", checked: draft.browserNotifications, onChange: (e) => set("browserNotifications", e.target.checked) }),
            /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { className: "xb-settings-note", children: "\u9ED8\u8BA4\u5173\u95ED\uFF1B\u4E45\u5750\u4E0E\u4E0B\u73ED\u65F6\u63A8\u9001\u7CFB\u7EDF\u901A\u77E5" })
          ] })
        ] }),
        errors.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-settings-error", role: "alert", children: errors.join("\n") }),
        notice !== "" && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: "xb-settings-note", children: notice })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: "xb-card-footer", children: [
        failed !== null && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "xb-card-failed", role: "alert", children: failed }),
        failed === null && savedFlash && /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: "xb-card-saved", role: "status", children: "\u5DF2\u4FDD\u5B58" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "xb-card-discard", disabled: !dirty || saving, onClick: discard, children: "\u653E\u5F03" }),
        /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("button", { type: "button", className: "xb-card-save", disabled: !dirty || saving || !writable, onClick: save, children: saving ? "\u4FDD\u5B58\u4E2D\u2026" : "\u4FDD\u5B58" })
      ] })
    ] })
  ] });
}

// src/client/index.ts
var CSS_TAG_ID = "dsh-workbuddy/xiaban.css";
if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(CSS_TAG_ID) + "]") === null) {
  const tag = document.createElement("style");
  tag.dataset.plugin = "dsh-workbuddy";
  tag.dataset.pluginCss = CSS_TAG_ID;
  tag.textContent = XIABAN_CSS;
  document.head.appendChild(tag);
}
var inject = ["slots", "connection", "remote", "settingsScope"];
function apply(ctx) {
  const scope = ctx.settingsScope.bind({ namespace: XIABAN_SETTINGS_NAMESPACE });
  const api = ctx.get("connection").api;
  const controller = new XiabanController(ctx, scope);
  ctx.effect(() => () => controller.dispose(), "xiaban: controller lifecycle");
  ctx.slots.inject("sidebar.footer.action", () => ctx.slots.register({
    name: "sidebar.footer.action",
    id: "xiaban",
    order: 100,
    inject: () => ({
      controller
    })
  }, XiabanChip));
  ctx.slots.inject("shell.overlay", () => ctx.slots.register({
    name: "shell.overlay",
    id: "xiaban",
    order: 100,
    inject: () => ({ controller })
  }, XiabanOverlay));
  ctx.slots.inject("settings.plugin.item", () => ctx.slots.register({
    name: "settings.plugin.item",
    key: XIABAN_SETTINGS_NAMESPACE,
    inject: () => ({ scope, api })
  }, XiabanSettingsCard));
}

		return module.exports;
	},
});
