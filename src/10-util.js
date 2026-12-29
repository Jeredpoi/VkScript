// ───── мелочи ─────
const W = window, D = document;
const SVGNS = 'http://www.w3.org/2000/svg';
// Разметка только через узлы: innerHTML у ВК может быть запрещён политикой страницы
function h(tag, props, ...kids) {
  const el = D.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'css') { for (const p in v) p.startsWith('--') ? el.style.setProperty(p, v[p]) : (el.style[p] = v[p]); }
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v);
  }
  add(el, kids);
  return el;
}
function add(el, kids) {
  for (const k of kids.flat(9)) if (k != null && k !== false) el.append(k.nodeType ? k : String(k));
}
const ICONS = {
  trash: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13M10 11v5.5M14 11v5.5',
  pen: 'M4 20l1-4.5L16.5 4 20 7.5 8.5 19 4 20zM14 6.5l3.5 3.5',
  x: 'M6 6l12 12M18 6L6 18',
  go: 'M9 6l6 6-6 6',
  tag: 'M4 4.5h7.5L20 13l-7 7-8.5-8.5zM8 8.5v.01',
  eye: 'M4 4l16 16M10 5.5c6-1 9.500 4 11 6.500-.6 1.100-1.600 2.500-3 3.800M6.500 7.500C4.500 9 3.500 10.800 3 12c1.500 3 5 7.500 11.500 5.800',
  nopen: 'M4 4l16 16M13.500 7L16.500 4 20 7.500l-3 3M10.500 10L5 15.500 4 20l4.500-1L14 13.500',
  user: 'M12 12.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM5.500 19c1-3 3.500-4 6.500-4s5.500 1 6.500 4',
  card: 'M4 4.500h16v15H4zM12 12a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600zM8 16.500c.7-1.600 2.200-2.200 4-2.200s3.300.6 4 2.200',
  up: 'M5 4.500h14M12 20V9M7.500 13L12 8.500l4.500 4.500',
  tpl: 'M5 5h14v11h-7l-4 3.500V16H5zM8.500 9h7M8.500 12h4.500',
  kind: 'M4 6h16M7 12h10M10 18h4',
  check: 'M4 6.500l1.500 1.500L8.500 5M4 15.500l1.500 1.500 3-3M12 7h8M12 16h8',
  lift: 'M6 14.500l6-6 6 6',
  read: 'M3 12.500l4 4L15.500 8M11 15.500l1 1L20.500 8',
  sort: 'M8 5v14M4.5 15.5L8 19l3.5-3.5M16 19V5M12.5 8.5L16 5l3.5 3.5',
};
function icon(name, size = 18) {
  const s = D.createElementNS(SVGNS, 'svg'), p = D.createElementNS(SVGNS, 'path');
  const set = (el, o) => { for (const k in o) el.setAttribute(k, o[k]); };
  set(s, { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  set(p, { d: ICONS[name] });
  s.append(p);
  return s;
}
function sheet(root, css) {
  const s = new CSSStyleSheet();
  s.replaceSync(css || '');
  root.adoptedStyleSheets = [...root.adoptedStyleSheets, s];
  return s;
}
const still = W.matchMedia('(prefers-reduced-motion: reduce)');
const move = (el, frames, ms = 180) => (el && el.animate && !still.matches ? el.animate(frames, { duration: ms, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.catch(() => {}) : Promise.resolve());
const two = n => String(n).padStart(2, '0');
const hm = t => { const d = new Date(t); return `${two(d.getHours())}:${two(d.getMinutes())}`; };
const dm = t => { const d = new Date(t); return `${two(d.getDate())}.${two(d.getMonth() + 1)}`; };
const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
const when = t => (sameDay(t, Date.now()) ? '' : dm(t) + ' ') + hm(t);
function dayName(t) {
  if (sameDay(t, Date.now())) return 'Сегодня';
  if (sameDay(t, Date.now() - 864e5)) return 'Вчера';
  return new Date(t).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
}
function plural(n, a, b, c) {
  const m = n % 100, k = n % 10;
  return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c;
}
const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
function safeUrl(u) { return typeof u === 'string' && /^https?:\/\//i.test(u) ? u : ''; }
// Лонгполл отдаёт текст экранированным
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", '#33': '!', '#36': '$', '#092': '\\', '#124': '|' };
function unesc(s) {
  return String(s || '').replace(/<br\s*\/?>/gi, '\n')
    .replace(/&(amp|lt|gt|quot|#39|#33|#36|#092|#124);/g, (_, k) => ENT[k]);
}
const norm = s => String(s || '').replace(/\r/g, '').replace(/[ \t\u00a0]+/g, ' ').trim();
// [id1|Имя] → Имя
const plain = s => String(s || '').replace(/\[(?:id|club|public|event)\d+(?::[^|\]]*)?\|([^\]]+)\]/g, '$1');
// Пословная разница «было → стало»
function diff(a, b) {
  const A = a.match(/\s+|[^\s]+/g) || [], B = b.match(/\s+|[^\s]+/g) || [];
  if (A.length * B.length > 250000) return [[-1, a], [1, b]];
  const n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [], push = (k, t) => { const l = out[out.length - 1]; l && l[0] === k ? (l[1] += t) : out.push([k, t]); };
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { push(0, A[i]); i++; j++; }
    else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) push(-1, A[i++]);
    else push(1, B[j++]);
  }
  return out;
}

// ───── настройки ─────
const Cfg = {
  def: {
    theme: '', accent: '', bg: { k: '' }, chatBg: {}, bgWhere: 'page', dim: 35, blur: 0, solid: 82, speed: 25,
    font: '', size: 0, radius: -1, bubIn: '', bubOut: '', ava: '', width: 0, wide: true, garland: true, css: '',
    del: true, mine: false, edits: 'chip', keep: 30, noRead: false, noType: false, readOf: {}, typeOf: {}, fast: true, tags: {}, tagOf: {}, sort: '',
    tpl: [], tplOn: true, askCall: true, noPlayed: false, noStat: true, adm: true, snow: '', wid: [], wFold: [], wTodo: [], wEnd: 0, wNote: '', wName: '', wDate: '', clear: true, rest: true, foot: false, fc: true, veil: false, stk: 100,
    vName: true, vAva: true, vText: false, vList: false, vAtt: false, vPow: 6, vHover: true, vKey: '',
  },
  v: null, subs: [],
  load() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('vks.cfg') || '{}') || {}; } catch {}
    const v = this.v = { ...structuredClone(this.def), ...s };
    // мусор в хранилище: вместо объекта — пустой объект, иначе скрипт падает при загрузке
    const obj = x => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
    for (const k of ['readOf', 'typeOf', 'tags', 'tagOf', 'chatBg']) v[k] = obj(v[k]);
    v.bg = obj(v.bg);
    if (typeof v.snow !== 'string') v.snow = v.snow ? 'front' : '';
    v.wid = Array.isArray(v.wid) ? [...new Set(v.wid)].filter(k => ['clock', 'cal', 'ny', 'wait', 'last', 'todo', 'timer', 'day', 'note'].includes(k)) : [];
    v.wFold = Array.isArray(v.wFold) ? v.wFold : [];
    v.wTodo = Array.isArray(v.wTodo) ? v.wTodo.filter(x => x && typeof x.t === 'string' && x.t) : [];
    v.wEnd = num(v.wEnd);
    for (const k of ['wNote', 'wName', 'wDate']) if (typeof v[k] !== 'string') v[k] = '';
    v.tpl = Array.isArray(v.tpl) ? v.tpl.filter(x => typeof x === 'string' && x) : [];
    // 0.1: рисованные фоны и часть тем убраны — ставим близкие
    const was = { aurora: 4038, sunset: 4119, deep: 1965, lava: 27753, forest: 4037, berry: 4331, fog: 50956, gold: 27753, snow: 14468, stars: 1610 };
    const fix = b => (b.k === 'set' ? { k: 'wall', id: was[b.id] || 4038 } : b);
    if (v.bg.k === 'set' && v.solid === 72) v.solid = 82;
    if (v.motion === false && s.speed == null) v.speed = 0;
    delete v.motion;
    v.bg = fix(v.bg);
    for (const p in v.chatBg) v.chatBg[p] = fix(obj(v.chatBg[p]));
    if (v.theme === 'sakura') v.theme = 'plum';
  },
  set(patch) {
    Object.assign(this.v, patch);
    try { localStorage.setItem('vks.cfg', JSON.stringify(this.v)); } catch {}
    this.fire();
  },
  fire() { for (const f of this.subs) f(); },
};
Cfg.load();
W.addEventListener('storage', e => { if (e.key === 'vks.cfg') { Cfg.load(); Cfg.fire(); } });

