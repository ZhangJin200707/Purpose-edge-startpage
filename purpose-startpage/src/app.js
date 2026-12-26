/* ============================================================
   Purpose · 离线个人起始页
   纯原生 JavaScript：无框架、无网络请求、无第三方依赖。
   ============================================================ */
(function () {
  'use strict';

  /* ------------------------------------------------------------
     常量
     ------------------------------------------------------------ */
  let ROWS = 4;
  let COLS = 6;
  let TILE_COUNT = ROWS * COLS;
  const MIN_ROWS = 1;
  const MAX_ROWS = 10;
  const MIN_COLS = 1;
  const MAX_COLS = 12;
  const MAX_TILES = 120;
  const LAYOUT_PRESETS = [
    { cols: 6, rows: 4, label: '6 列 × 4 行', note: '默认' },
    { cols: 8, rows: 3, label: '8 列 × 3 行', note: '宽屏' },
    { cols: 5, rows: 5, label: '5 列 × 5 行', note: '方阵' },
    { cols: 8, rows: 5, label: '8 列 × 5 行', note: '密集' },
    { cols: 6, rows: 2, label: '6 列 × 2 行', note: '专注' }
  ];
  const MAX_NAME = 18;
  const MAX_EMOJI_GRAPHEMES = 4;
  const MAX_ICON_INPUT_BYTES = 16 * 1024 * 1024;
  const MAX_ICON_EDGE = 160;
  const MAX_ICON_DATAURL = 400000;
  const MAX_IMAGE_BYTES = 80 * 1024 * 1024;
  const MAX_VIDEO_BYTES = 500 * 1024 * 1024;
  const THEME_LUMA_THRESHOLD = 135;

  /* 新版使用独立命名空间：即使 Edge 把本地 file:// 页面放在同一个存储区，
     也不会读写旧版页面正在使用的方格、背景或 IndexedDB 记录。 */
  const TILES_KEY = 'purpose.next.tiles.v2';
  const LEGACY_TILES_KEY = 'purpose.tiles.v1';
  const BG_META_KEY = 'purpose.next.bg.v2';
  const DB_NAME = 'purpose.next.media.v2';
  const DB_VERSION = 1;
  const STORE_NAME = 'background';
  const BG_RECORD_KEY = 'background';
  const BACKUP_FORMAT = 'purpose-backup';
  const BACKUP_VERSION = 1;
  const MAX_BACKUP_BYTES = 700 * 1024 * 1024;
  const USAGE_EXTENSION_ID = 'cjecncjnjojnchjjbojcdalpoaghfnlp';

  const TIME_ZONE = 'Asia/Shanghai';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const BLOCKED_PROTOCOLS = new Set(['javascript:', 'data:', 'vbscript:', 'blob:', 'filesystem:']);

  /* 内置图标：与 HTML 中内联 SVG 的 symbol id 一一对应 */
  const ICONS = [
    ['globe', '地球'], ['search', '搜索'], ['mail', '邮箱'], ['chat', '聊天'],
    ['music', '音乐'], ['video', '视频'], ['book', '学习'], ['code', '代码'],
    ['terminal', '终端'], ['game', '游戏'], ['cart', '购物'], ['map', '地图'],
    ['cloud', '云端'], ['image', '图片'], ['calendar', '日历'], ['star', '收藏'],
    ['heart', '喜欢'], ['home', '主页'], ['bolt', '效率'], ['camera', '摄影'],
    ['folder', '文件夹'], ['note', '笔记'], ['compass', '探索'], ['plane', '旅行'],
    ['user', '个人'], ['clock', '时钟'], ['sparkle', '灵感'], ['chart', '数据'],
    ['download', '下载'], ['coffee', '咖啡'], ['link', '链接'], ['grid', '应用']
  ];
  const ICON_IDS = new Set(ICONS.map(([id]) => id));

  /* 根据名称 / 网址猜一个合适的内置图标（只用于新方格或清空自定义字符时） */
  const ICON_HINTS = [
    ['map', ['map', 'maps', '高德', 'amap', '地图', '百度地图']],
    ['plane', ['trip', 'travel', '携程', 'ctrip', '12306', '机票', '旅行', '飞猪', 'fliggy']],
    ['mail', ['mail', 'gmail', 'outlook', 'foxmail', '邮箱', '邮件', '电子邮件']],
    ['video', ['bilibili', 'b23.tv', 'youtube', 'youtu.be', 'netflix', 'iqiyi', '爱奇艺', 'youku', '优酷', 'douyin', '抖音', 'tiktok', 'twitch', '视频', '电影', '直播', '番剧']],
    ['music', ['music', 'spotify', 'music.163', '网易云', 'kugou', '酷狗', 'qq音乐', '音乐', '歌单', '播客', 'podcast']],
    ['chat', ['wechat', 'weixin', '微信', 'telegram', 'discord', 'whatsapp', 'slack', '聊天', '消息', '微博', 'weibo', 'twitter', 'x.com', 'reddit']],
    ['code', ['github', 'gitlab', 'gitee', 'stackoverflow', 'codesandbox', 'codepen', '代码', '仓库', '编程', 'leetcode', '力扣']],
    ['terminal', ['terminal', 'shell', 'ssh', 'cmd', 'powershell', '终端', '控制台']],
    ['game', ['steam', 'epicgames', 'epic', 'xbox', 'playstation', '游戏', 'game', '4399', 'taptap']],
    ['cart', ['taobao', '淘宝', 'tmall', '天猫', 'jd.com', '京东', 'amazon', '亚马逊', 'pinduoduo', '拼多多', 'ebay', '购物', '商城', 'shop']],
    ['cloud', ['drive.google', 'dropbox', 'onedrive', 'icloud', 'cloud', '云盘', '网盘', '百度网盘', '阿里云盘', '夸克']],
    ['calendar', ['calendar', '日历', '日程', '待办', 'todo', '滴答清单', 'ticktick']],
    ['image', ['unsplash', 'pexels', 'image', 'photo', '图片', '壁纸', '相册', '摄影', 'pixiv']],
    ['book', ['book', 'wiki', 'wikipedia', 'wikimedia', 'zhihu', '知乎', '豆瓣', 'douban', '学习', '读书', '教程', '文档', '小说', '文学', 'read']],
    ['note', ['notion', 'obsidian', 'flomo', 'yuque', '语雀', '飞书', 'feishu', '笔记', '备忘录', 'note', 'docs', '文档', '印象笔记']],
    ['star', ['bookmark', '收藏', '书签', 'star']],
    ['heart', ['favorite', '喜欢', '心动', '恋爱']],
    ['home', ['home', '首页', '主页', '起始页']],
    ['compass', ['compass', 'explore', '探索', '发现', '导航']],
    ['user', ['profile', 'account', '个人', '账户', '账号', '登录', 'user']],
    ['clock', ['clock', 'time', '时钟', '时间', '番茄', 'pomodoro']],
    ['sparkle', ['chatgpt', 'openai', 'claude', 'gemini', 'deepseek', 'ai', '灵感', '智能', '助手']],
    ['chart', ['chart', 'data', '数据', '统计', '报表', '表格', 'excel']],
    ['download', ['download', '下载', '迅雷', 'xunlei', '种子', 'bit']],
    ['coffee', ['coffee', '咖啡', '休息', '摸鱼']],
    ['search', ['google', 'bing', 'baidu', 'duckduckgo', 'sogou', 'yahoo', '搜索', '必应', '谷歌']],
    ['folder', ['folder', '文件', '文件夹', '资源管理器', 'explorer', '网盘']],
    ['bolt', ['效率', '工具', '极客', 'speed', 'fast', 'bolt']],
    ['grid', ['apps', '应用', '工具集']]
  ];

  /* ------------------------------------------------------------
     小工具
     ------------------------------------------------------------ */
  const byId = (id) => document.getElementById(id);
  const cloneIcon = (icon) => icon.kind === 'builtin'
    ? { kind: 'builtin', id: icon.id }
    : icon.kind === 'emoji'
      ? { kind: 'emoji', value: icon.value }
      : { kind: 'image', dataUrl: icon.dataUrl };

  let graphemeSegmenter = null;
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      graphemeSegmenter = new Intl.Segmenter('zh-CN', { granularity: 'grapheme' });
    }
  } catch (_) { graphemeSegmenter = null; }

  function sliceGraphemes(text, max) {
    if (!text) return '';
    if (graphemeSegmenter) {
      let out = '';
      let count = 0;
      for (const part of graphemeSegmenter.segment(text)) {
        if (count >= max) break;
        out += part.segment;
        count += 1;
      }
      return out;
    }
    return Array.from(text).slice(0, max).join('');
  }

  function cleanName(text) {
    const s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, MAX_NAME).join('');
  }

  function emptyTiles() {
    return Array.from({ length: TILE_COUNT }, () => null);
  }

  function makeEmptyBackground() {
    return { type: 'default', name: '', url: null, theme: 'ocean' };
  }

  /* ------------------------------------------------------------
     DOM 引用
     ------------------------------------------------------------ */
  const els = {
    defaultBg: byId('defaultBg'),
    bgImage: byId('bgImage'),
    bgVideo: byId('bgVideo'),
    clock: byId('clock'),
    date: byId('date'),
    grid: byId('grid'),
    settingsBtn: byId('settingsBtn'),
    hint: byId('hint'),
    toast: byId('toast'),
    brand: document.querySelector('.brand'),
    now: document.querySelector('.now'),
    timeLine: document.querySelector('.time-line'),
    timeLabel: document.querySelector('.time-label'),
    footer: document.querySelector('.site-footer'),
    focusLayer: byId('focusClockLayer'),
    focusNow: byId('focusNow'),
    focusTimeLine: document.querySelector('.focus-time-line'),
    focusClock: byId('focusClock'),
    focusDate: byId('focusDate'),
    focusLabel: document.querySelector('.focus-label'),

    editorDialog: byId('editorDialog'),
    editorForm: byId('editorForm'),
    editorPosition: byId('editorPosition'),
    editorPreview: byId('editorPreview'),
    editorClose: byId('editorClose'),
    nameInput: byId('nameInput'),
    urlInput: byId('urlInput'),
    editorError: byId('editorError'),
    iconGrid: byId('iconGrid'),
    iconKindLabel: byId('iconKindLabel'),
    emojiInput: byId('emojiInput'),
    uploadIconBtn: byId('uploadIconBtn'),
    iconFileInput: byId('iconFileInput'),
    clearCellBtn: byId('clearCellBtn'),
    editorCancel: byId('editorCancel'),

    settingsDialog: byId('settingsDialog'),
    settingsClose: byId('settingsClose'),
    settingsDoneBtn: byId('settingsDoneBtn'),
    currentBgIconUse: byId('currentBgIconUse'),
    currentBgName: byId('currentBgName'),
    currentBgMeta: byId('currentBgMeta'),
    pickImageBtn: byId('pickImageBtn'),
    pickVideoBtn: byId('pickVideoBtn'),
    resetBgBtn: byId('resetBgBtn'),
    settingsStatus: byId('settingsStatus'),
    openLayoutBtn: byId('openLayoutBtn'),
    bgFileInput: byId('bgFileInput'),

    layoutDialog: byId('layoutDialog'),
    layoutClose: byId('layoutClose'),
    layoutCancelBtn: byId('layoutCancelBtn'),
    layoutApplyBtn: byId('layoutApplyBtn'),
    layoutResetBtn: byId('layoutResetBtn'),
    layoutModeGrid: byId('layoutModeGrid'),
    layoutModeFree: byId('layoutModeFree'),
    layoutCols: byId('layoutCols'),
    layoutRows: byId('layoutRows'),
    colsMinus: byId('colsMinus'),
    colsPlus: byId('colsPlus'),
    rowsMinus: byId('rowsMinus'),
    rowsPlus: byId('rowsPlus'),
    layoutPresets: byId('layoutPresets'),
    layoutCount: byId('layoutCount'),
    layoutHint: byId('layoutHint'),
    layoutExportBtn: byId('layoutExportBtn'),
    layoutImportBtn: byId('layoutImportBtn'),
    layoutDropzone: byId('layoutDropzone'),
    layoutFileInput: byId('layoutFileInput'),
    layoutStatus: byId('layoutStatus'),

    usageChip: byId('usageChip'),
    usageChipValue: byId('usageChipValue'),
    usageDialog: byId('usageDialog'),
    usageClose: byId('usageClose'),
    usageTodayLabel: byId('usageTodayLabel'),
    usageTodayTotal: byId('usageTodayTotal'),
    usageTodaySub: byId('usageTodaySub'),
    usageDayFill: byId('usageDayFill'),
    usageStateText: byId('usageStateText'),
    usageStateBadge: byId('usageStateBadge'),
    usageSetup: byId('usageSetup'),
    usageExtPath: byId('usageExtPath'),
    usageCopyPath: byId('usageCopyPath'),
    usageBars: byId('usageBars'),
    usageList: byId('usageList'),
    usageDetailTitle: byId('usageDetailTitle'),
    usageDetailTotal: byId('usageDetailTotal'),
    usageDetailSub: byId('usageDetailSub'),
    usageDateInput: byId('usageDateInput'),
    usagePrev: byId('usagePrev'),
    usageNext: byId('usageNext'),
    usageReconnect: byId('usageReconnect'),
    usageEmptyHistory: byId('usageEmptyHistory'),
    usageDone: byId('usageDone')
  };
  const editorSubmitBtn = els.editorForm.querySelector('button[type="submit"]');
  const settingsChoiceButtons = [els.pickImageBtn, els.pickVideoBtn, els.resetBgBtn];

  /* ------------------------------------------------------------
     状态
     ------------------------------------------------------------ */
  let tileState = emptyTiles();
  let layout = { rows: ROWS, cols: COLS, mode: 'grid' };
  let tilePositions = [];
  let layoutDraft = null;
  let layoutStatusTimer = 0;
  let dragState = null;
  let suppressTileClickUntil = 0;
  let importBusy = false;
  let background = makeEmptyBackground();
  let customObjectUrl = null;
  let storageBroken = false;

  let editingIndex = null;
  let draft = null;
  let editorSession = 0;
  let iconBusy = false;
  let emojiComposing = false;

  let settingsBusy = false;
  let restorePending = false;
  let videoRetryArmed = false;

  let clockTimer = 0;
  let hintTimer = 0;
  let toastTimer = 0;
  let burstLayer = null;
  let burstTimer = 0;
  let focusAnimations = [];
  let focusSession = 0;
  let dbPromise = null;

  const usage = {
    bridge: null,
    ready: false,
    connected: false,
    connecting: false,
    isOpen: false,
    todayKey: '',
    days: {},
    receivedAt: 0,
    lastResponseAt: 0,
    seq: 0,
    pendingId: 0,
    connectTimer: 0,
    retryTimer: 0,
    pollTimer: 0,
    tickTimer: 0,
    selectedKey: null,
    historySignature: '',
    rendered: false,
    reconnectingAt: 0
  };

  /* ============================================================
     时间与日期（固定北京时间，不依赖系统时区）
     ============================================================ */
  let timeFormatter = null;
  let dateFormatter = null;
  try {
    timeFormatter = new Intl.DateTimeFormat('zh-CN', {
      timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    });
    dateFormatter = new Intl.DateTimeFormat('zh-CN', {
      timeZone: TIME_ZONE, year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    });
  } catch (_) { timeFormatter = null; dateFormatter = null; }

  const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function formatBeijingTime(now) {
    if (timeFormatter) {
      try { return timeFormatter.format(now); } catch (_) { /* 使用下方手动回退 */ }
    }
    const b = new Date(now.getTime() + 8 * 3600 * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return pad(b.getUTCHours()) + ':' + pad(b.getUTCMinutes()) + ':' + pad(b.getUTCSeconds());
  }

  function formatBeijingDate(now) {
    if (dateFormatter) {
      try {
        const parts = dateFormatter.formatToParts(now);
        const pick = (type) => {
          const item = parts.find((p) => p.type === type);
          return item ? item.value : '';
        };
        const y = pick('year');
        const m = pick('month');
        const d = pick('day');
        const w = pick('weekday');
        if (y && m && d && w) return y + '年' + m + '月' + d + '日 · ' + w;
      } catch (_) { /* 使用下方手动回退 */ }
    }
    const b = new Date(now.getTime() + 8 * 3600 * 1000);
    return b.getUTCFullYear() + '年' + (b.getUTCMonth() + 1) + '月' + b.getUTCDate() + '日 · ' + WEEKDAYS[b.getUTCDay()];
  }

  function tickClock() {
    clearTimeout(clockTimer);
    const now = new Date();
    const timeText = formatBeijingTime(now);
    if (els.clock.textContent !== timeText) els.clock.textContent = timeText;
    if (els.focusClock && els.focusClock.textContent !== timeText) els.focusClock.textContent = timeText;
    const dateText = formatBeijingDate(now);
    if (els.date.textContent !== dateText) els.date.textContent = dateText;
    if (els.focusDate && els.focusDate.textContent !== dateText) els.focusDate.textContent = dateText;
    /* 对齐到下一整秒，避免长时间运行后的累积漂移 */
    const delay = 1000 - (Date.now() % 1000) + 18;
    clockTimer = setTimeout(tickClock, delay);
  }

  /* ============================================================
     链接与标志的清洗 / 猜测
     ============================================================ */
  function normalizeUrl(raw) {
    let s = String(raw == null ? '' : raw).trim();
    if (!s) return { ok: false, error: '请输入链接地址。' };
    if (/\s/.test(s)) return { ok: false, error: '链接中不能包含空格，请检查后重试。' };
    if (s.startsWith('//')) s = 'https:' + s;

    const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s);
    const looksLikeHostPort = /^[^/\s:]+:\d+([/?#]|$)/.test(s);
    if (!hasScheme || looksLikeHostPort) s = 'https://' + s;

    let parsed;
    try { parsed = new URL(s); } catch (_) {
      return { ok: false, error: '请输入有效的网址，例如 https://example.com。' };
    }
    const protocol = parsed.protocol.toLowerCase();
    if (BLOCKED_PROTOCOLS.has(protocol)) {
      return { ok: false, error: '出于安全考虑，不支持这种链接。' };
    }
    if (protocol.length <= 2) {
      return { ok: false, error: '请输入有效的网址，例如 https://example.com。' };
    }
    if ((protocol === 'http:' || protocol === 'https:') && !parsed.hostname) {
      return { ok: false, error: '请输入完整的网址，例如 https://example.com。' };
    }
    return { ok: true, url: parsed.href };
  }

  function shortUrl(url) {
    if (!url) return '';
    try {
      const u = new URL(url);
      let out;
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        out = u.hostname + (u.pathname && u.pathname !== '/' ? u.pathname : '');
      } else {
        out = url.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/^mailto:/i, '');
      }
      return out.length > 42 ? out.slice(0, 40) + '…' : out;
    } catch (_) {
      return url.length > 42 ? url.slice(0, 40) + '…' : url;
    }
  }

  function guessIcon(text) {
    const t = String(text || '').toLowerCase();
    if (!t.trim()) return 'link';
    for (const pair of ICON_HINTS) {
      for (const word of pair[1]) {
        if (t.indexOf(word) !== -1) return pair[0];
      }
    }
    return 'link';
  }

  function normalizeIcon(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (raw.kind === 'builtin' && ICON_IDS.has(raw.id)) return { kind: 'builtin', id: raw.id };
    if (raw.kind === 'emoji' && typeof raw.value === 'string') {
      const value = sliceGraphemes(raw.value.trim(), MAX_EMOJI_GRAPHEMES);
      if (value) return { kind: 'emoji', value };
      return null;
    }
    if (raw.kind === 'image' && typeof raw.dataUrl === 'string'
      && raw.dataUrl.indexOf('data:image/') === 0
      && raw.dataUrl.length <= MAX_ICON_DATAURL) {
      return { kind: 'image', dataUrl: raw.dataUrl };
    }
    return null;
  }

  /* ============================================================
     方格、排版与自由位置（localStorage：体积很小）
     ============================================================ */
  function defaultPositions(rows, cols) {
    const out = [];
    for (let i = 0; i < rows * cols; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      out.push({
        x: cols === 1 ? 0 : col / (cols - 1),
        y: rows === 1 ? 0 : row / (rows - 1)
      });
    }
    return out;
  }

  function normalizePositions(raw, count) {
    if (!Array.isArray(raw) || raw.length < count) return null;
    const out = [];
    for (let i = 0; i < count; i += 1) {
      const p = raw[i];
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
      out.push({ x: Math.min(1, Math.max(0, p.x)), y: Math.min(1, Math.max(0, p.y)) });
    }
    return out;
  }

  function normalizeTileArray(rawTiles, count) {
    const out = Array.from({ length: count }, () => null);
    if (!Array.isArray(rawTiles)) return out;
    for (let i = 0; i < count; i += 1) {
      const t = rawTiles[i];
      if (!t || typeof t !== 'object') continue;
      const urlRes = normalizeUrl(t.url);
      const icon = normalizeIcon(t.icon);
      if (!urlRes.ok || !icon) continue;
      out[i] = { name: cleanName(t.name), url: urlRes.url, icon };
    }
    return out;
  }

  function normalizeBoard(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.tiles)) return null;
    const rows = Number(raw.rows);
    const cols = Number(raw.cols);
    if (!Number.isInteger(rows) || !Number.isInteger(cols)) return null;
    if (rows < MIN_ROWS || rows > MAX_ROWS || cols < MIN_COLS || cols > MAX_COLS) return null;
    const count = rows * cols;
    if (count > MAX_TILES) return null;
    const mode = raw.mode === 'free' ? 'free' : 'grid';
    return {
      rows,
      cols,
      mode,
      tiles: normalizeTileArray(raw.tiles, count),
      positions: normalizePositions(raw.positions, count) || defaultPositions(rows, cols)
    };
  }

  function makeDefaultBoard() {
    return { rows: 4, cols: 6, mode: 'grid', tiles: Array.from({ length: 24 }, () => null), positions: defaultPositions(4, 6) };
  }

  function loadBoard() {
    let raw = null;
    try {
      raw = localStorage.getItem(TILES_KEY);
    } catch (_) {
      storageBroken = true;
      return makeDefaultBoard();
    }
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const board = normalizeBoard(parsed);
        if (board) return board;
      } catch (_) { /* 损坏的数据不应让页面白屏 */ }
    }
    /* 第一次打开新版时只读取旧版键作为初始内容，之后只写新命名空间。 */
    try {
      const legacyRaw = localStorage.getItem(LEGACY_TILES_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw);
        if (parsed && Array.isArray(parsed.tiles)) {
          return {
            rows: 4,
            cols: 6,
            mode: 'grid',
            tiles: normalizeTileArray(parsed.tiles, 24),
            positions: defaultPositions(4, 6)
          };
        }
      }
    } catch (_) { /* 旧版内容不可读时从空白开始 */ }
    return makeDefaultBoard();
  }

  function boardSnapshot() {
    return {
      rows: ROWS,
      cols: COLS,
      mode: layout.mode,
      tiles: tileState.map((cell) => cell
        ? { name: cell.name, url: cell.url, icon: cloneIcon(cell.icon) }
        : null),
      positions: layout.mode === 'free' ? tilePositions.map((p) => ({ x: p.x, y: p.y })) : []
    };
  }

  /* 返回 true 表示已经写入 localStorage，false 表示写入失败（仍保留本次会话的修改） */
  function persistBoardObject(board) {
    try {
      localStorage.setItem(TILES_KEY, JSON.stringify({
        version: 2,
        rows: board.rows,
        cols: board.cols,
        mode: board.mode,
        tiles: board.tiles,
        positions: board.mode === 'free' ? board.positions : []
      }));
      storageBroken = false;
      return true;
    } catch (_) {
      storageBroken = true;
      return false;
    }
  }

  function persistBoard() {
    return persistBoardObject(boardSnapshot());
  }

  function setBoardState(board) {
    ROWS = board.rows;
    COLS = board.cols;
    TILE_COUNT = ROWS * COLS;
    layout = { rows: ROWS, cols: COLS, mode: board.mode === 'free' ? 'free' : 'grid' };
    tileState = Array.from({ length: TILE_COUNT }, (_, i) => board.tiles[i] || null);
    tilePositions = normalizePositions(board.positions, TILE_COUNT) || defaultPositions(ROWS, COLS);
  }

  /* ============================================================
     方格渲染与交互
     ============================================================ */
  function createSvgIcon(id) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'glyph');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#i-' + id);
    svg.appendChild(use);
    return svg;
  }

  function fillIcon(container, icon) {
    container.replaceChildren();
    if (!icon) return;
    if (icon.kind === 'builtin') {
      container.className = 'tile-icon type-builtin';
      container.appendChild(createSvgIcon(icon.id));
    } else if (icon.kind === 'emoji') {
      container.className = 'tile-icon type-emoji';
      const span = document.createElement('span');
      span.className = 'icon-emoji';
      span.textContent = icon.value;
      container.appendChild(span);
    } else {
      container.className = 'tile-icon type-image';
      const img = document.createElement('img');
      img.className = 'icon-img';
      img.alt = '';
      img.draggable = false;
      img.src = icon.dataUrl;
      container.appendChild(img);
    }
  }

  function applyTilePosition(el, index) {
    if (layout.mode === 'free') {
      const p = tilePositions[index] || { x: 0, y: 0 };
      el.style.setProperty('--tx', p.x.toFixed(5));
      el.style.setProperty('--ty', p.y.toFixed(5));
    } else {
      el.style.removeProperty('--tx');
      el.style.removeProperty('--ty');
    }
  }

  function updateGridSizing() {
    if (!els.grid) return;
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const page = document.querySelector('.page');
    const content = document.querySelector('.content');
    const header = document.querySelector('.site-header');
    if (!page || !content || !header) return;
    const pageCS = getComputedStyle(page);
    const contentCS = getComputedStyle(content);
    const pad = (v) => parseFloat(v) || 0;
    const sidePad = Math.max(12, Math.min(32, vw * 0.03));
    const availW = Math.max(180, vw - sidePad * 2);
    const nowH = els.now.getBoundingClientRect().height;
    const nowGap = pad(getComputedStyle(els.now).marginBottom);
    let availH = vh
      - pad(pageCS.paddingTop) - pad(pageCS.paddingBottom)
      - header.getBoundingClientRect().height
      - els.footer.getBoundingClientRect().height
      - nowH - nowGap
      - pad(contentCS.paddingTop) - pad(contentCS.paddingBottom) - 8;
    availH = Math.max(140, availH);
    const gapBase = Math.max(6, Math.min(14, Math.min(vw * 0.017, vh * 0.015)));
    const preferred = Math.max(30, Math.min(112, Math.min(vw * 0.13, vh * 0.106)));
    let gap = gapBase;
    let tile = Math.min(preferred, (availW - (COLS - 1) * gap) / COLS, (availH - (ROWS - 1) * gap) / ROWS, 112);
    if (tile < 40) {
      gap = Math.max(4, Math.min(gapBase, tile * 0.14));
      tile = Math.min(preferred, (availW - (COLS - 1) * gap) / COLS, (availH - (ROWS - 1) * gap) / ROWS, 112);
    }
    tile = Math.max(18, Math.floor(tile * 100) / 100);
    gap = Math.floor(Math.max(3, Math.min(gap, tile * 0.18)) * 100) / 100;
    els.grid.style.setProperty('--tile', tile + 'px');
    els.grid.style.setProperty('--gap', gap + 'px');
    els.grid.style.setProperty('--cols', String(COLS));
    els.grid.style.setProperty('--rows', String(ROWS));
    els.grid.style.gridTemplateColumns = 'repeat(' + COLS + ', var(--tile))';
    els.grid.style.gridTemplateRows = 'repeat(' + ROWS + ', var(--tile))';
  }

  function renderTile(index) {
    const el = els.grid.querySelector('.tile[data-index="' + index + '"]');
    if (!el) return;
    const cell = tileState[index];
    const row = Math.floor(index / COLS) + 1;
    const col = (index % COLS) + 1;

    el.className = 'tile';
    el.replaceChildren();
    el.removeAttribute('href');
    el.removeAttribute('target');
    el.removeAttribute('rel');
    el.removeAttribute('role');
    el.removeAttribute('tabindex');
    el.setAttribute('draggable', 'false');
    el.style.removeProperty('transform');
    el.style.removeProperty('width');
    el.style.removeProperty('height');
    applyTilePosition(el, index);

    const iconBox = document.createElement('div');
    iconBox.className = 'tile-icon';

    if (!cell) {
      el.classList.add('is-empty');
      el.setAttribute('role', 'button');
      el.tabIndex = 0;
      el.title = layout.mode === 'free'
        ? '右键编辑 · 按住拖动自由摆放'
        : '右键编辑 · 按住拖动与其他方格交换';
      el.setAttribute('aria-label', '编辑第 ' + row + ' 行第 ' + col + ' 列方格');
      fillIcon(iconBox, { kind: 'builtin', id: 'plus' });
      el.appendChild(iconBox);
      return;
    }

    el.href = cell.url;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
    el.title = (cell.name ? cell.name + '\n' : '') + cell.url + '\n左键打开 · 右键编辑 · 按住拖动'
      + (layout.mode === 'free' ? '自由摆放' : '交换位置');
    el.setAttribute('aria-label', (cell.name ? '打开 ' + cell.name : '打开 ' + shortUrl(cell.url))
      + '（快捷方格第 ' + row + ' 行第 ' + col + ' 列，右键可编辑）');
    fillIcon(iconBox, cell.icon);
    el.appendChild(iconBox);
    if (cell.name) {
      el.classList.add('has-name');
      const nameEl = document.createElement('span');
      nameEl.className = 'tile-name';
      nameEl.textContent = cell.name;
      el.appendChild(nameEl);
    }
  }

  function buildGrid() {
    els.grid.classList.toggle('is-free', layout.mode === 'free');
    els.grid.dataset.mode = layout.mode;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < TILE_COUNT; i += 1) {
      const a = document.createElement('a');
      a.className = 'tile';
      a.dataset.index = String(i);
      a.setAttribute('draggable', 'false');
      frag.appendChild(a);
    }
    els.grid.replaceChildren(frag);
    for (let i = 0; i < TILE_COUNT; i += 1) renderTile(i);
    updateGridSizing();
  }

  /* ============================================================
     轻提示（Hint / Toast）
     ============================================================ */
  function showHint(text, ms) {
    els.hint.textContent = text;
    els.hint.classList.add('show');
    clearTimeout(hintTimer);
    if (ms > 0) hintTimer = setTimeout(hideHint, ms);
  }

  function hideHint() {
    els.hint.classList.remove('show');
    clearTimeout(hintTimer);
  }

  function showToast(message, kind, ms) {
    clearTimeout(toastTimer);
    els.toast.textContent = message;
    els.toast.dataset.kind = kind || 'info';
    els.toast.classList.add('show');
    toastTimer = setTimeout(() => {
      els.toast.classList.remove('show');
    }, ms || 2800);
  }

  /* ============================================================
     日期时间格式化（见上方）与主题
     ============================================================ */
  function setTheme(theme) {
    const t = theme === 'night' ? 'night' : 'ocean';
    document.body.dataset.theme = t;
    document.documentElement.style.background = t === 'night' ? '#07111e' : '#d8eef8';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'night' ? '#07111e' : '#d8eef8');
  }

  /* ============================================================
     IndexedDB：保存自定义背景 Blob（图片或视频都只留在本机）
     ============================================================ */
  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('当前浏览器不支持本地媒体存储。'));
        return;
      }
      let req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); } catch (err) { reject(err); return; }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('无法打开本地媒体存储。'));
      req.onblocked = () => reject(new Error('本地媒体存储被占用，请关闭其他 Purpose 页面后再试。'));
    });
    dbPromise.catch(() => { dbPromise = null; });
    return dbPromise;
  }

  function idbRun(mode, action) {
    return openDb().then((db) => new Promise((resolve, reject) => {
      let tx;
      try { tx = db.transaction(STORE_NAME, mode); } catch (err) { reject(err); return; }
      let request;
      let result;
      try { request = action(tx.objectStore(STORE_NAME)); } catch (err) { reject(err); return; }
      if (request) {
        request.onsuccess = () => { result = request.result; };
        request.onerror = () => reject(request.error || new Error('本地媒体存储操作失败。'));
      }
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error || (request && request.error) || new Error('本地媒体存储操作失败。'));
      tx.onabort = () => reject(tx.error || new Error('本地媒体存储操作被中止。'));
    }));
  }

  const idbGetBackground = () => idbRun('readonly', (store) => store.get(BG_RECORD_KEY));
  const idbPutBackground = (record) => idbRun('readwrite', (store) => store.put(record, BG_RECORD_KEY));
  const idbDeleteBackground = () => idbRun('readwrite', (store) => store.delete(BG_RECORD_KEY));

  /* 只保存很小的文字信息，用于下次打开时先隐藏默认背景，避免先闪一下默认图 */
  function readBgMeta() {
    try {
      const raw = localStorage.getItem(BG_META_KEY);
      if (!raw) return null;
      const m = JSON.parse(raw);
      if (!m || (m.type !== 'image' && m.type !== 'video')) return null;
      return {
        type: m.type,
        name: typeof m.name === 'string' ? m.name : '',
        theme: (m.theme === 'night' || m.theme === 'ocean') ? m.theme : null
      };
    } catch (_) { return null; }
  }

  function writeBgMeta() {
    try {
      localStorage.setItem(BG_META_KEY, JSON.stringify({
        type: background.type, name: background.name, theme: background.theme
      }));
      return true;
    } catch (_) { return false; }
  }

  function clearBgMeta() {
    try { localStorage.removeItem(BG_META_KEY); } catch (_) { /* ignore */ }
  }

  /* ============================================================
     背景显示
     ============================================================ */
  function armVideoPlayRetry() {
    if (videoRetryArmed) return;
    videoRetryArmed = true;
    const retry = () => {
      videoRetryArmed = false;
      document.removeEventListener('pointerdown', retry, true);
      document.removeEventListener('keydown', retry, true);
      if (background.type === 'video' && background.url) {
        const p = els.bgVideo.play();
        if (p && p.catch) p.catch(() => {});
      }
    };
    document.addEventListener('pointerdown', retry, true);
    document.addEventListener('keydown', retry, true);
  }

  function applyBackground(next) {
    if (customObjectUrl && customObjectUrl !== next.url) {
      URL.revokeObjectURL(customObjectUrl);
      customObjectUrl = null;
    }

    els.bgVideo.pause();
    els.bgVideo.hidden = true;
    els.bgVideo.removeAttribute('src');
    try { els.bgVideo.load(); } catch (_) { /* ignore */ }
    els.bgImage.hidden = true;
    els.bgImage.removeAttribute('src');
    els.defaultBg.hidden = false;

    if (next.type === 'image' && next.url) {
      els.bgImage.src = next.url;
      els.bgImage.hidden = false;
      els.defaultBg.hidden = true;
      document.body.dataset.bg = 'custom';
      customObjectUrl = next.url;
      setTheme(next.theme);
      background = next;
    } else if (next.type === 'video' && next.url) {
      els.bgVideo.src = next.url;
      els.bgVideo.hidden = false;
      els.defaultBg.hidden = true;
      document.body.dataset.bg = 'custom';
      customObjectUrl = next.url;
      setTheme(next.theme);
      background = next;
      try { els.bgVideo.currentTime = 0; } catch (_) { /* ignore */ }
      const p = els.bgVideo.play();
      if (p && p.catch) p.catch(() => { armVideoPlayRetry(); });
    } else {
      document.body.dataset.bg = 'default';
      setTheme('ocean');
      background = makeEmptyBackground();
    }
    renderCurrentBg();
  }

  function renderCurrentBg() {
    let iconHref = '#i-sparkle';
    let name = '默认浅灰背景';
    let meta = '内置背景 · 离线可用';
    if (restorePending) {
      iconHref = '#i-image';
      name = '正在载入上次的背景…';
      meta = '请稍候';
    } else if (background.type === 'image') {
      iconHref = '#i-image';
      name = background.name || '自定义图片';
      meta = '自定义图片 · 仅保存在本机';
    } else if (background.type === 'video') {
      iconHref = '#i-video';
      name = background.name || '自定义视频';
      meta = '自定义视频 · 静音循环播放';
    }
    els.currentBgIconUse.setAttribute('href', iconHref);
    els.currentBgName.textContent = name;
    els.currentBgMeta.textContent = meta;
  }

  async function restoreBackground(meta) {
    try {
      const rec = await idbGetBackground();
      if (!rec || !rec.blob || rec.type !== meta.type) throw new Error('missing-background');
      const url = URL.createObjectURL(rec.blob);
      const theme = (rec.theme === 'night' || rec.theme === 'ocean') ? rec.theme : (meta.theme || 'ocean');
      restorePending = false;
      applyBackground({
        type: rec.type,
        name: rec.name || meta.name || (rec.type === 'image' ? '自定义图片' : '自定义视频'),
        url,
        theme
      });
      setSettingsStatus('');
    } catch (_) {
      restorePending = false;
      clearBgMeta();
      applyBackground(makeEmptyBackground());
      setSettingsStatus('未能载入上次的背景，已恢复默认背景。', 'error');
      showToast('未能载入上次的自定义背景，已恢复默认背景。', 'error', 5200);
    } finally {
      setSettingsBusy(false);
    }
  }

  /* ============================================================
     背景设置面板
     ============================================================ */
  function setSettingsStatus(message, kind) {
    els.settingsStatus.textContent = message || '';
    els.settingsStatus.dataset.kind = kind || 'info';
  }

  function setSettingsBusy(busy) {
    settingsBusy = !!busy;
    for (const btn of settingsChoiceButtons) btn.disabled = settingsBusy;
  }

  function openSettings() {
    if (els.settingsDialog.open) return;
    els.bgFileInput.value = '';
    if (!settingsBusy) setSettingsStatus('');
    renderCurrentBg();
    els.settingsDialog.showModal();
  }

  function chooseBackground(kind) {
    if (settingsBusy) return;
    const input = els.bgFileInput;
    input.value = '';
    if (kind === 'video') input.setAttribute('accept', 'video/mp4,video/webm,.mp4,.m4v,.webm');
    else input.setAttribute('accept', 'image/*');
    input.dataset.kind = kind;
    input.click();
  }

  function backgroundErrorText(err) {
    if (!err) return '处理失败，请换一个文件后重试。';
    if (err.name === 'QuotaExceededError') return '浏览器本地存储空间不足，请换一个更小的文件，或恢复默认背景后重试。';
    if (err.name === 'SecurityError') return '浏览器阻止了本地媒体存储，请检查 Edge 的隐私设置后重试。';
    if (err.name === 'InvalidStateError' || err.name === 'ConstraintError') return '无法写入本地媒体存储，请刷新页面后重试。';
    if (err.name === 'UnknownError') return '保存背景时出错，请换一个文件后重试。';
    if (err.message) return err.message;
    return '处理失败，请换一个文件后重试。';
  }

  function imageFileAllowed(file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const extOk = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'bmp', 'svg', 'ico'].indexOf(ext) !== -1;
    return (file.type && file.type.indexOf('image/') === 0) || extOk;
  }

  function videoFileAllowed(file) {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const extOk = ['mp4', 'm4v', 'webm'].indexOf(ext) !== -1;
    const typeOk = file.type === 'video/mp4' || file.type === 'video/webm';
    return extOk || typeOk;
  }

  async function handleBackgroundFile(file, kind) {
    if (!file || settingsBusy) return;
    setSettingsBusy(true);
    try {
      if (file.size === 0) throw new Error('这个文件是空的，请换一个文件。');
      let theme;

      if (kind === 'video') {
        if (!videoFileAllowed(file)) throw new Error('请选择 MP4 或 WebM 格式的视频（Edge 可直接播放）。');
        if (file.size > MAX_VIDEO_BYTES) throw new Error('视频不能超过 500 MB，请换一个较小的视频。');
        setSettingsStatus('正在检查视频编码…');
        const info = await probeVideo(file);
        theme = info.luma == null ? 'night' : (info.luma >= THEME_LUMA_THRESHOLD ? 'ocean' : 'night');
        setSettingsStatus('正在保存到本机…');
        await idbPutBackground({ blob: file, name: file.name || '自定义视频', type: 'video', theme, updatedAt: Date.now() });
        restorePending = false;
        applyBackground({ type: 'video', name: file.name || '自定义视频', url: URL.createObjectURL(file), theme });
        const metaSaved = writeBgMeta();
        if (metaSaved) setSettingsStatus('背景已更新为这段视频，仅保存在本机。', 'success');
        else setSettingsStatus('背景已生效，但浏览器禁用了本地存储，下次打开可能不会保留。', 'error');
      } else {
        if (!imageFileAllowed(file)) throw new Error('请选择图片文件（JPG、PNG、WebP 等）。');
        if (file.size > MAX_IMAGE_BYTES) throw new Error('图片不能超过 80 MB，请换一张较小的图片。');
        setSettingsStatus('正在分析图片并保存…');
        const luma = await analyzeImageLuma(file);
        theme = (luma == null || luma >= THEME_LUMA_THRESHOLD) ? 'ocean' : 'night';
        setSettingsStatus('正在保存到本机…');
        await idbPutBackground({ blob: file, name: file.name || '自定义图片', type: 'image', theme, updatedAt: Date.now() });
        restorePending = false;
        applyBackground({ type: 'image', name: file.name || '自定义图片', url: URL.createObjectURL(file), theme });
        const metaSaved = writeBgMeta();
        if (metaSaved) setSettingsStatus('背景已更新为这张图片，仅保存在本机。', 'success');
        else setSettingsStatus('背景已生效，但浏览器禁用了本地存储，下次打开可能不会保留。', 'error');
      }
    } catch (err) {
      setSettingsStatus(backgroundErrorText(err), 'error');
    } finally {
      setSettingsBusy(false);
      els.bgFileInput.value = '';
    }
  }

  async function resetBackground() {
    if (settingsBusy) return;
    setSettingsBusy(true);
    setSettingsStatus('正在恢复默认背景…');
    restorePending = false;
    clearBgMeta();
    applyBackground(makeEmptyBackground());
    let ok = true;
    try { await idbDeleteBackground(); } catch (_) { ok = false; }
    setSettingsBusy(false);
    if (ok) setSettingsStatus('已恢复默认浅灰背景。', 'success');
    else setSettingsStatus('已恢复默认背景（清理本地缓存时遇到问题，但不影响使用）。', 'error');
  }

  /* ============================================================
     图片亮度分析：决定浅色 / 深色主题
     ============================================================ */
  function averageLuma(data) {
    let total = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      total += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      count += 1;
    }
    return count ? total / count : null;
  }

  function analyzeImageLuma(blob) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        URL.revokeObjectURL(url);
        img.onload = null;
        img.onerror = null;
        resolve(value);
      };
      const timer = setTimeout(() => finish(null), 12000);
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 32;
          canvas.height = 24;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) { finish(null); return; }
          ctx.fillStyle = '#d8eef8';
          ctx.fillRect(0, 0, 32, 24);
          ctx.drawImage(img, 0, 0, 32, 24);
          finish(averageLuma(ctx.getImageData(0, 0, 32, 24).data));
        } catch (_) { finish(null); }
      };
      img.onerror = () => finish(null);
      img.src = url;
    });
  }

  function videoFrameLuma(video) {
    try {
      if (!video.videoWidth || !video.videoHeight) return null;
      const canvas = document.createElement('canvas');
      canvas.width = 32;
      canvas.height = 24;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(video, 0, 0, 32, 24);
      return averageLuma(ctx.getImageData(0, 0, 32, 24).data);
    } catch (_) { return null; }
  }

  /* 让浏览器先解码一小段，确认 Edge 能播放它，并顺便取一帧估算主题 */
  function probeVideo(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.src = url;
      let finished = false;

      const cleanup = () => {
        try { video.pause(); video.removeAttribute('src'); video.load(); } catch (_) { /* ignore */ }
        URL.revokeObjectURL(url);
      };
      const fail = (message) => {
        if (finished) return;
        finished = true;
        cleanup();
        reject(new Error(message));
      };
      const succeed = (value) => {
        if (finished) return;
        finished = true;
        cleanup();
        resolve(value);
      };

      const timeout = setTimeout(() => {
        fail('读取视频超时，请换一个较小的 MP4 或 WebM 文件。');
      }, 20000);

      video.addEventListener('error', () => {
        clearTimeout(timeout);
        fail('无法在 Edge 中播放这个视频，请换用 MP4（H.264）或 WebM（VP9）编码。');
      });
      video.addEventListener('loadeddata', () => {
        if (finished) return;
        const finishWithFrame = () => {
          clearTimeout(timeout);
          if (finished) return;
          const luma = videoFrameLuma(video);
          succeed({ luma, width: video.videoWidth, height: video.videoHeight });
        };
        /* 稍微往后跳一点，避免取到纯黑的首帧 */
        let canSeek = false;
        try { canSeek = Number.isFinite(video.duration) && video.duration > 0.15; } catch (_) { canSeek = false; }
        if (!canSeek) { finishWithFrame(); return; }
        let done = false;
        const afterSeek = () => {
          if (done) return;
          done = true;
          clearTimeout(seekTimer);
          video.removeEventListener('seeked', afterSeek);
          finishWithFrame();
        };
        const seekTimer = setTimeout(afterSeek, 1400);
        video.addEventListener('seeked', afterSeek);
        try { video.currentTime = Math.min(0.3, video.duration * 0.1); } catch (_) { afterSeek(); }
      });
      video.load();
    });
  }

  /* ============================================================
     图标上传：裁成正方形、压缩为 160px 以内的 WebP（回退 PNG）
     ============================================================ */
  function loadImageElement(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('无法读取这张图片，请换一张 PNG、JPG 或 WebP 图片。'));
      img.src = url;
    });
  }

  async function makeIconFromFile(file) {
    if (!file) throw new Error('没有选择图片。');
    if (file.size === 0) throw new Error('这个图片文件是空的，请换一张图片。');
    if (file.size > MAX_ICON_INPUT_BYTES) throw new Error('图标图片不能超过 16 MB，请换一张较小的图片。');
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const typeOk = (file.type && file.type.indexOf('image/') === 0)
      || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'ico', 'avif'].indexOf(ext) !== -1;
    if (!typeOk) throw new Error('请选择 PNG、JPG、WebP 等图片文件作为图标。');

    const url = URL.createObjectURL(file);
    try {
      const img = await loadImageElement(url);
      const sw = img.naturalWidth || img.width;
      const sh = img.naturalHeight || img.height;
      if (!sw || !sh) throw new Error('无法读取这张图片的尺寸，请换一张图片。');
      const out = Math.max(1, Math.min(MAX_ICON_EDGE, Math.max(sw, sh)));
      const scale = Math.min(out / sw, out / sh);
      const dw = Math.max(1, Math.round(sw * scale));
      const dh = Math.max(1, Math.round(sh * scale));
      const canvas = document.createElement('canvas');
      canvas.width = out;
      canvas.height = out;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('当前浏览器无法处理图片。');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, out, out);
      ctx.drawImage(img, Math.round((out - dw) / 2), Math.round((out - dh) / 2), dw, dh);

      let dataUrl = canvas.toDataURL('image/webp', 0.9);
      if (dataUrl.indexOf('data:image/webp') !== 0) dataUrl = canvas.toDataURL('image/png');
      if (dataUrl.length > 160000) dataUrl = canvas.toDataURL('image/webp', 0.72);
      if (dataUrl.indexOf('data:image/') !== 0 || dataUrl.length > MAX_ICON_DATAURL) {
        throw new Error('这张图片处理后的体积仍然过大，请换一张更简洁的图片。');
      }
      return { kind: 'image', dataUrl };
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* ============================================================
     编辑方格对话框
     ============================================================ */
  function setEditorError(message) {
    els.editorError.textContent = message || '';
    els.editorError.hidden = !message;
  }

  function clearEditorError() {
    if (!els.editorError.hidden) {
      els.editorError.hidden = true;
      els.editorError.textContent = '';
    }
  }

  function buildIconPalette() {
    const frag = document.createDocumentFragment();
    for (const [id, label] of ICONS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'icon-option';
      btn.dataset.icon = id;
      btn.title = label;
      btn.setAttribute('aria-label', '使用图标：' + label);
      btn.setAttribute('aria-pressed', 'false');
      btn.appendChild(createSvgIcon(id));
      btn.addEventListener('click', () => {
        if (!draft || iconBusy) return;
        setDraftIcon({ kind: 'builtin', id });
      });
      frag.appendChild(btn);
    }
    els.iconGrid.replaceChildren(frag);
  }

  function syncEditorIconControls() {
    if (!draft) return;
    const icon = draft.icon;
    for (const btn of els.iconGrid.querySelectorAll('.icon-option')) {
      btn.setAttribute('aria-pressed', String(icon.kind === 'builtin' && btn.dataset.icon === icon.id));
    }
    els.iconKindLabel.textContent = icon.kind === 'emoji'
      ? '自定义字符'
      : icon.kind === 'image' ? '自定义图标' : '内置图标';
  }

  function renderPreview() {
    if (!draft) return;
    const holder = document.createElement('div');
    holder.className = 'tile-icon';
    fillIcon(holder, draft.icon);
    els.editorPreview.replaceChildren(holder);
  }

  function setDraftIcon(icon, options) {
    if (!draft) return;
    const normalized = normalizeIcon(icon);
    draft.icon = normalized || { kind: 'builtin', id: 'link' };
    const fromEmoji = !!(options && options.fromEmoji);
    if (!fromEmoji) {
      els.emojiInput.value = draft.icon.kind === 'emoji' ? draft.icon.value : '';
    }
    clearEditorError();
    renderPreview();
    syncEditorIconControls();
  }

  function defaultIconForDraft() {
    const text = (draft ? draft.name + ' ' + draft.url : '').toLowerCase();
    return { kind: 'builtin', id: guessIcon(text) };
  }

  function openEditor(index) {
    if (els.editorDialog.open) return;
    if (!Number.isInteger(index) || index < 0 || index >= TILE_COUNT) return;
    hideHint();
    editingIndex = index;
    editorSession += 1;
    iconBusy = false;
    emojiComposing = false;

    const existing = tileState[index];
    if (existing) {
      draft = { name: existing.name, url: existing.url, icon: cloneIcon(existing.icon) };
    } else {
      draft = { name: '', url: '', icon: { kind: 'builtin', id: 'link' } };
    }

    els.editorPosition.textContent = '第 ' + (Math.floor(index / COLS) + 1) + ' 行 · 第 ' + (index % COLS + 1) + ' 列';
    els.nameInput.value = draft.name;
    els.urlInput.value = draft.url;
    els.emojiInput.value = draft.icon.kind === 'emoji' ? draft.icon.value : '';
    els.clearCellBtn.disabled = !existing;
    els.uploadIconBtn.disabled = false;
    editorSubmitBtn.disabled = false;
    els.iconFileInput.value = '';
    clearEditorError();
    renderPreview();
    syncEditorIconControls();

    els.editorDialog.showModal();
    requestAnimationFrame(() => {
      if (!els.editorDialog.open) return;
      els.nameInput.focus();
      els.nameInput.select();
    });
  }

  function submitEditor(event) {
    event.preventDefault();
    if (iconBusy || editingIndex === null || !draft) return;
    const urlRes = normalizeUrl(els.urlInput.value);
    if (!urlRes.ok) {
      setEditorError(urlRes.error);
      els.urlInput.focus();
      return;
    }
    const icon = normalizeIcon(draft.icon);
    if (!icon) {
      setEditorError('请选择一个图标，或输入表情 / 字符作为标志。');
      return;
    }
    const name = cleanName(els.nameInput.value);
    const cell = { name, url: urlRes.url, icon };
    const index = editingIndex;
    const next = tileState.slice();
    next[index] = cell;
    tileState = next;
    const saved = persistBoard();
    renderTile(index);
    els.editorDialog.close('saved');
    if (saved) showToast(name ? '已保存「' + name + '」' : '已保存链接');
    else showToast('已保存本次修改，但浏览器存储不可用或空间不足，刷新后可能丢失。', 'error', 5600);
  }

  function clearEditingCell() {
    if (editingIndex === null || iconBusy) return;
    const index = editingIndex;
    if (!tileState[index]) return;
    const next = tileState.slice();
    next[index] = null;
    tileState = next;
    const saved = persistBoard();
    renderTile(index);
    els.editorDialog.close('cleared');
    if (saved) showToast('已清空这个方格');
    else showToast('已清空，但浏览器存储不可用，刷新后可能恢复原样。', 'error', 5200);
  }

  function processEmojiInput() {
    if (!draft) return;
    const raw = els.emojiInput.value.trim();
    if (!raw) {
      if (draft.icon.kind === 'emoji') setDraftIcon(defaultIconForDraft(), { fromEmoji: true });
      return;
    }
    const limited = sliceGraphemes(raw, MAX_EMOJI_GRAPHEMES);
    if (!emojiComposing && limited !== els.emojiInput.value) els.emojiInput.value = limited;
    if (limited) setDraftIcon({ kind: 'emoji', value: limited }, { fromEmoji: true });
  }

  async function handleIconFile(file) {
    if (!file || !draft) return;
    const session = editorSession;
    iconBusy = true;
    els.uploadIconBtn.disabled = true;
    editorSubmitBtn.disabled = true;
    clearEditorError();
    try {
      const icon = await makeIconFromFile(file);
      if (session !== editorSession || !draft) return;
      setDraftIcon(icon);
      showToast('图标图片已就绪，点击「保存」即可应用。', 'info', 2600);
    } catch (err) {
      if (session === editorSession) {
        setEditorError((err && err.message) || '图标处理失败，请换一张图片后重试。');
      }
    } finally {
      if (session === editorSession) {
        iconBusy = false;
        els.uploadIconBtn.disabled = false;
        editorSubmitBtn.disabled = false;
      }
      els.iconFileInput.value = '';
    }
  }

  /* ============================================================
     沉浸时刻：Purpose 字母漂浮、气泡方格碎裂、背景如水淹没
     ============================================================ */
  function buildBrandLetters() {
    if (!els.brand) return;
    const label = els.brand.getAttribute('aria-label') || els.brand.textContent.trim();
    const frag = document.createDocumentFragment();
    Array.from(label).forEach((ch) => {
      const outer = document.createElement('span');
      outer.className = 'brand-letter';
      outer.setAttribute('aria-hidden', 'true');
      const inner = document.createElement('span');
      inner.className = 'brand-letter-float';
      inner.textContent = ch;
      outer.appendChild(inner);
      frag.appendChild(outer);
    });
    els.brand.replaceChildren(frag);
  }

  /* 小型确定性伪随机：每次入场的气泡轨迹略有变化但互不重复 */
  function seededUnit(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function clearBubbleBurst() {
    clearTimeout(burstTimer);
    if (burstLayer) {
      burstLayer.remove();
      burstLayer = null;
    }
  }

  /* 为 24 个方格写入各自的爆裂轨迹，并在爆裂层中生成气泡轮廓与玻璃碎片。
     返回 null 表示用户偏好减少动态效果，不创建粒子层。 */
  function makeBubbleBurstLayer() {
    clearBubbleBurst();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let layer = null;
    if (!reduce) {
      layer = document.createElement('div');
      layer.className = 'bubble-bursts';
      layer.setAttribute('aria-hidden', 'true');
    }
    const tiles = Array.from(els.grid.querySelectorAll('.tile'));
    tiles.forEach((tile, i) => {
      const rect = tile.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const delay = Math.min(.12, .028 * (Math.abs(col - (COLS - 1) / 2) + Math.abs(row - 1.5)));
      const bx = (col - 2.5) * rect.width * .12 + (seededUnit(i + 1) - .5) * rect.width * .16;
      const by = (-.28 - seededUnit(i + 21) * .26) * rect.height;
      const br = (seededUnit(i + 41) - .5) * 22;
      tile.style.setProperty('--burst-x', bx.toFixed(1) + 'px');
      tile.style.setProperty('--burst-y', by.toFixed(1) + 'px');
      tile.style.setProperty('--burst-r', br.toFixed(1) + 'deg');
      tile.style.setProperty('--burst-delay', delay.toFixed(3) + 's');
      tile.style.setProperty('--burst-dur', (0.70 + seededUnit(i + 61) * .20).toFixed(3) + 's');
      if (!layer) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      /* 一层跟随方格鼓起、上浮的透明气泡轮廓 */
      const bubble = document.createElement('span');
      bubble.className = 'burst-bubble';
      bubble.style.left = cx.toFixed(1) + 'px';
      bubble.style.top = cy.toFixed(1) + 'px';
      bubble.style.width = rect.width.toFixed(1) + 'px';
      bubble.style.height = rect.height.toFixed(1) + 'px';
      bubble.style.setProperty('--delay', (delay + 0.02).toFixed(3) + 's');
      bubble.style.setProperty('--dur', (0.72 + seededUnit(i + 81) * .18).toFixed(3) + 's');
      layer.appendChild(bubble);

      /* 八片大小不一的玻璃碎片 / 水珠从气泡边缘向外飞散 */
      for (let k = 0; k < 8; k += 1) {
        const seed = i * 13 + k * 3 + 7;
        const angle = (-Math.PI / 2) + (k / 8) * Math.PI * 2 + (seededUnit(seed) - .5) * .48;
        const size = Math.max(5, rect.width * (0.065 + seededUnit(seed + 1) * .11));
        const dist = rect.width * (0.36 + seededUnit(seed + 2) * .42);
        const shard = document.createElement('i');
        shard.className = 'burst-shard';
        shard.style.left = (cx + Math.cos(angle) * rect.width * .30).toFixed(1) + 'px';
        shard.style.top = (cy + Math.sin(angle) * rect.height * .30).toFixed(1) + 'px';
        shard.style.setProperty('--size', size.toFixed(1) + 'px');
        shard.style.setProperty('--ex', (Math.cos(angle) * dist).toFixed(1) + 'px');
        shard.style.setProperty('--ey', (Math.sin(angle) * dist - rect.height * .24).toFixed(1) + 'px');
        shard.style.setProperty('--rot', ((seededUnit(seed + 3) - .5) * 240).toFixed(0) + 'deg');
        shard.style.setProperty('--scale', (0.55 + seededUnit(seed + 4) * .55).toFixed(2));
        shard.style.setProperty('--delay', (delay + 0.01 + seededUnit(seed + 5) * .05).toFixed(3) + 's');
        shard.style.setProperty('--dur', (0.66 + seededUnit(seed + 6) * .28).toFixed(3) + 's');
        layer.appendChild(shard);
      }
    });
    return layer && layer.childElementCount ? layer : null;
  }

  function measureFocusSource() {
    const r = els.now.getBoundingClientRect();
    const csClock = getComputedStyle(els.clock);
    const csDate = getComputedStyle(els.date);
    const csLabel = getComputedStyle(els.timeLabel);
    const csNow = getComputedStyle(els.now);
    const csLine = getComputedStyle(els.timeLine);
    const gap = (v) => (v && v !== 'normal' ? v : '0px');
    return {
      rect: { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height },
      clockPx: csClock.fontSize,
      datePx: csDate.fontSize,
      labelPx: csLabel.fontSize,
      dateLS: csDate.letterSpacing,
      nowGap: gap(csNow.rowGap),
      lineGap: gap(csLine.columnGap)
    };
  }

  /* 时间/日期从原位置、原字号舒展放大到屏幕中心；只有字号、间距和位置在动 */
  function animateFocusEnter(source, session) {
    focusAnimations.forEach((a) => { try { a.cancel(); } catch (_) {} });
    focusAnimations = [];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = els.focusNow.getBoundingClientRect();
    if (!target.width || !target.height || !source.rect.width) return;
    const csClock = getComputedStyle(els.focusClock);
    const csDate = getComputedStyle(els.focusDate);
    const csLabel = getComputedStyle(els.focusLabel);
    const csNow = getComputedStyle(els.focusNow);
    const csLine = getComputedStyle(els.focusTimeLine);
    const gap = (v) => (v && v !== 'normal' ? v : '0px');
    const dx = (source.rect.left + source.rect.right) / 2 - (target.left + target.right) / 2;
    const dy = (source.rect.top + source.rect.bottom) / 2 - (target.top + target.bottom) / 2;
    const timing = { duration: 1120, easing: 'cubic-bezier(.3, .06, .22, 1)', fill: 'both' };
    const run = (el, from, to) => {
      if (!el) return;
      focusAnimations.push(el.animate([from, to], timing));
    };
    run(els.focusNow, { transform: 'translate(' + dx.toFixed(2) + 'px, ' + dy.toFixed(2) + 'px)' }, { transform: 'translate(0px, 0px)' });
    run(els.focusClock, { fontSize: source.clockPx }, { fontSize: csClock.fontSize });
    run(els.focusDate, { fontSize: source.datePx, letterSpacing: source.dateLS }, { fontSize: csDate.fontSize, letterSpacing: csDate.letterSpacing });
    run(els.focusLabel, { fontSize: source.labelPx }, { fontSize: csLabel.fontSize });
    run(els.focusNow, { rowGap: source.nowGap }, { rowGap: gap(csNow.rowGap) });
    run(els.focusTimeLine, { columnGap: source.lineGap }, { columnGap: gap(csLine.columnGap) });
    const current = focusAnimations.slice();
    Promise.allSettled(current.map((a) => a.finished)).then(() => {
      if (session !== focusSession || !document.body.classList.contains('is-immersed')) return;
      current.forEach((a) => { try { a.cancel(); } catch (_) {} });
      focusAnimations = focusAnimations.filter((a) => !current.includes(a));
    });
  }

  function enterImmersion() {
    if (document.body.classList.contains('is-immersed')) return;
    const root = document.documentElement;
    root.classList.remove('immersion-snap');
    const source = measureFocusSource();
    const layer = makeBubbleBurstLayer();
    focusSession += 1;
    const session = focusSession;

    root.classList.add('is-immersed');
    document.body.classList.add('is-immersed');
    els.grid.inert = true;
    els.grid.setAttribute('aria-hidden', 'true');
    if (els.footer) els.footer.inert = true;
    if (layer) {
      document.body.appendChild(layer);
      burstLayer = layer;
      burstTimer = setTimeout(() => {
        if (burstLayer === layer) burstLayer = null;
        layer.remove();
      }, 2400);
    }
    animateFocusEnter(source, session);
  }

  /* 第二次右键 / Esc：不走任何动画，一帧内回到进入前的普通状态 */
  function exitImmersion() {
    if (!document.body.classList.contains('is-immersed')) return;
    focusSession += 1;
    const root = document.documentElement;
    root.classList.add('immersion-snap');
    focusAnimations.forEach((a) => { try { a.cancel(); } catch (_) {} });
    focusAnimations = [];
    clearBubbleBurst();
    document.body.classList.remove('is-immersed');
    root.classList.remove('is-immersed');
    els.grid.inert = false;
    els.grid.removeAttribute('aria-hidden');
    if (els.footer) els.footer.inert = false;
    /* 先禁掉过渡读取一次最终样式，再恢复过渡能力：不会从沉浸状态补播回去的动画 */
    void document.body.offsetWidth;
    root.classList.remove('immersion-snap');
  }

  /* ============================================================
     排版管理：固定 N×M 网格 / 自由摆放
     ============================================================ */
  function setLayoutStatus(message, kind) {
    if (!els.layoutStatus) return;
    els.layoutStatus.textContent = message || '';
    els.layoutStatus.dataset.kind = kind || 'info';
  }

  function layoutModeText(mode) {
    return mode === 'free' ? '自由摆放' : '固定网格';
  }

  function buildLayoutPresets() {
    const frag = document.createDocumentFragment();
    for (const preset of LAYOUT_PRESETS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'layout-preset';
      btn.dataset.cols = String(preset.cols);
      btn.dataset.rows = String(preset.rows);
      btn.innerHTML = '';
      const strong = document.createElement('strong');
      strong.textContent = preset.label;
      const small = document.createElement('span');
      small.textContent = preset.note;
      btn.appendChild(strong);
      btn.appendChild(small);
      btn.addEventListener('click', () => {
        if (!layoutDraft) return;
        layoutDraft.cols = preset.cols;
        layoutDraft.rows = preset.rows;
        setLayoutStatus('');
        syncLayoutControls();
      });
      frag.appendChild(btn);
    }
    els.layoutPresets.replaceChildren(frag);
  }

  function syncLayoutControls() {
    if (!layoutDraft) return;
    const d = layoutDraft;
    els.layoutCols.value = String(d.cols);
    els.layoutRows.value = String(d.rows);
    els.layoutModeGrid.setAttribute('aria-pressed', String(d.mode === 'grid'));
    els.layoutModeFree.setAttribute('aria-pressed', String(d.mode === 'free'));
    els.layoutModeGrid.classList.toggle('is-active', d.mode === 'grid');
    els.layoutModeFree.classList.toggle('is-active', d.mode === 'free');
    els.colsMinus.disabled = d.cols <= MIN_COLS;
    els.colsPlus.disabled = d.cols >= MAX_COLS || (d.cols + 1) * d.rows > MAX_TILES;
    els.rowsMinus.disabled = d.rows <= MIN_ROWS;
    els.rowsPlus.disabled = d.rows >= MAX_ROWS || (d.rows + 1) * d.cols > MAX_TILES;
    for (const btn of els.layoutPresets.querySelectorAll('.layout-preset')) {
      btn.classList.toggle('is-active', Number(btn.dataset.cols) === d.cols && Number(btn.dataset.rows) === d.rows);
    }
    els.layoutCount.textContent = '当前生效：' + COLS + ' 列 × ' + ROWS + ' 行 · '
      + layoutModeText(layout.mode) + ' · ' + TILE_COUNT + ' 个方格';
    els.layoutHint.textContent = d.mode === 'free'
      ? '自由摆放：按住任意方格拖到任意位置，松手就保存在那里；拖到另一个方格附近会与它交换位置。方格不会被挤出画面。'
      : '固定网格：按住任意方格拖到另一个方格上，松手交换两者内容；方格会始终保持整齐的 ' + d.cols + ' 列 × ' + d.rows + ' 行。';
    const changed = d.cols !== COLS || d.rows !== ROWS || d.mode !== layout.mode;
    els.layoutApplyBtn.disabled = !changed || importBusy;
    els.layoutResetBtn.disabled = importBusy;
    els.layoutModeGrid.disabled = importBusy;
    els.layoutModeFree.disabled = importBusy;
    els.layoutCols.disabled = importBusy;
    els.layoutRows.disabled = importBusy;
    els.layoutExportBtn.disabled = importBusy;
    els.layoutImportBtn.disabled = importBusy;
  }

  function setDraftDimensions(rows, cols, announce) {
    if (!layoutDraft) return;
    const r = Math.round(Number(rows));
    const c = Math.round(Number(cols));
    if (!Number.isFinite(r) || !Number.isFinite(c)) {
      syncLayoutControls();
      return;
    }
    if (r < MIN_ROWS || r > MAX_ROWS || c < MIN_COLS || c > MAX_COLS) {
      setLayoutStatus('行数范围 ' + MIN_ROWS + '–' + MAX_ROWS + '，列数范围 ' + MIN_COLS + '–' + MAX_COLS + '。', 'error');
      syncLayoutControls();
      return;
    }
    if (r * c > MAX_TILES) {
      setLayoutStatus('最多支持 ' + MAX_TILES + ' 个方格，当前组合是 ' + r + ' × ' + c + ' = ' + (r * c) + ' 个。', 'error');
      syncLayoutControls();
      return;
    }
    layoutDraft.rows = r;
    layoutDraft.cols = c;
    if (announce) setLayoutStatus('');
    syncLayoutControls();
  }

  function adjustDraft(rowsDelta, colsDelta) {
    if (!layoutDraft || importBusy) return;
    const r = layoutDraft.rows + rowsDelta;
    const c = layoutDraft.cols + colsDelta;
    if (r < MIN_ROWS || r > MAX_ROWS || c < MIN_COLS || c > MAX_COLS) {
      syncLayoutControls();
      return;
    }
    if (r * c > MAX_TILES) {
      setLayoutStatus('最多支持 ' + MAX_TILES + ' 个方格，不能再增加了。', 'error');
      return;
    }
    layoutDraft.rows = r;
    layoutDraft.cols = c;
    setLayoutStatus('');
    syncLayoutControls();
  }

  function openLayoutManager() {
    if (!els.layoutDialog || els.layoutDialog.open || importBusy) return;
    if (document.body.classList.contains('is-immersed')) exitImmersion();
    layoutDraft = { rows: ROWS, cols: COLS, mode: layout.mode };
    els.layoutFileInput.value = '';
    setLayoutStatus('');
    syncLayoutControls();
    els.layoutDialog.showModal();
  }

  function resetLayoutDraft() {
    if (!layoutDraft || importBusy) return;
    layoutDraft = { rows: 4, cols: 6, mode: 'grid' };
    setLayoutStatus('已选择默认排版（6 列 × 4 行 · 固定网格），点击「应用更改」后才会生效。');
    syncLayoutControls();
  }

  function applyLayoutDraft() {
    if (!layoutDraft || importBusy) return;
    const rows = layoutDraft.rows;
    const cols = layoutDraft.cols;
    const mode = layoutDraft.mode === 'free' ? 'free' : 'grid';
    if (rows === ROWS && cols === COLS && mode === layout.mode) {
      els.layoutDialog.close('cancel');
      return;
    }
    const count = rows * cols;
    const beforeCount = TILE_COUNT;
    const beforeTiles = tileState;
    let dropped = 0;
    if (beforeCount > count) {
      for (let i = count; i < beforeCount; i += 1) if (beforeTiles[i]) dropped += 1;
    }
    if (dropped > 0 && !window.confirm(
      '缩到 ' + cols + ' 列 × ' + rows + ' 行后，超出新方格数量的 ' + dropped
      + ' 个已有方格会被移除。\n\n确定继续吗？建议先取消并点「导出完整备份」留一份。'
    )) return;
    const nextTiles = Array.from({ length: count }, (_, i) => tileState[i] || null);
    let nextPositions;
    if (mode === 'free') {
      const defaults = defaultPositions(rows, cols);
      nextPositions = Array.from({ length: count }, (_, i) => (
        layout.mode === 'free' && tilePositions[i]
          ? { x: tilePositions[i].x, y: tilePositions[i].y }
          : defaults[i]
      ));
    } else {
      nextPositions = defaultPositions(rows, cols);
    }
    const nextBoard = { rows, cols, mode, tiles: nextTiles, positions: nextPositions };
    setBoardState(nextBoard);
    const saved = persistBoard();
    buildGrid();
    els.layoutDialog.close('applied');

    let message = '排版已应用：' + cols + ' 列 × ' + rows + ' 行 · ' + layoutModeText(mode) + '。';
    if (dropped > 0) message += '超出新方格数量的 ' + dropped + ' 个链接已移除。';
    if (mode === 'free') message += ' 按住方格即可自由拖动。';
    if (!saved) message += ' 但浏览器本地存储不可用，刷新后可能丢失。';
    showToast(message, saved ? (dropped ? 'info' : 'success') : 'error', 5600);
  }

  /* ============================================================
     方格拖动：网格模式交换内容，自由模式任意摆放
     ============================================================ */
  function findDropTarget(drag, x, y) {
    const tiles = els.grid.querySelectorAll('.tile');
    let best = null;
    let bestDistance = Infinity;
    for (const el of tiles) {
      if (el === drag.el) continue;
      const index = Number(el.dataset.index);
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) continue;
      const nx = (x - (rect.left + rect.width / 2)) / rect.width;
      const ny = (y - (rect.top + rect.height / 2)) / rect.height;
      const distance = Math.sqrt(nx * nx + ny * ny);
      /* 自由模式只有拖到另一个方格中心附近才交换；拖到方格之间的空位就留在那里。 */
      const radius = layout.mode === 'free' ? 0.55 : 0.96;
      if (distance <= radius && distance < bestDistance) {
        bestDistance = distance;
        best = { index, el };
      }
    }
    return best;
  }

  function activateTileDrag(d) {
    if (!d || dragState !== d || d.active) return;
    d.active = true;
    clearTimeout(d.timer);
    const rect = d.el.getBoundingClientRect();
    d.width = rect.width;
    d.height = rect.height;
    d.offsetX = Math.max(0, Math.min(rect.width, d.lastX - rect.left));
    d.offsetY = Math.max(0, Math.min(rect.height, d.lastY - rect.top));
    /* 固定网格里被拖的方格会变成 position:fixed，必须留下一个占位块，
       否则后面的方格会立刻补位，鼠标明明拖到相邻格却交换了别的格。 */
    if (layout.mode !== 'free' && !d.placeholder) {
      const placeholder = document.createElement('div');
      placeholder.className = 'tile-drag-placeholder';
      placeholder.setAttribute('aria-hidden', 'true');
      placeholder.style.width = rect.width + 'px';
      placeholder.style.height = rect.height + 'px';
      d.el.parentNode.insertBefore(placeholder, d.el);
      d.placeholder = placeholder;
    }
    d.el.classList.add('is-dragging');
    d.el.style.width = rect.width + 'px';
    d.el.style.height = rect.height + 'px';
    d.el.style.setProperty('--drag-x', rect.left + 'px');
    d.el.style.setProperty('--drag-y', rect.top + 'px');
    try { d.el.setPointerCapture(d.pointerId); } catch (_) { /* 某些环境不支持捕获，window 监听仍能收到移动 */ }
    updateTileDrag(d, d.lastX, d.lastY);
  }

  function updateTileDrag(d, x, y) {
    if (!d || !d.active) return;
    d.lastX = x;
    d.lastY = y;
    const left = x - d.offsetX;
    const top = y - d.offsetY;
    d.el.style.setProperty('--drag-x', left.toFixed(1) + 'px');
    d.el.style.setProperty('--drag-y', top.toFixed(1) + 'px');
    const target = findDropTarget(d, x, y);
    if (d.targetEl && d.targetEl !== (target && target.el)) d.targetEl.classList.remove('is-drop-target');
    d.target = target ? target.index : null;
    d.targetEl = target ? target.el : null;
    if (d.targetEl) d.targetEl.classList.add('is-drop-target');
  }

  function cleanupTileDrag(d) {
    if (!d) return;
    clearTimeout(d.timer);
    if (d.placeholder) {
      try { d.placeholder.remove(); } catch (_) { /* ignore */ }
      d.placeholder = null;
    }
    for (const el of els.grid.querySelectorAll('.tile.is-drop-target')) el.classList.remove('is-drop-target');
    if (d.el) {
      d.el.classList.remove('is-dragging');
      d.el.style.removeProperty('--drag-x');
      d.el.style.removeProperty('--drag-y');
      d.el.style.removeProperty('width');
      d.el.style.removeProperty('height');
      try { if (d.el.hasPointerCapture && d.el.hasPointerCapture(d.pointerId)) d.el.releasePointerCapture(d.pointerId); } catch (_) { /* ignore */ }
    }
  }

  function beginTileDrag(event) {
    if (dragState || event.button !== 0 || event.isPrimary === false) return;
    if (document.body.classList.contains('is-immersed')) return;
    if (els.editorDialog.open || els.settingsDialog.open || els.layoutDialog.open || els.usageDialog.open) return;
    const tile = event.target.closest('.tile');
    if (!tile) return;
    const index = Number(tile.dataset.index);
    if (!Number.isInteger(index) || index < 0 || index >= TILE_COUNT) return;
    const d = {
      pointerId: event.pointerId,
      index,
      el: tile,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      active: false,
      target: null,
      targetEl: null,
      placeholder: null,
      timer: 0
    };
    dragState = d;
    d.timer = setTimeout(() => activateTileDrag(d), 320);
  }

  function moveTileDrag(event) {
    const d = dragState;
    if (!d || event.pointerId !== d.pointerId) return;
    if (!d.active) {
      d.lastX = event.clientX;
      d.lastY = event.clientY;
      const dx = event.clientX - d.startX;
      const dy = event.clientY - d.startY;
      if (dx * dx + dy * dy < 64) return;
      activateTileDrag(d);
    }
    if (d.active) {
      if (event.cancelable) event.preventDefault();
      updateTileDrag(d, event.clientX, event.clientY);
    }
  }

  function finishTileDrag(event, cancelled) {
    const d = dragState;
    if (!d || (event && event.pointerId !== d.pointerId)) return;
    clearTimeout(d.timer);
    if (!d.active) {
      dragState = null;
      return;
    }
    if (event && event.cancelable) event.preventDefault();
    suppressTileClickUntil = Date.now() + 500;
    dragState = null;
    const target = d.target;
    const index = d.index;
    if (cancelled) {
      cleanupTileDrag(d);
      return;
    }

    if (layout.mode === 'free') {
      if (target !== null && target !== undefined && target !== index) {
        const tmp = tilePositions[index];
        tilePositions[index] = tilePositions[target];
        tilePositions[target] = tmp;
      } else {
        const gridRect = els.grid.getBoundingClientRect();
        const spanX = Math.max(1, gridRect.width - d.width);
        const spanY = Math.max(1, gridRect.height - d.height);
        const x = (d.lastX - d.offsetX - gridRect.left) / spanX;
        const y = (d.lastY - d.offsetY - gridRect.top) / spanY;
        tilePositions[index] = {
          x: Math.round(Math.min(1, Math.max(0, x)) * 10000) / 10000,
          y: Math.round(Math.min(1, Math.max(0, y)) * 10000) / 10000
        };
      }
    } else if (target !== null && target !== undefined && target !== index) {
      const tmp = tileState[index];
      tileState[index] = tileState[target];
      tileState[target] = tmp;
    } else {
      cleanupTileDrag(d);
      return;
    }
    cleanupTileDrag(d);
    buildGrid();
    const saved = persistBoard();
    if (!saved) showToast('位置已更新，但浏览器存储不可用，刷新后可能丢失。', 'error', 5200);
    else if (layout.mode === 'free') showToast(target !== null && target !== index ? '已交换两个方格的位置' : '位置已保存', 'info', 1800);
    else showToast('已交换两个方格', 'info', 1800);
  }

  /* ============================================================
     完整备份：方格 + 排版 + 背景壁纸（JSON 内嵌图片 / 视频）
     ============================================================ */
  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 2 : 1) + ' MB';
    return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB';
  }

  function backupFileStamp(date) {
    const pad2 = (v) => String(v).padStart(2, '0');
    return date.getFullYear() + pad2(date.getMonth() + 1) + pad2(date.getDate())
      + '-' + pad2(date.getHours()) + pad2(date.getMinutes()) + pad2(date.getSeconds());
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('读取背景文件失败。'));
      reader.readAsDataURL(blob);
    });
  }

  async function exportBackup() {
    if (importBusy) return;
    if (restorePending) {
      setLayoutStatus('背景仍在载入，请稍等片刻再导出。', 'error');
      return;
    }
    els.layoutExportBtn.disabled = true;
    setLayoutStatus('正在整理方格与背景，准备导出…');
    try {
      const board = boardSnapshot();
      let bgRecord = null;
      if (background.type !== 'default') {
        let rec = null;
        try { rec = await idbGetBackground(); } catch (_) { rec = null; }
        if (rec && rec.blob && (rec.type === 'image' || rec.type === 'video')) {
          bgRecord = { type: rec.type, name: rec.name || '', theme: rec.theme || background.theme, blob: rec.blob };
        } else {
          throw new Error('未能读取当前自定义背景，备份没有生成；请先重新选择一次背景后再试。');
        }
      }
      let bgDataUrl = null;
      if (bgRecord) bgDataUrl = await blobToDataUrl(bgRecord.blob);
      const payload = {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        exportedAt: new Date().toISOString(),
        generator: 'Purpose-Next',
        board: {
          rows: board.rows,
          cols: board.cols,
          mode: board.mode,
          tiles: board.tiles,
          positions: board.mode === 'free' ? board.positions : []
        },
        background: bgRecord ? {
          type: bgRecord.type,
          name: bgRecord.name,
          theme: bgRecord.theme,
          mime: bgRecord.blob.type || (bgRecord.type === 'video' ? 'video/mp4' : 'image/png'),
          size: bgRecord.blob.size,
          dataUrl: bgDataUrl
        } : null
      };
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json;charset=utf-8' });
      if (blob.size > MAX_BACKUP_BYTES) {
        throw new Error('完整备份有 ' + formatBytes(blob.size) + '，超过单文件 ' + formatBytes(MAX_BACKUP_BYTES) + ' 的上限。请换小一点的背景文件。');
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Purpose备份-' + backupFileStamp(new Date()) + '.json';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 90000);
      const filled = board.tiles.filter(Boolean).length;
      const summary = bgRecord
        ? '已导出完整备份：' + board.cols + '×' + board.rows + ' 排版、' + filled + ' 个方格、' + (bgRecord.type === 'video' ? '背景视频' : '背景壁纸') + '，共 ' + formatBytes(blob.size) + '。'
        : '已导出方格备份：' + board.cols + '×' + board.rows + ' 排版、' + filled + ' 个方格；当前是默认背景，备份中没有背景文件（' + formatBytes(blob.size) + '）。';
      setLayoutStatus(summary, 'success');
      showToast('备份文件已导出，包含方格与当前背景。', 'success', 3800);
    } catch (err) {
      const message = (err && err.message) || '导出失败，请稍后重试。';
      setLayoutStatus(message, 'error');
      showToast('导出失败：' + message, 'error', 5200);
    } finally {
      syncLayoutControls();
    }
  }

  async function parseBackupData(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('备份文件内容格式不正确。');
    if (data.format !== BACKUP_FORMAT) throw new Error('这不是 Purpose 的备份文件（format 标识不匹配）。');
    if (data.version !== BACKUP_VERSION) {
      throw new Error(Number(data.version) > BACKUP_VERSION ? '这个备份来自更新版本，当前新版页面无法导入。' : '这个备份版本不受支持。');
    }
    const b = data.board;
    if (!b || typeof b !== 'object') throw new Error('备份缺少方格排版数据。');
    const rows = Number(b.rows);
    const cols = Number(b.cols);
    if (!Number.isInteger(rows) || !Number.isInteger(cols)) throw new Error('备份里的行列数无效。');
    if (rows < MIN_ROWS || rows > MAX_ROWS || cols < MIN_COLS || cols > MAX_COLS) {
      throw new Error('备份排版超出支持范围：行数 ' + MIN_ROWS + '–' + MAX_ROWS + '，列数 ' + MIN_COLS + '–' + MAX_COLS + '。');
    }
    const count = rows * cols;
    if (count > MAX_TILES) throw new Error('备份包含 ' + count + ' 个方格，超过上限 ' + MAX_TILES + ' 个。');
    if (!Array.isArray(b.tiles) || b.tiles.length !== count) {
      throw new Error('备份的方格数量与 ' + cols + '×' + rows + ' 排版不一致。');
    }
    if (b.mode !== 'grid' && b.mode !== 'free') throw new Error('备份里的排版模式无效。');
    const tiles = Array.from({ length: count }, () => null);
    for (let i = 0; i < count; i += 1) {
      const t = b.tiles[i];
      if (t === null) continue;
      if (!t || typeof t !== 'object') throw new Error('第 ' + (i + 1) + ' 个方格的数据无效。');
      const urlRes = normalizeUrl(t.url);
      const icon = normalizeIcon(t.icon);
      if (!urlRes.ok) throw new Error('第 ' + (i + 1) + ' 个方格的网址无效：' + urlRes.error);
      if (!icon) throw new Error('第 ' + (i + 1) + ' 个方格的图标无效。');
      tiles[i] = { name: cleanName(t.name), url: urlRes.url, icon };
    }
    let positions = defaultPositions(rows, cols);
    if (b.mode === 'free') {
      if (!Array.isArray(b.positions) || b.positions.length !== count) throw new Error('自由排版的位置数据缺失或数量不匹配。');
      positions = [];
      for (let i = 0; i < count; i += 1) {
        const p = b.positions[i];
        if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1) {
          throw new Error('第 ' + (i + 1) + ' 个方格的自由位置无效。');
        }
        positions.push({ x: p.x, y: p.y });
      }
    }
    const board = { rows, cols, mode: b.mode, tiles, positions };

    let backgroundRecord = null;
    const bg = data.background;
    if (bg !== null && bg !== undefined) {
      if (typeof bg !== 'object' || Array.isArray(bg)) throw new Error('备份里的背景数据格式无效。');
      if (bg.type !== 'image' && bg.type !== 'video') throw new Error('备份里的背景类型无效。');
      if (typeof bg.dataUrl !== 'string' || bg.dataUrl.indexOf('data:') !== 0) throw new Error('备份缺少背景文件数据。');
      const comma = bg.dataUrl.indexOf(',');
      if (comma < 8) throw new Error('备份里的背景文件数据损坏。');
      const header = bg.dataUrl.slice(5, comma);
      const headerParts = header.split(';');
      const mime = (headerParts[0] || '').toLowerCase();
      const isBase64 = headerParts.slice(1).some((p) => p.toLowerCase() === 'base64');
      if (!isBase64) throw new Error('备份里的背景文件编码无效。');
      const expectedPrefix = bg.type === 'video' ? 'video/' : 'image/';
      if (mime.indexOf(expectedPrefix) !== 0) throw new Error('备份里的背景类型与文件内容不一致。');
      let blob;
      try {
        const response = await fetch(bg.dataUrl);
        blob = await response.blob();
      } catch (_) {
        throw new Error('无法解码备份里的背景文件。');
      }
      if (!blob || !blob.size) throw new Error('备份里的背景文件是空的。');
      if (bg.type === 'image' && !imageFileAllowed({ name: bg.name || 'background', type: mime })) {
        throw new Error('备份里的图片格式不受支持。');
      }
      if (bg.type === 'video' && !(mime === 'video/mp4' || mime === 'video/webm' || mime === 'video/x-m4v')) {
        throw new Error('备份里的视频格式不受支持，仅支持 MP4 或 WebM。');
      }
      const name = (typeof bg.name === 'string' && bg.name.trim() ? bg.name.trim().slice(0, 200) : (bg.type === 'video' ? '导入的背景视频' : '导入的背景图片'));
      const theme = (bg.theme === 'night' || bg.theme === 'ocean') ? bg.theme : (bg.type === 'video' ? 'night' : 'ocean');
      backgroundRecord = { blob, name, type: bg.type, theme, updatedAt: Date.now() };
    }
    return { board, backgroundRecord };
  }

  async function importBackupFile(file) {
    if (importBusy) return;
    if (!file) return;
    if (file.size === 0) {
      setLayoutStatus('这个文件是空的，请选择由新版导出的备份文件。', 'error');
      showToast('导入失败：文件是空的。', 'error', 3600);
      return;
    }
    if (file.size > MAX_BACKUP_BYTES) {
      setLayoutStatus('备份文件有 ' + formatBytes(file.size) + '，超过 ' + formatBytes(MAX_BACKUP_BYTES) + ' 的导入上限。', 'error');
      showToast('导入失败：备份文件过大。', 'error', 4200);
      return;
    }
    importBusy = true;
    syncLayoutControls();
    setLayoutStatus('正在读取并校验备份（不会先改动当前排版）…');
    let previousBoard = null;
    let previousBgRecord;
    let bgWritten = false;
    let boardApplied = false;
    let stage = 'read';
    try {
      let text;
      try {
        text = await file.text();
      } catch (_) {
        throw new Error('无法读取这个文件，请重试。');
      }
      let data;
      try {
        data = JSON.parse(text);
      } catch (_) {
        throw new Error('文件内容不是有效的 JSON，不是 Purpose 备份文件。');
      }
      stage = 'validate';
      const parsed = await parseBackupData(data);
      const nextBoard = parsed.board;
      const bgRec = parsed.backgroundRecord;
      stage = 'prepare';
      previousBoard = boardSnapshot();
      try { previousBgRecord = await idbGetBackground(); } catch (_) { previousBgRecord = undefined; }
      stage = 'apply';
      if (bgRec) {
        try {
          await idbPutBackground(bgRec);
          bgWritten = true;
        } catch (err) {
          throw new Error('写入背景失败：' + backgroundErrorText(err));
        }
      }
      setBoardState(nextBoard);
      const saved = persistBoard();
      boardApplied = true;
      buildGrid();
      if (bgRec) {
        restorePending = false;
        applyBackground({ type: bgRec.type, name: bgRec.name, url: URL.createObjectURL(bgRec.blob), theme: bgRec.theme });
        if (!writeBgMeta()) showToast('背景已应用，但浏览器限制了本地记录，下次打开可能不会自动恢复。', 'error', 5200);
      } else {
        restorePending = false;
        clearBgMeta();
        applyBackground(makeEmptyBackground());
        idbDeleteBackground().catch(() => {});
      }
      setSettingsStatus('');
      const filled = nextBoard.tiles.filter(Boolean).length;
      const summary = '已导入 ' + nextBoard.cols + ' × ' + nextBoard.rows + ' 排版、' + filled + ' 个方格、'
        + layoutModeText(nextBoard.mode) + (bgRec ? '，以及' + (bgRec.type === 'video' ? '背景视频' : '背景壁纸') + '。' : '；备份没有背景，已恢复默认背景。');
      els.layoutDialog.close('imported');
      showToast(summary + (saved ? '' : ' 注意：方格存储失败，刷新后可能丢失。'), saved ? 'success' : 'error', 5600);
      if (saved) setLayoutStatus(summary, 'success');
    } catch (err) {
      if (boardApplied && previousBoard) {
        setBoardState(previousBoard);
        persistBoard();
        buildGrid();
      }
      if (bgWritten) {
        try {
          if (previousBgRecord) await idbPutBackground(previousBgRecord);
          else await idbDeleteBackground();
        } catch (_) { /* 回滚背景缓存失败时保留当前页面状态 */ }
      }
      const prefix = stage === 'read' || stage === 'validate' || stage === 'prepare'
        ? '导入失败，当前排版没有被改动：'
        : '导入失败，已恢复导入前的状态：';
      const message = (err && err.message) || '无法导入这个备份文件。';
      setLayoutStatus(prefix + message, 'error');
      showToast('导入失败：' + message, 'error', 5600);
    } finally {
      importBusy = false;
      els.layoutFileInput.value = '';
      syncLayoutControls();
    }
  }

  function initLayoutUI() {
    if (!els.layoutDialog) return;
    buildLayoutPresets();
    els.layoutModeGrid.addEventListener('click', () => {
      if (!layoutDraft || importBusy) return;
      layoutDraft.mode = 'grid';
      setLayoutStatus('');
      syncLayoutControls();
    });
    els.layoutModeFree.addEventListener('click', () => {
      if (!layoutDraft || importBusy) return;
      layoutDraft.mode = 'free';
      setLayoutStatus('');
      syncLayoutControls();
    });
    els.colsMinus.addEventListener('click', () => adjustDraft(0, -1));
    els.colsPlus.addEventListener('click', () => adjustDraft(0, 1));
    els.rowsMinus.addEventListener('click', () => adjustDraft(-1, 0));
    els.rowsPlus.addEventListener('click', () => adjustDraft(1, 0));
    els.layoutCols.addEventListener('change', () => setDraftDimensions(els.layoutRows.value, els.layoutCols.value, true));
    els.layoutRows.addEventListener('change', () => setDraftDimensions(els.layoutRows.value, els.layoutCols.value, true));
    els.layoutCols.addEventListener('input', () => {
      if (!layoutDraft) return;
      const c = Math.round(Number(els.layoutCols.value));
      const r = layoutDraft.rows;
      if (Number.isFinite(c) && c >= MIN_COLS && c <= MAX_COLS && c * r <= MAX_TILES) {
        layoutDraft.cols = c;
        setLayoutStatus('');
        syncLayoutControls();
      }
    });
    els.layoutRows.addEventListener('input', () => {
      if (!layoutDraft) return;
      const r = Math.round(Number(els.layoutRows.value));
      const c = layoutDraft.cols;
      if (Number.isFinite(r) && r >= MIN_ROWS && r <= MAX_ROWS && r * c <= MAX_TILES) {
        layoutDraft.rows = r;
        setLayoutStatus('');
        syncLayoutControls();
      }
    });
    els.layoutApplyBtn.addEventListener('click', applyLayoutDraft);
    els.layoutResetBtn.addEventListener('click', resetLayoutDraft);
    els.layoutCancelBtn.addEventListener('click', () => { if (!importBusy) els.layoutDialog.close('cancel'); });
    els.layoutClose.addEventListener('click', () => { if (!importBusy) els.layoutDialog.close('cancel'); });
    els.layoutExportBtn.addEventListener('click', exportBackup);
    els.layoutImportBtn.addEventListener('click', () => {
      if (importBusy) return;
      els.layoutFileInput.value = '';
      els.layoutFileInput.click();
    });
    els.layoutFileInput.addEventListener('change', () => {
      const file = els.layoutFileInput.files && els.layoutFileInput.files[0];
      if (file) importBackupFile(file);
      else els.layoutFileInput.value = '';
    });
    els.layoutDropzone.addEventListener('dragenter', (event) => {
      if (importBusy) return;
      event.preventDefault();
      els.layoutDropzone.classList.add('is-dragover');
    });
    els.layoutDropzone.addEventListener('dragover', (event) => {
      if (importBusy) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      els.layoutDropzone.classList.add('is-dragover');
    });
    els.layoutDropzone.addEventListener('dragleave', (event) => {
      if (!els.layoutDropzone.contains(event.relatedTarget)) els.layoutDropzone.classList.remove('is-dragover');
    });
    els.layoutDropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      els.layoutDropzone.classList.remove('is-dragover');
      if (importBusy) return;
      const dt = event.dataTransfer;
      const files = dt && dt.files ? Array.from(dt.files) : [];
      if (!files.length) {
        setLayoutStatus('没有检测到文件，请把导出的 .json 备份文件拖进来。', 'error');
        return;
      }
      if (files.length > 1) {
        setLayoutStatus('一次只能导入一个备份文件，请只拖入一个 .json 文件。', 'error');
        return;
      }
      importBackupFile(files[0]);
    });
    els.layoutDialog.addEventListener('close', () => {
      layoutDraft = null;
      els.layoutDropzone.classList.remove('is-dragover');
      els.layoutFileInput.value = '';
    });
    const pickBackupFile = (event) => {
      if (importBusy) return;
      /* 导入按钮自己会触发文件选择；避免点击事件冒泡到拖拽区后再触发一次。 */
      if (event && event.target && event.target.closest && event.target.closest('button, input, a, label')) return;
      els.layoutFileInput.value = '';
      els.layoutFileInput.click();
    };
    els.layoutDropzone.addEventListener('click', pickBackupFile);
    els.layoutDropzone.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      pickBackupFile();
    });
    attachBackdropClose(els.layoutDialog);
  }

  /* ============================================================
     Edge 使用时间
     计时完全由同目录的 extension 扩展完成；起始页只通过桥接脚本
     读取“每天总毫秒数”，不接触、也不保存任何网址或浏览内容。
     ============================================================ */
  const USAGE_DAY_MS = 24 * 60 * 60 * 1000;

  function usagePad2(value) {
    return String(value).padStart(2, '0');
  }

  function beijingDayKey(timestamp) {
    const d = new Date((Number(timestamp) || Date.now()) + 8 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + usagePad2(d.getUTCMonth() + 1) + '-' + usagePad2(d.getUTCDate());
  }

  function usageDateObject(key) {
    const base = new Date(key + 'T00:00:00+08:00');
    if (!Number.isFinite(base.getTime())) return null;
    return new Date(base.getTime() + 8 * 3600 * 1000);
  }

  function usageShiftDay(key, delta) {
    const base = new Date(key + 'T00:00:00+08:00');
    if (!Number.isFinite(base.getTime())) return beijingDayKey(Date.now());
    /* 先按北京时间偏移，再取日期；不能直接对 UTC 时刻做 toISOString 截日期。 */
    return beijingDayKey(base.getTime() + delta * 24 * 60 * 60 * 1000);
  }

  function usageDateLabel(key, withWeekday) {
    const d = usageDateObject(key);
    if (!d) return key;
    const todayYear = Number(beijingDayKey(Date.now()).slice(0, 4));
    const head = (d.getUTCFullYear() === todayYear ? '' : d.getUTCFullYear() + '年')
      + (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日';
    return withWeekday ? head + ' · ' + WEEKDAYS[d.getUTCDay()] : head;
  }

  function formatUsageDuration(ms) {
    let total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const hours = Math.floor(total / 3600);
    total -= hours * 3600;
    const minutes = Math.floor(total / 60);
    const seconds = total - minutes * 60;
    return usagePad2(hours) + ':' + usagePad2(minutes) + ':' + usagePad2(seconds);
  }

  function formatUsageCompact(ms) {
    const value = Math.max(0, Number(ms) || 0);
    if (value <= 0) return '0';
    if (value < 60000) return Math.max(1, Math.floor(value / 1000)) + 's';
    if (value < 3600000) return Math.floor(value / 60000) + 'm';
    return Math.floor(value / 3600000) + 'h' + usagePad2(Math.floor((value % 3600000) / 60000)) + 'm';
  }

  function usageDayMs(key) {
    const value = Number(usage.days[key]);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  function usageLiveTodayMs(now) {
    const key = beijingDayKey(now);
    let ms = usageDayMs(key);
    if (usage.connected && usage.isOpen && key === usage.todayKey && usage.receivedAt) {
      ms += Math.max(0, now - usage.receivedAt);
    }
    return Math.max(0, Math.min(USAGE_DAY_MS, ms));
  }

  function usageExtensionFolder() {
    try {
      if (location.protocol === 'file:') {
        let path = decodeURIComponent(location.pathname || '');
        if (/^\/[A-Za-z]:/.test(path)) path = path.slice(1);
        path = path.replace(/\//g, '\\');
        const cut = path.lastIndexOf('\\');
        return (cut >= 0 ? path.slice(0, cut) : path) + '\\extension';
      }
      return new URL('extension/', location.href).href;
    } catch (_) {
      return 'extension';
    }
  }

  function copyPlainText(text) {
    const fallback = () => {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      area.style.pointerEvents = 'none';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      area.remove();
      if (!ok) throw new Error('copy failed');
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(text).catch(fallback);
    }
    try {
      fallback();
      return Promise.resolve();
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function renderUsageConnection(now) {
    if (!els.usageChip) return;
    const connected = usage.connected;
    const connecting = !connected && usage.connecting;
    els.usageChip.dataset.state = connected ? 'on' : connecting ? 'loading' : 'off';
    els.usageChipValue.textContent = connected
      ? formatUsageDuration(usageLiveTodayMs(now))
      : connecting ? '连接中…' : '未连接';
    els.usageChip.title = connected
      ? 'Edge 今日使用时间 ' + formatUsageDuration(usageLiveTodayMs(now)) + ' · 点击查看历史'
      : '点击查看 Edge 使用时间';
    els.usageStateBadge.dataset.state = connected ? 'on' : connecting ? 'loading' : 'off';
    els.usageStateBadge.textContent = connected ? '已连接' : connecting ? '连接中' : '未连接';
    if (connected) {
      els.usageStateText.textContent = usage.isOpen
        ? '已连接 · Edge 有打开的窗口，正在累计；关掉起始页也不会停'
        : '已连接 · 等待 Edge 打开普通窗口';
    } else if (connecting) {
      els.usageStateText.textContent = '正在连接本机计时扩展…';
    } else if (usage.error) {
      els.usageStateText.textContent = usage.error + '。按下面步骤检查后点「重新连接」。';
    } else {
      els.usageStateText.textContent = '未检测到计时扩展。按下面三步安装后即可计时。';
    }
    els.usageSetup.hidden = connected || connecting;
    els.usageReconnect.disabled = connecting;
  }

  function renderUsageHistory(now, todayKey) {
    const liveToday = usageLiveTodayMs(now);
    const dayKeys = Object.keys(usage.days)
      .filter((key) => /^\d{4}-\d{2}-\d{2}$/.test(key) && usageDayMs(key) > 0)
      .sort((a, b) => b.localeCompare(a));
    const historyKeys = dayKeys.slice();
    if (!historyKeys.includes(todayKey)) historyKeys.push(todayKey);
    historyKeys.sort((a, b) => b.localeCompare(a));
    els.usageEmptyHistory.hidden = dayKeys.length > 0;

    const signature = todayKey + '|' + usage.selectedKey + '|'
      + historyKeys.map((key) => key + ':' + Math.floor((key === todayKey ? liveToday : usageDayMs(key)) / 60000)).join(',');
    if (signature === usage.historySignature) return;
    usage.historySignature = signature;

    /* 最近 7 天柱状图：从 0.00 开始累计，柱子按这 7 天里的最大值缩放。 */
    const week = [];
    for (let back = 6; back >= 0; back -= 1) {
      const key = usageShiftDay(todayKey, -back);
      week.push({ key, ms: key === todayKey ? liveToday : usageDayMs(key) });
    }
    const maxMs = Math.max(1000, ...week.map((item) => item.ms));
    els.usageBars.replaceChildren();
    for (const item of week) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'usage-bar';
      button.dataset.date = item.key;
      if (item.key === usage.selectedKey) button.classList.add('is-selected');
      if (item.key === todayKey) button.classList.add('is-today');
      button.setAttribute('aria-label', usageDateLabel(item.key, true) + '，Edge 使用 '
        + formatUsageDuration(item.ms) + '，点击查看当天');
      const track = document.createElement('span');
      track.className = 'usage-bar-track';
      const fill = document.createElement('span');
      fill.className = 'usage-bar-fill';
      fill.style.height = item.ms > 0 ? Math.max(4, Math.round(item.ms / maxMs * 100)) + '%' : '0%';
      track.appendChild(fill);
      const value = document.createElement('span');
      value.className = 'usage-bar-value';
      value.textContent = formatUsageCompact(item.ms);
      const label = document.createElement('span');
      label.className = 'usage-bar-label';
      const date = usageDateObject(item.key);
      label.textContent = item.key === todayKey ? '今天' : (date ? WEEKDAYS[date.getUTCDay()].replace('星期', '周') : '');
      button.append(track, value, label);
      els.usageBars.appendChild(button);
    }

    /* 全部历史日期（有记录的天 + 今天），点任意一行回看。 */
    els.usageList.replaceChildren();
    for (const key of historyKeys) {
      const ms = key === todayKey ? liveToday : usageDayMs(key);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'usage-row';
      row.dataset.date = key;
      if (key === usage.selectedKey) row.classList.add('is-selected');
      const dateWrap = document.createElement('span');
      dateWrap.className = 'usage-row-date';
      const strong = document.createElement('strong');
      strong.textContent = key === todayKey ? '今天' : usageDateLabel(key, false);
      const small = document.createElement('small');
      const date = usageDateObject(key);
      small.textContent = (date ? WEEKDAYS[date.getUTCDay()] : '') + ' · 0.00–24.00';
      dateWrap.append(strong, small);
      const total = document.createElement('span');
      total.className = 'usage-row-total';
      total.textContent = formatUsageDuration(ms);
      row.append(dateWrap, total);
      els.usageList.appendChild(row);
    }
  }

  function renderUsage() {
    if (!els.usageChip || !els.usageDialog) return;
    const now = Date.now();
    const todayKey = beijingDayKey(now);
    if (!usage.selectedKey || usage.selectedKey > todayKey) usage.selectedKey = todayKey;
    renderUsageConnection(now);

    const todayMs = usageLiveTodayMs(now);
    const percent = Math.max(0, Math.min(100, todayMs / USAGE_DAY_MS * 100));
    els.usageTodayLabel.textContent = '今日 · ' + usageDateLabel(todayKey, false);
    els.usageTodayTotal.textContent = formatUsageDuration(todayMs);
    els.usageDayFill.style.width = percent.toFixed(3) + '%';
    els.usageTodaySub.textContent = '0.00–24.00 自然日 · 占全天 ' + percent.toFixed(2) + '%';

    const selected = usage.selectedKey;
    const selectedMs = selected === todayKey ? todayMs : usageDayMs(selected);
    els.usageDetailTitle.textContent = (selected === todayKey ? '今日 · ' : '') + usageDateLabel(selected, true);
    els.usageDetailTotal.textContent = formatUsageDuration(selectedMs);
    els.usageDetailSub.textContent = (selected === todayKey
      ? (usage.connected && usage.isOpen ? '计时中' : '今日累计')
      : '当日累计') + ' · 0.00–24.00';
    els.usagePrev.disabled = false;
    els.usageNext.disabled = selected >= todayKey;
    els.usageDateInput.max = todayKey;
    if (els.usageDateInput.value !== selected) els.usageDateInput.value = selected;

    renderUsageHistory(now, todayKey);
    const todayRow = els.usageList.querySelector('[data-date="' + todayKey + '"] .usage-row-total');
    if (todayRow) todayRow.textContent = formatUsageDuration(todayMs);
    const todayBar = els.usageBars.querySelector('[data-date="' + todayKey + '"] .usage-bar-value');
    if (todayBar) todayBar.textContent = formatUsageCompact(todayMs);
  }

  function usageSelectDate(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(key || ''))) return;
    if (!usageDateObject(key)) return;
    const todayKey = beijingDayKey(Date.now());
    usage.selectedKey = key > todayKey ? todayKey : key;
    usage.historySignature = '';
    renderUsage();
  }

  function stepUsageDate(delta) {
    const todayKey = beijingDayKey(Date.now());
    const base = usage.selectedKey || todayKey;
    let next = usageShiftDay(base, delta);
    if (next > todayKey) next = todayKey;
    usageSelectDate(next);
  }

  function usageOffline(message) {
    usage.ready = false;
    usage.connected = false;
    usage.connecting = false;
    usage.pendingId = 0;
    usage.error = message;
    renderUsage();
  }

  function requestUsageData() {
    if (!usage.ready || usage.pendingId) return;
    usage.seq += 1;
    const id = usage.seq;
    usage.pendingId = id;
    try {
      usage.bridge.contentWindow.postMessage({ type: 'purpose-usage-get', id }, '*');
    } catch (_) {
      usageOffline('无法向计时扩展发出请求');
      return;
    }
    setTimeout(() => {
      if (usage.pendingId === id) usageOffline('计时扩展没有响应');
    }, 4000);
  }

  function onUsageMessage(event) {
    if (!usage.bridge || event.source !== usage.bridge.contentWindow) return;
    const message = event.data;
    if (!message || typeof message !== 'object' || typeof message.type !== 'string') return;
    if (message.type === 'purpose-usage-pong') {
      if (usage.ready) requestUsageData();
      return;
    }
    if (message.type !== 'purpose-usage-response' || message.id !== usage.pendingId) return;
    usage.pendingId = 0;
    clearTimeout(usage.connectTimer);
    if (!message.ok || !message.result || typeof message.result !== 'object') {
      usageOffline('计时扩展返回错误：' + String(message.error || '未知错误'));
      return;
    }
    const result = message.result;
    const now = Date.now();
    const nextDays = {};
    const rawDays = Array.isArray(result.days)
      ? result.days
      : result.days && typeof result.days === 'object'
        ? Object.entries(result.days).map(([date, ms]) => ({ date, ms }))
        : [];
    for (const item of rawDays) {
      if (!item || !/^\d{4}-\d{2}-\d{2}$/.test(String(item.date))) continue;
      const ms = Number(item.ms);
      if (Number.isFinite(ms) && ms > 0) nextDays[item.date] = Math.min(USAGE_DAY_MS, Math.floor(ms));
    }
    const todayKey = /^\d{4}-\d{2}-\d{2}$/.test(String(result.todayKey || ''))
      ? result.todayKey
      : beijingDayKey(now);
    if (Number(result.todayMs) > 0 && !nextDays[todayKey]) {
      nextDays[todayKey] = Math.min(USAGE_DAY_MS, Math.floor(Number(result.todayMs)));
    }
    usage.days = nextDays;
    usage.todayKey = todayKey;
    usage.isOpen = result.isOpen === true;
    usage.connected = true;
    usage.connecting = false;
    usage.ready = true;
    usage.receivedAt = now;
    usage.lastResponseAt = now;
    usage.error = '';
    usage.historySignature = '';
    renderUsage();
  }

  function injectUsageBridge() {
    if (!els.usageDialog) return;
    clearTimeout(usage.connectTimer);
    clearTimeout(usage.retryTimer);
    if (usage.bridge) {
      try { usage.bridge.remove(); } catch (_) { /* ignore */ }
      usage.bridge = null;
    }
    usage.ready = false;
    usage.connected = false;
    usage.connecting = true;
    usage.pendingId = 0;
    usage.error = '';
    renderUsage();
    /* 扩展自己的页面在 chrome-extension:// 源里运行，才拿得到 chrome.runtime；
       所以用隐藏 iframe 承载桥接，不向起始页注入任何远程脚本。 */
    const frame = document.createElement('iframe');
    frame.dataset.purposeBridge = '1';
    frame.title = 'Purpose 使用时间计时桥接';
    frame.setAttribute('aria-hidden', 'true');
    frame.tabIndex = -1;
    frame.style.display = 'none';
    frame.src = 'chrome-extension://' + USAGE_EXTENSION_ID + '/bridge.html?purpose=' + Date.now();
    usage.bridge = frame;
    frame.addEventListener('load', () => {
      if (usage.bridge !== frame) return;
      usage.ready = true;
      usage.lastResponseAt = Date.now();
      try { frame.contentWindow.postMessage({ type: 'purpose-usage-ping' }, '*'); } catch (_) { /* ignore */ }
      usage.retryTimer = setTimeout(() => {
        if (usage.bridge === frame && usage.ready) requestUsageData();
      }, 150);
    });
    frame.addEventListener('error', () => {
      if (usage.bridge !== frame) return;
      frame.remove();
      usage.bridge = null;
      usageOffline('没有找到计时扩展');
    });
    (document.body || document.documentElement).appendChild(frame);
    usage.connectTimer = setTimeout(() => {
      if (usage.connected || usage.bridge !== frame) return;
      usageOffline('未检测到计时扩展');
    }, 5000);
  }

  function openUsageDialog() {
    usage.selectedKey = beijingDayKey(Date.now());
    usage.historySignature = '';
    renderUsage();
    if (!els.usageDialog.open) els.usageDialog.showModal();
    if (usage.connected) requestUsageData();
    /* 已经检测失败时直接显示安装步骤；用户点「重新连接」或重新打开页面时再试。 */
    else if (!usage.connecting && !usage.ready && !usage.error) injectUsageBridge();
  }

  function initUsage() {
    if (!els.usageDialog || !els.usageChip) return;
    const extensionFolder = usageExtensionFolder();
    els.usageExtPath.textContent = extensionFolder;
    els.usageChip.addEventListener('click', openUsageDialog);
    els.usageClose.addEventListener('click', () => els.usageDialog.close('done'));
    els.usageDone.addEventListener('click', () => els.usageDialog.close('done'));
    els.usageReconnect.addEventListener('click', injectUsageBridge);
    els.usageCopyPath.addEventListener('click', () => {
      copyPlainText(extensionFolder).then(() => {
        showToast('扩展文件夹路径已复制', 'success', 2200);
      }).catch(() => {
        showToast('复制失败，请手动选中：' + extensionFolder, 'error', 6500);
      });
    });
    els.usagePrev.addEventListener('click', () => stepUsageDate(-1));
    els.usageNext.addEventListener('click', () => {
      if (!els.usageNext.disabled) stepUsageDate(1);
    });
    els.usageDateInput.addEventListener('change', () => {
      if (els.usageDateInput.value) usageSelectDate(els.usageDateInput.value);
      else renderUsage();
    });
    els.usageBars.addEventListener('click', (event) => {
      const button = event.target.closest('.usage-bar');
      if (button) usageSelectDate(button.dataset.date);
    });
    els.usageList.addEventListener('click', (event) => {
      const row = event.target.closest('.usage-row');
      if (row) usageSelectDate(row.dataset.date);
    });
    window.addEventListener('message', onUsageMessage);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && usage.connected) requestUsageData();
    });
    attachBackdropClose(els.usageDialog);
    usage.tickTimer = setInterval(() => {
      if (usage.connected) renderUsage();
    }, 1000);
    usage.pollTimer = setInterval(() => {
      if (usage.connected && usage.ready) requestUsageData();
      if (usage.connected && Date.now() - usage.lastResponseAt > 5500) usageOffline('计时扩展没有响应');
    }, 1000);
    renderUsage();
    injectUsageBridge();
  }

  /* ============================================================
     事件绑定
     ============================================================ */
  function attachBackdropClose(dialog) {
    let armed = false;
    dialog.addEventListener('pointerdown', (event) => { armed = event.target === dialog; });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog && armed) dialog.close('backdrop');
      armed = false;
    });
  }

  function bindEvents() {
    /* 方格：左键跳转 / 空格编辑；右键任意方格编辑 */
    els.grid.addEventListener('click', (event) => {
      const tile = event.target.closest('.tile');
      if (!tile) return;
      if (Date.now() < suppressTileClickUntil) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const index = Number(tile.dataset.index);
      if (tileState[index] === null) {
        event.preventDefault();
        openEditor(index);
      }
    });
    els.grid.addEventListener('contextmenu', (event) => {
      const tile = event.target.closest('.tile');
      if (!tile) return;
      event.preventDefault();
      if (dragState) return;
      openEditor(Number(tile.dataset.index));
    });
    els.grid.addEventListener('keydown', (event) => {
      const tile = event.target.closest('.tile');
      if (!tile || !tile.classList.contains('is-empty')) return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openEditor(Number(tile.dataset.index));
      }
    });
    els.grid.addEventListener('dragstart', (event) => event.preventDefault());
    els.grid.addEventListener('pointerdown', beginTileDrag);
    window.addEventListener('pointermove', moveTileDrag);
    window.addEventListener('pointerup', (event) => finishTileDrag(event, false));
    window.addEventListener('pointercancel', (event) => finishTileDrag(event, true));
    window.addEventListener('blur', () => { if (dragState) finishTileDrag(null, true); });

    /* 编辑方格对话框 */
    els.editorClose.addEventListener('click', () => els.editorDialog.close('cancel'));
    els.editorCancel.addEventListener('click', () => els.editorDialog.close('cancel'));
    els.editorForm.addEventListener('submit', submitEditor);
    els.clearCellBtn.addEventListener('click', clearEditingCell);
    els.nameInput.addEventListener('input', () => {
      if (draft) draft.name = els.nameInput.value;
      clearEditorError();
    });
    els.urlInput.addEventListener('input', () => {
      if (draft) draft.url = els.urlInput.value;
      clearEditorError();
    });
    els.emojiInput.addEventListener('compositionstart', () => { emojiComposing = true; });
    els.emojiInput.addEventListener('compositionend', () => {
      emojiComposing = false;
      processEmojiInput();
    });
    els.emojiInput.addEventListener('input', () => {
      if (!emojiComposing) processEmojiInput();
    });
    els.uploadIconBtn.addEventListener('click', () => {
      if (iconBusy) return;
      els.iconFileInput.value = '';
      els.iconFileInput.click();
    });
    els.iconFileInput.addEventListener('change', () => {
      const file = els.iconFileInput.files && els.iconFileInput.files[0];
      if (file) handleIconFile(file);
      else els.iconFileInput.value = '';
    });
    els.editorDialog.addEventListener('close', () => {
      editorSession += 1;
      editingIndex = null;
      draft = null;
      iconBusy = false;
      emojiComposing = false;
      els.uploadIconBtn.disabled = false;
      editorSubmitBtn.disabled = false;
      els.iconFileInput.value = '';
    });
    attachBackdropClose(els.editorDialog);

    /* 设置：背景图片 / 视频 */
    els.settingsBtn.addEventListener('click', openSettings);
    els.openLayoutBtn.addEventListener('click', () => {
      if (els.settingsDialog.open) els.settingsDialog.close('layout');
      openLayoutManager();
    });
    els.settingsClose.addEventListener('click', () => els.settingsDialog.close('cancel'));
    els.settingsDoneBtn.addEventListener('click', () => els.settingsDialog.close('done'));
    els.pickImageBtn.addEventListener('click', () => chooseBackground('image'));
    els.pickVideoBtn.addEventListener('click', () => chooseBackground('video'));
    els.resetBgBtn.addEventListener('click', resetBackground);
    els.bgFileInput.addEventListener('change', () => {
      const file = els.bgFileInput.files && els.bgFileInput.files[0];
      const kind = els.bgFileInput.dataset.kind === 'video' ? 'video' : 'image';
      if (file) handleBackgroundFile(file, kind);
      else els.bgFileInput.value = '';
    });
    els.settingsDialog.addEventListener('close', () => { els.bgFileInput.value = ''; });
    attachBackdropClose(els.settingsDialog);

    /* 视频背景播放失败：退回默认背景，避免留下黑屏 */
    els.bgVideo.addEventListener('error', () => {
      if (background.type !== 'video') return;
      background = makeEmptyBackground();
      clearBgMeta();
      applyBackground(makeEmptyBackground());
      idbDeleteBackground().catch(() => {});
      showToast('视频背景播放失败，已恢复默认背景。', 'error', 5200);
      if (els.settingsDialog.open && !settingsBusy) {
        setSettingsStatus('视频背景播放失败，已恢复默认背景。', 'error');
      }
    });

    /* 离开页面时暂停视频，回来继续播放 */
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        els.bgVideo.pause();
      } else {
        tickClock();
        if (background.type === 'video' && background.url) {
          const p = els.bgVideo.play();
          if (p && p.catch) p.catch(() => { armVideoPlayRetry(); });
        }
      }
    });

    /* 左键、触摸或按键会收起首次提示；右键要留给沉浸模式，不能把提示提前关掉 */
    document.addEventListener('pointerdown', (event) => {
      if (event.button === 2) return;
      hideHint();
    }, true);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && document.body.classList.contains('is-immersed')) {
        exitImmersion();
        return;
      }
      hideHint();
    }, true);

    /* 右键方格由上方 grid 监听器处理；右键空白背景才是沉浸模式开关 */
    document.addEventListener('contextmenu', (event) => {
      if (event.target.closest('dialog')) return;
      if (document.body.classList.contains('is-immersed')) {
        event.preventDefault();
        exitImmersion();
        return;
      }
      if (els.editorDialog.open || els.settingsDialog.open) return;
      const interactive = event.target.closest('.tile, button, a, input, select, textarea, label, [role="button"], [contenteditable="true"]');
      if (interactive) return;
      event.preventDefault();
      enterImmersion();
    });
  }

  /* ============================================================
     启动
     ============================================================ */
  function init() {
    /* 时间：固定按北京时间显示，不受系统时区设置影响 */
    tickClock();
    buildBrandLetters();

    /* 方格 */
    setBoardState(loadBoard());
    buildIconPalette();
    buildGrid();

    /* 主题与背景 */
    setTheme('ocean');
    const meta = readBgMeta();
    if (meta) {
      restorePending = true;
      document.body.dataset.bg = 'custom';
      els.defaultBg.hidden = true;
      setTheme(meta.theme || 'ocean');
      renderCurrentBg();
      setSettingsBusy(true);
      setSettingsStatus('正在载入上次的背景…');
      restoreBackground(meta);
    } else {
      restorePending = false;
      document.body.dataset.bg = 'default';
      setTheme('ocean');
      background = makeEmptyBackground();
      renderCurrentBg();
      /* 清理可能遗留的旧媒体缓存（例如上次清理 meta 后留下的记录） */
      idbDeleteBackground().catch(() => {});
    }

    bindEvents();
    initLayoutUI();
    initUsage();

    if (storageBroken) showHint('浏览器限制了本地存储，修改可能无法长期保留', 9000);
    else showHint('右键方格编辑 · 右键背景沉浸看时间', 6500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
