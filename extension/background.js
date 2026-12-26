/* Purpose · Edge 使用计时
 *
 * 只读取 chrome.windows 中“是否存在普通浏览器窗口”，不读取标签页、网址、标题或历史记录。
 * 只要 Edge 至少有一个普通窗口（包括最小化）就累计；最后一个普通窗口关闭后暂停。
 * 数据只写入 chrome.storage.local；统一按北京时间 0 点切日，跨午夜自动拆到两天。
 */
'use strict';

const STORE_KEY = 'purposeEdgeUsageV1';
const SESSION_KEY = 'purposeEdgeUsageSession';
const HEARTBEAT_ALARM = 'purpose-usage-heartbeat';
const BEIJING_OFFSET_MS = 8 * 60 * 60 * 1000;

function localDayKey(timestamp) {
  return new Date(timestamp + BEIJING_OFFSET_MS).toISOString().slice(0, 10);
}

function emptyState() {
  return {
    version: 1,
    open: false,
    openSince: 0,
    lastSeenAt: 0,
    todayKey: '',
    todayMs: 0,
    days: {}
  };
}

async function loadState() {
  const stored = await chrome.storage.local.get(STORE_KEY);
  const raw = stored[STORE_KEY];
  if (!raw || typeof raw !== 'object') return emptyState();
  const days = {};
  if (raw.days && typeof raw.days === 'object') {
    for (const [key, value] of Object.entries(raw.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key) && Number.isFinite(value) && value > 0) {
        days[key] = Math.floor(value);
      }
    }
  }
  return {
    version: 1,
    open: raw.open === true,
    openSince: Number.isFinite(raw.openSince) ? raw.openSince : 0,
    lastSeenAt: Number.isFinite(raw.lastSeenAt) ? raw.lastSeenAt : 0,
    todayKey: typeof raw.todayKey === 'string' ? raw.todayKey : '',
    todayMs: Number.isFinite(raw.todayMs) ? raw.todayMs : 0,
    days
  };
}

async function saveState(state) {
  await chrome.storage.local.set({ [STORE_KEY]: state });
}

/* 把 [start, end) 按北京时间 0 点拆开，每段计入对应日期。 */
function addDuration(state, start, end) {
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
  let cursor = start;
  while (cursor < end) {
    const date = new Date(cursor + BEIJING_OFFSET_MS);
    const nextMidnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1) - BEIJING_OFFSET_MS;
    const segmentEnd = Math.min(end, nextMidnight);
    if (segmentEnd > cursor) {
      const key = localDayKey(cursor);
      state.days[key] = (state.days[key] || 0) + Math.floor(segmentEnd - cursor);
    }
    cursor = segmentEnd;
  }
}

async function hasBrowserWindow() {
  const windows = await chrome.windows.getAll({ windowTypes: ['normal'] });
  return windows.some((win) => win.type === 'normal');
}

let queue = Promise.resolve();

/* 所有状态变更串行执行，避免 onCreated / onRemoved / alarm 同时到达时重复累计。 */
function serialized(task) {
  const run = queue.then(task, task);
  queue = run.catch(() => {});
  return run;
}

async function syncNow(reason) {
  return serialized(async () => {
    const now = Date.now();
    const openNow = await hasBrowserWindow();
    const state = await loadState();
    const session = await chrome.storage.session.get(SESSION_KEY);
    const isNewSession = !session[SESSION_KEY];
    if (isNewSession) {
      /* storage.session 会在 Edge 完全退出后清空。
         若上次异常退出留下 open=true，只结算到上次心跳，绝不把关机期间算进去。 */
      if (state.open) {
        state.open = false;
        state.openSince = 0;
      }
      await chrome.storage.session.set({ [SESSION_KEY]: crypto.randomUUID() });
    }

    if (openNow) {
      if (state.open) {
        const last = state.lastSeenAt || now;
        if (now > last) addDuration(state, last, now);
        else if (now < last) state.lastSeenAt = now;
      } else {
        state.open = true;
        state.openSince = now;
      }
      state.lastSeenAt = now;
    } else if (state.open) {
      const last = state.lastSeenAt || now;
      if (now > last) addDuration(state, last, now);
      state.open = false;
      state.openSince = 0;
      state.lastSeenAt = now;
    }

    state.todayKey = localDayKey(now);
    state.todayMs = state.days[state.todayKey] || 0;
    await saveState(state);
    return state;
  });
}

async function getUsagePayload() {
  const state = await syncNow('query');
  const now = Date.now();
  const todayKey = localDayKey(now);
  return {
    now,
    todayKey,
    isOpen: state.open === true,
    todayMs: state.days[todayKey] || 0,
    days: Object.entries(state.days).map(([date, ms]) => ({ date, ms }))
  };
}

async function ensureAlarm() {
  try {
    const existing = await chrome.alarms.get(HEARTBEAT_ALARM);
    if (!existing) {
      await chrome.alarms.create(HEARTBEAT_ALARM, { delayInMinutes: 0.5, periodInMinutes: 0.5 });
    }
  } catch (_) { /* 心跳失败不影响窗口事件触发时的结算 */ }
}

function scheduleSync(reason) {
  syncNow(reason).catch(() => {});
  ensureAlarm().catch(() => {});
}

chrome.runtime.onInstalled.addListener(() => scheduleSync('installed'));
chrome.runtime.onStartup.addListener(() => scheduleSync('startup'));
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === HEARTBEAT_ALARM) scheduleSync('heartbeat');
});
chrome.windows.onCreated.addListener((win) => {
  if (win && win.type === 'normal') scheduleSync('window-created');
});
chrome.windows.onRemoved.addListener(() => scheduleSync('window-removed'));

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== 'purpose-usage-get') return false;
  getUsagePayload()
    .then((result) => sendResponse({ ok: true, result }))
    .catch((error) => sendResponse({ ok: false, error: String((error && error.message) || error) }));
  return true;
});

/* 后台被任意事件唤醒时顺手补上心跳定时器。 */
ensureAlarm().catch(() => {});