// Общий такт для фона и снега: не чаще 30 раз в секунду, всё за один кадр страницы. Нечего рисовать — такта нет
const Beat = {
  fs: new Set(), on: false, last: 0,
  add(f) { this.fs.add(f); this.go(); },
  drop(f) { this.fs.delete(f); },
  go() { if (!this.on && this.fs.size && !Rest.on) { this.on = true; requestAnimationFrame(t => this.step(t)); } },
  step(t) {
    this.on = false;
    this.go();
    // на экране в 60 Гц это каждый второй кадр, в 144 — каждый пятый
    if (t - this.last < 30) return;
    const d = Math.min(.1, (t - this.last) / 1000); this.last = t;
    for (const f of this.fs) f(t, d);
  },
};
// Пауза: окно ВК не активно (игра, другая программа) или три минуты никто не трогал мышь и клавиши
const Rest = {
  on: false, at: 0, subs: [],
  start() {
    const wake = () => { this.at = Date.now(); if (this.on) this.look(); };
    for (const e of ['focus', 'pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(e, wake, { passive: true, capture: true });
    this.at = Date.now();
    setInterval(() => { if (!D.hidden) this.look(); }, 1000);
    Cfg.subs.push(() => this.look());
  },
  // мышь над окном без фокуса тоже будит, на десять секунд
  look() {
    const idle = Date.now() - this.at, on = !!Cfg.v.rest && idle > (D.hasFocus() ? 180000 : 10000);
    if (on === this.on) return;
    this.on = on;
    Beat.go(); for (const f of this.subs) f();
  },
};
