// ==UserScript==
// @name         VERDICT ВК
// @namespace    verdict.vk
// @version      0.9.14
// @description  Удалённые и изменённые сообщения, фоны и оформление мессенджера ВКонтакте
// @match        https://vk.com/*
// @match        https://vk.ru/*
// @match        https://web.vk.me/*
// @updateURL    https://raw.githubusercontent.com/Jeredpoi/VkScript/HEAD/dist/verdict-vk.meta.js
// @downloadURL  https://raw.githubusercontent.com/Jeredpoi/VkScript/HEAD/dist/verdict-vk.user.js
// @grant        none
// @inject-into  page
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
'use strict';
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

// ───── отчёт о сбоях ─────
// Последние события ВК в этой вкладке: названия запросов, время, ошибки, состояние списка чатов.
// Без текстов, имён, номеров чатов и ключей. Никуда не отправляется, файл отдаёт команда vksReport() в консоли
const Log = {
  a: [], t: 0,
  start() {
    try { this.a = JSON.parse(sessionStorage.getItem('vks-log') || '[]'); } catch {}
    if (!Array.isArray(this.a)) this.a = [];
    const n = performance.getEntriesByType('navigation')[0];
    this.add('страница', n && n.type, /^\/im\b/.test(location.pathname) || location.host === 'web.vk.me' ? 'мессенджер' : 'другая');
    addEventListener('pagehide', () => { this.add('уход со страницы'); this.save(); });
    addEventListener('error', e => this.add('ошибка', this.clean(e.message)));
    addEventListener('unhandledrejection', e => this.add('ошибка', this.clean(e.reason && e.reason.message || e.reason)));
    W.vksReport = () => this.report();
  },
  // номер ошибки React оставляем: без него не понять, что сломалось
  clean(s) { const n = /React error #\d+/.exec(s); return (n ? n[0] + '; ' : '') + String(s).replace(/https?:\S+/g, 'адрес').replace(/["'«`][^"'»`]*["'»`]/g, '«…»').replace(/\d+/g, '#').slice(0, 160); },
  add(...x) {
    this.a.push([Date.now(), ...x]);
    if (this.a.length > 900) this.a.splice(0, 200);
    if (!this.t) this.t = setTimeout(() => { this.t = 0; this.save(); }, 500);
  },
  save() { try { sessionStorage.setItem('vks-log', JSON.stringify(this.a)); } catch {} },
  net(url, body, j, ms) {
    const m = /\/method\/([\w.]+)/.exec(url);
    if (!m) {
      const c = {}; for (const u of Array.isArray(j.updates) ? j.updates : []) c[u[0]] = (c[u[0]] || 0) + 1;
      if (j.failed || Object.keys(c).length) this.add('события', j.failed ? { failed: j.failed } : c);
      return;
    }
    let name = m[1];
    if (name === 'execute') { const code = String(body instanceof FormData || body instanceof URLSearchParams ? body.get('code') : typeof body === 'string' ? new URLSearchParams(body).get('code') : ''); name += ': ' + [...new Set(code.match(/API\.\w+\.\w+/g) || [])].join(' ').replace(/API\./g, ''); }
    const x = {}, r = j.responses || j.response;
    if (Array.isArray(j.responses)) { const ps = Net.parts(url, j, body), e = ps.filter(p => p.err).map(p => p.err + ' ' + p.m); name += ': ' + [...new Set(ps.map(p => p.m))].join(' '); if (e.length) x.коды = e; }
    if (name === 'messages.markAsRead') x.нечиталка = Cfg.v.noRead ? 'общая' : Object.values(Cfg.v.readOf).filter(Boolean).length;
    if (j.error) x.код = j.error.error_code;
    if (j.execute_errors) x.коды = j.execute_errors.map(e => e.error_code + ' ' + e.method);
    if (/getDiff\b/.test(name) && JSON.stringify(r || '').includes('"invalidate_all":true')) x.сброс = true;
    if (r && Array.isArray(r.items)) x.штук = r.items.length;
    this.add(name, Math.round(ms), x);
  },
  // вид данных: только названия полей
  shape(o, d = 0) { return o === null || typeof o !== 'object' ? typeof o : o instanceof Map || o instanceof Set ? `${o.constructor.name}(${o.size})` : Array.isArray(o) ? [o.length, o.length && d < 3 ? this.shape(o[0], d + 1) : ''] : d > 2 ? 'object' : Object.fromEntries(Object.entries(o).slice(0, 60).map(([k, v]) => [k.replace(/\d+/g, '#'), this.shape(v, d + 1)])); },
  report() {
    const s = List.state(), a = s && List.all(), fl = List.st && List.st.featureFlags, c = s && [...s.convos.values()].find(c => List.last(c)), it = c && List.last(c);
    const out = {
      версия: '0.9.14', браузер: navigator.userAgent, окно: [innerWidth, innerHeight, devicePixelRatio], ядер: navigator.hardwareConcurrency,
      чатов: s && s.convos.size, людей: s && s.peers && s.peers.size, ещё: a && a.hasMore, сбросов: s && s.meta && s.meta.resyncCount,
      выбрано: List.sel && List.sel.size, удаляется: List.run && { i: List.run.i, n: List.run.n }, загрузка: !!List.loading,
      колонка: ['#layout_sidebar', '.side_bar', '.vks-wid', '#page_body'].map(s => { const e = D.querySelector(s), r = e && e.getBoundingClientRect(); return [s, r ? [r.left, r.top, r.width, r.height].map(Math.round).join(' ') : 'нет']; }), виджеты: Cfg.v.wid,
      // только переключатели, числа и вид фона: без адресов, текстов и чатов
      настройки: { ...Object.fromEntries(Object.entries(Cfg.v).filter(([, v]) => typeof v === 'boolean' || typeof v === 'number')), фон: Look.bg().k || 'нет', где: Look.where(), снег: Cfg.v.snow, аватарки: Cfg.v.ava },
      роутер: !!List.router(), вёрстка: [...new Set([...D.querySelectorAll('.ConvoList, .ConvoList > *, .ConvoList__items > *')].map(e => String(e.className)))].slice(0, 30),
      флаги: fl && Object.fromEntries(Object.entries(fl).filter(([, v]) => typeof v !== 'object')), замок: s && s.locks && this.shape(s.locks),
      чат: c && this.shape(c), сообщение: it && this.shape(it), порядок: a && this.shape(a), события: this.a.map(([t, ...x]) => [new Date(t).toISOString().slice(11, 23), ...x]),
    };
    const u = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })), l = h('a', { href: u, download: 'verdict-report.json' });
    D.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
    return 'Файл verdict-report.json сохранён';
  },
};

// ───── хранилище ─────
// Запись: p беседа, c номер в беседе, a автор, t время, x текст, at вложения, q вложения подробные, r ответ на, fw пересланные,
// o моё, h снято с экрана, rc номер сообщения, на которое ответ, u правка у ВК, d удалено, dw как удалено (away — пока вкладка была закрыта, self — скрыл сам), v прошлые версии, e последняя правка
function openDb(name, up) {
  return new Promise((ok, no) => {
    const r = indexedDB.open(name, 1);
    r.onupgradeneeded = () => up(r.result);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}
const rq = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = tx => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => no(tx.error); });

const Files = {
  db: null,
  open() { return this.db || (this.db = openDb('vks-files', d => d.createObjectStore('f'))); },
  async get(k) { return rq((await this.open()).transaction('f').objectStore('f').get(k)); },
  async put(k, v) { const tx = (await this.open()).transaction('f', 'readwrite'); tx.objectStore('f').put(v, k); return done(tx); },
  async del(k) { const tx = (await this.open()).transaction('f', 'readwrite'); tx.objectStore('f').delete(k); return done(tx); },
};

const sigAt = at => (at || []).map(a => a.k).filter(k => k !== 'link').sort().join();

const Store = {
  uid: 0, db: null, wait: [], chain: Promise.resolve(), names: new Map(), peers: new Map(), subs: [], bc: null,
  // У каждого аккаунта своя база. Пока неизвестно, чей это ВК, записи ждут
  async start(uid) {
    if (this.uid || !uid) return;
    this.uid = uid;
    try {
      this.db = await openDb('vks-' + uid, d => {
        const m = d.createObjectStore('msgs', { keyPath: ['p', 'c'] });
        m.createIndex('d', 'd'); m.createIndex('e', 'e'); m.createIndex('t', 't');
        d.createObjectStore('names', { keyPath: 'id' });
      });
      for (const n of await rq(this.db.transaction('names').objectStore('names').getAll())) if (!this.names.has(n.id)) this.names.set(n.id, n);
    } catch (e) { console.warn('[VERDICT ВК] база не открылась', e); this.db = null; return; }
    if (W.BroadcastChannel) {
      this.bc = new BroadcastChannel('vks-' + uid);
      this.bc.onmessage = async e => {
        if (!e.data) return;
        for (const n of e.data.n || []) this.names.set(n.id, n);
        for (const p of e.data.p || []) if (this.peers.has(p)) await this.read(p);
        if (e.data.wipe) this.me = null;
        if (this.me) for (const k of e.data.k || []) { const m = await rq(this.db.transaction('msgs').objectStore('msgs').get(k)); if (m) await this.meAdd([m]); }
        this.fire(e.data.p || [], e.data.del || 0);
      };
    }
    const w = this.wait; this.wait = [];
    for (const f of w) this.queue(f);
    setTimeout(() => this.queue(() => this.prune()), 8000);
  },
  queue(f) {
    if (!this.db) { if (this.wait.length < 3000) this.wait.push(f); return; }
    this.chain = this.chain.then(f).catch(e => console.warn('[VERDICT ВК]', e));
    return this.chain;
  },
  fire(peers, del) { for (const f of this.subs) f(peers, del); },

  name(id) { const n = this.names.get(id); return n && n.n ? n.n : id > 2e9 ? 'Беседа ' + (id - 2e9) : id < 0 ? 'Сообщество ' + -id : 'id' + id; },
  photo(id) { const n = this.names.get(id); return n && n.ph || ''; },
  addNames(list) {
    const fresh = list.filter(n => { const o = this.names.get(n.id); return n.n && (!o || o.n !== n.n || (n.ph && o.ph !== n.ph)); });
    if (!fresh.length) return;
    for (const n of fresh) this.names.set(n.id, n);
    this.queue(async () => {
      const tx = this.db.transaction('names', 'readwrite');
      for (const n of fresh) tx.objectStore('names').put(n);
      await done(tx);
      this.bc && this.bc.postMessage({ n: fresh });
    });
  },

  // ops: {k:'put', m} | {k:'del', p, c, self, away, t} | {k:'back', p, c}
  apply(ops) {
    if (!ops.length) return;
    // удаление отмечаем в памяти сразу, не дожидаясь базы: ВК вот-вот уберёт сообщение, и вставка должна встать на его место без рывка
    for (const o of ops) if (o.k === 'del') {
      o.t = o.t || Date.now();
      const pc = this.peers.get(o.p), m = pc && pc.map && pc.map.get(o.c);
      if (m && !m.d) { pc.map.set(o.c, { ...m, d: o.t, dw: o.self ? 'self' : o.away ? 'away' : '' }); pc.sorted = null; }
    }
    this.queue(async () => {
      const tx = this.db.transaction('msgs', 'readwrite'), st = tx.objectStore('msgs'), fin = done(tx);
      const got = new Map(), touched = new Map();
      let del = 0;
      // читаем всё одной пачкой: по одному ждать каждый ответ базы дольше
      const keys = new Map(ops.map(o => { const p = o.m ? o.m.p : o.p, c = o.m ? o.m.c : o.c; return [p + '_' + c, [p, c]]; }));
      await Promise.all([...keys].map(async ([k, v]) => got.set(k, await rq(st.get(v)))));
      for (const o of ops) {
        const p = o.m ? o.m.p : o.p, c = o.m ? o.m.c : o.c, key = p + '_' + c;
        const old = got.get(key);
        let now = null;
        if (o.k === 'put') now = this.merge(old, o.m);
        else if (o.k === 'del' && old && !old.d) { now = { ...old, d: o.t || Date.now(), dw: o.self ? 'self' : o.away ? 'away' : '' }; if (!o.self && !old.o) del++; }
        else if (o.k === 'back' && old && old.d) { now = { ...old }; delete now.d; delete now.dw; }
        got.set(key, now || old);
        if (now) { st.put(now); touched.set(key, now); }
      }
      await fin;
      const ps = new Set();
      for (const m of touched.values()) {
        ps.add(m.p);
        const pc = this.peers.get(m.p);
        if (pc && pc.map) pc.map.set(m.c, m), pc.sorted = null;
      }
      if (!ps.size) return;
      const list = [...ps];
      if (this.me) await this.meAdd(touched.values());
      this.bc && this.bc.postMessage({ p: list, del, k: [...touched.values()].map(m => [m.p, m.c]) });
      this.fire(list, del);
    });
  },
  // null — менять нечего
  merge(old, m) {
    if (!old) { const n = { ...m }; delete n.ev; delete n.crop; return n; }
    const n = { ...old };
    let ch = false;
    if (old.d && old.dw === 'away' && m.ev === 'api') { delete n.d; delete n.dw; ch = true; }
    if (m.crop) return ch ? n : null;
    // снято с экрана — просто заменяем на полную запись
    if (old.h && m.ev === 'api') { const f = { ...n, ...m }; delete f.ev; delete f.h; return f; }
    if (m.h) return ch ? n : null;
    const textNew = norm(plain(m.x)) !== norm(plain(old.x));
    const atNew = m.at && old.at && sigAt(m.at) !== sigAt(old.at);
    // правка — событие правки или свежая отметка времени; прочие расхождения (перевод, сниппет) — не правка
    const isEdit = (textNew || atNew) && (m.ev === 'edit' || (m.ev === 'api' && m.u && m.u > (old.u || 0)));
    if (isEdit) {
      const t = m.u ? m.u * 1000 : Date.now();
      n.v = [...(old.v || []), { x: old.x, at: old.at, t }].slice(-30);
      n.e = t; n.x = m.x; n.at = m.at; n.q = m.q; ch = true;
    } else if (m.q && (!old.q || (m.ev === 'api' && sigAt(m.at) === sigAt(old.at) && JSON.stringify(m.at) !== JSON.stringify(old.at)))) { n.at = m.at; n.q = 1; ch = true; }
    if (m.u && m.u > (old.u || 0)) { n.u = m.u; ch = true; }
    if (!old.r && m.r) { n.r = m.r; ch = true; }
    if (!old.fw && m.fw) { n.fw = m.fw; ch = true; }
    if (!old.a && m.a) { n.a = m.a; ch = true; }
    return ch ? n : null;
  },

  // Открытые беседы держим в памяти
  peer(p) {
    let pc = this.peers.get(p);
    if (pc) { this.peers.delete(p); this.peers.set(p, pc); }
    else {
      this.peers.set(p, pc = { map: null, sorted: null });
      if (this.peers.size > 6) this.peers.delete(this.peers.keys().next().value);
      this.queue(async () => { await this.read(p); this.fire([p], 0); });
    }
    return pc.map ? pc : null;
  },
  async read(p) {
    const all = await rq(this.db.transaction('msgs').objectStore('msgs').getAll(IDBKeyRange.bound([p, 0], [p, Infinity])));
    const pc = this.peers.get(p);
    if (pc) { pc.map = new Map(all.map(m => [m.c, m])); pc.sorted = null; }
  },
  sorted(pc) {
    if (!pc.sorted) {
      const a = [...pc.map.values()].sort((x, y) => x.c - y.c);
      pc.sorted = { live: a.filter(m => !m.d).map(m => m.c), dead: a.filter(m => Store.shown(m)), ed: a.some(m => m.v) };
    }
    return pc.sorted;
  },
  shown: m => !!m.d && m.dw !== 'self' && (Cfg.v.mine || !m.o),

  // Журнал: idx 'd' — удалённые, 'e' — изменённые; новые сверху
  async list(idx, { peer, q, before, type, limit = 60 }) {
    if (!this.db) return [];
    const out = [], need = norm(q).toLowerCase();
    const has = m => !type || (m.at || []).some(a => a.k === type) || (type === 'link' && /https?:\/\//.test(m.x));
    const fit = m => (idx === 'd' ? this.shown(m) : true) && has(m) && (!peer || m.p === peer) && (!need ||
      [m.x, ...(m.v || []).map(v => v.x), this.name(m.a), this.name(m.p)].some(s => plain(s).toLowerCase().includes(need)));
    if (idx === 'm') return this.toMe(m => fit(m), peer, limit);
    await new Promise((ok, no) => {
      const r = this.db.transaction('msgs').objectStore('msgs').index(idx).openCursor(before ? IDBKeyRange.upperBound(before, true) : null, 'prev');
      r.onerror = () => no(r.error);
      r.onsuccess = () => {
        const cur = r.result;
        // одинаковое время в конце страницы дочитываем, иначе «Показать ещё» их пропустит
        if (!cur || (out.length >= limit && cur.key !== out[out.length - 1][idx])) return ok();
        if (fit(cur.value)) out.push(cur.value);
        cur.continue();
      };
    });
    return out;
  },
  // Кто обратился ко мне: упоминание где угодно или ответ на моё в беседе (в личке отвечают всегда мне).
  // Базу проходим один раз, дальше список пополняют новые сообщения
  me: null, meRun: null,
  async isMe(m) {
    if (m.o || m.a === this.uid) return 0;
    if (new RegExp(`\\[id${this.uid}[|:]`).test(m.x)) return 1;
    if (m.r) return m.r.a === this.uid ? 2 : 0;
    if (!m.rc) return 0;
    const x = await rq(this.db.transaction('msgs').objectStore('msgs').get([m.p, m.rc]));
    return x && (x.o || x.a === this.uid) ? 2 : 0;
  },
  async meAdd(list) { for (const m of list) { const k = m.p + '_' + m.c, w = await this.isMe(m); if (!this.me) return; w ? this.me.set(k, { m, w }) : this.me.delete(k); } },
  async toMe(fit, peer, limit) {
    if (!this.me) await (this.meRun = this.meRun || (async () => {
      this.me = new Map();
      const st = () => this.db.transaction('msgs').objectStore('msgs'), first = await rq(st().index('t').openKeyCursor(IDBKeyRange.lowerBound(1)));
      if (first) for (let to = Date.now() + 864e5, step = 864e5; to >= first.key; to -= step, step *= 1.5) await this.meAdd(await rq(st().index('t').getAll(IDBKeyRange.bound(Math.max(0, to - step), to, true))));
    })().finally(() => { this.meRun = null; }));
    return [...(this.me || new Map()).values()].filter(({ m, w }) => (w === 1 || peer || m.p > 2e9) && fit(m)).map(x => x.m).sort((x, y) => y.t - x.t || y.c - x.c).slice(0, limit);
  },
  // Обычные сообщения чистим по сроку; удалённые и изменённые остаются
  async prune() {
    if (!Cfg.v.keep) return;
    const tx = this.db.transaction('msgs', 'readwrite'), fin = done(tx);
    const r = tx.objectStore('msgs').index('t').openCursor(IDBKeyRange.upperBound(Date.now() - Cfg.v.keep * 864e5));
    r.onsuccess = () => { const c = r.result; if (!c) return; if (c.value.dw === 'self' || !c.value.d && !c.value.e) c.delete(); c.continue(); };
    await fin;
    this.me = null;
  },
  async wipe() {
    await this.queue(async () => {
      const tx = this.db.transaction('msgs', 'readwrite');
      tx.objectStore('msgs').clear();
      await done(tx);
      this.me = null;
      const ps = [...this.peers.keys()];
      for (const p of ps) await this.read(p);
      this.bc && this.bc.postMessage({ p: ps, wipe: 1 });
      this.fire(ps, 0);
    });
  },
};

// ───── что приходит от ВК ─────
// Читаем копии ответов: своих запросов скрипт не шлёт и ответы не меняет. Исключение — нечиталка, неписалка и аналитика (Quiet)
const F_OUT = 2, F_DEL = 128, F_ALL = 131072;

function bestPhoto(sizes, min) {
  const s = (sizes || []).filter(x => safeUrl(x.url || x.src)).sort((a, b) => num(a.width) - num(b.width));
  const hit = min ? s.find(x => num(x.width) >= min) || s[s.length - 1] : s[s.length - 1];
  return hit ? hit.url || hit.src : '';
}
const vkLink = (t, o) => o && o.owner_id && o.id ? `${location.origin}/${t}${o.owner_id}_${o.id}` : '';
const KIND = { ugc_sticker: 'sticker', video_message: 'video', short_video: 'video', clip: 'video', audio_message: 'voice', audiomsg: 'voice' };
function att(a) {
  const k = a && a.type, o = a && a[k] || {};
  switch (k) {
    case 'photo': return { k, s: bestPhoto(o.sizes, 320), u: bestPhoto(o.sizes) || safeUrl(o.orig_photo && o.orig_photo.url) || vkLink('photo', o) };
    case 'sticker': case 'ugc_sticker': return { k: 'sticker', s: bestPhoto(o.images, 128) };
    case 'graffiti': return { k, s: safeUrl(o.url) };
    case 'video': case 'video_message': case 'short_video': return { k: 'video', n: o.title || '', s: bestPhoto(o.image, 320), u: vkLink('video', o), sec: num(o.duration) };
    case 'audio_message': return { k: 'voice', u: safeUrl(o.link_mp3) || safeUrl(o.link_ogg), sec: num(o.duration), n: o.transcript || '' };
    case 'doc': return { k, n: o.title || '', u: safeUrl(o.url) };
    case 'audio': return { k, n: [o.artist, o.title].filter(Boolean).join(' — ') };
    case 'link': return { k, n: o.title || o.url || '', u: safeUrl(o.url) };
    case 'wall': return { k, n: String(o.text || '').slice(0, 120), u: (o.from_id || o.owner_id) && o.id ? `${location.origin}/wall${o.owner_id || o.from_id || o.to_id}_${o.id}` : '' };
    case 'poll': return { k, n: o.question || '' };
    default: return { k: KIND[k] || k || 'other' };
  }
}
const brief = m => ({ a: num(m.from_id), x: String(m.text || ''), at: (m.attachments || []).map(att) });

function fromApi(m) {
  if (m.action || m.expire_ttl || m.is_expired || m.ttl) return null;
  return {
    ev: 'api', p: num(m.peer_id), c: num(m.conversation_message_id || m.cmid), a: num(m.from_id), t: num(m.date) * 1000,
    x: String(m.text || ''), at: (m.attachments || []).map(att), q: 1, u: num(m.update_time), o: !!m.out || num(m.from_id) === Store.uid,
    ...(m.reply_message ? { r: brief(m.reply_message) } : {}),
    ...(m.fwd_messages && m.fwd_messages.length ? { fw: m.fwd_messages.slice(0, 20).map(brief) } : {}),
    ...(m.is_cropped ? { crop: true } : {}),
  };
}
// [тип, cmid, флаги, (minorId у 10004), peer, время, текст, доп., вложения, random_id, message_id, правка]
function fromLp(u) {
  const s = u[0] === 10004 ? 4 : 3;
  const p = num(u[s]), c = num(u[1]), fl = num(u[2]), ex = u[s + 3] || {}, a = u[s + 4] || {};
  if (!p || !c || typeof u[s + 2] !== 'string') return null; // короткая запись: уже удалено
  if (ex.source_act || ex.expire_ttl || ex.ttl || ex.is_expired) return null;
  const out = !!(fl & F_OUT);
  let at = [], q = 0;
  try { if (a.attachments) { at = JSON.parse(a.attachments).map(att); q = 1; } } catch {}
  const n = [];
  for (let i = 1; a[`attach${i}_type`]; i++) {
    const kd = a[`attach${i}_kind`], k0 = kd === 'audiomsg' || kd === 'graffiti' ? kd : a[`attach${i}_type`], k = KIND[k0] || k0, id = String(a['attach' + i] || '');
    n.push(k === 'photo' || k === 'video' || k === 'wall' ? { k, u: /^-?\d+_\d+/.test(id) ? `${location.origin}/${k}${id.match(/^-?\d+_\d+/)[0]}` : '' } : { k });
  }
  if (at.length < n.length) { at = n; q = 0; }
  if (!n.length && !at.length) q = 1;
  let rc = 0;
  try { if (a.reply) rc = num(JSON.parse(a.reply).conversation_message_id); } catch {}
  return {
    ...(rc ? { rc } : {}),
    ev: u[0] === 10005 ? 'edit' : u[0] === 10018 ? 'upd' : 'new',
    p, c, a: num(ex.from) || (out ? Store.uid : p < 2e9 ? p : 0), t: num(u[s + 1]) * 1000, x: unesc(u[s + 2]), at, q, u: num(u[s + 7]), o: out,
  };
}
function lpOps(list) {
  const ops = [];
  for (const u of list) {
    if (!Array.isArray(u)) continue;
    const c = num(u[1]), fl = num(u[2]), p = num(u[3]);
    // прочитали с другого устройства
    if (u[0] === 10006) Quiet.hold(num(u[1]), false);
    if (u[0] === 10002 && fl & F_DEL && p) ops.push({ k: 'del', p, c, self: !(fl & F_ALL) });
    else if (u[0] === 10003) { if (fl & F_DEL && p) ops.push({ k: 'back', p, c }); }
    else if (u[0] === 10004 || u[0] === 10005 || u[0] === 10018) { const m = fromLp(u); if (m) ops.push({ k: 'put', m }); }
  }
  return ops;
}

// Нечиталка и неписалка: «прочитано» и «печатает» не уходят к ВК. Пункт «Прочитать» в меню чата работает как обычно
const Quiet = {
  // у чата может быть своё значение, оно важнее общего
  read: p => Cfg.v.readOf[p] ?? Cfg.v.noRead,
  type: p => Cfg.v.typeOf[p] ?? Cfg.v.noType,
  on(p) { return !!(this.read(p) || this.type(p)); },
  // k: read | type
  flip(k, p) {
    const m = { ...Cfg.v[k + 'Of'] }, v = !this[k](p);
    if (v === Cfg.v[k === 'read' ? 'noRead' : 'noType']) delete m[p]; else m[p] = v;
    Cfg.set({ [k + 'Of']: m });
  },
  bans(m, p, by) { return m === 'messages.markAsPlayed' ? Cfg.v.noPlayed : m === 'messages.setActivity' ? this.type(p) : m === 'messages.markAsRead' ? this.read(p) && String(by) !== '1' : m === 'messages.markReactionsAsRead' && this.read(p); },
  // чаты, где «прочитано» придержали: собеседник ещё не знает. Пометка — в шапке чата
  held: new Set(),
  hold(p, on) { if (!p || this.held.has(p) === on) return; on ? this.held.add(p) : this.held.delete(p); this.mark(); },
  mark() { const on = this.held.has(peerNow()); for (const el of D.querySelectorAll('.ConvoHeader__title')) el.toggleAttribute('data-vks-held', on); },
  stops(m, p, by) { const x = this.bans(m, p, by); if (m === 'messages.markAsRead') this.hold(p, !!x); return x; },
  // ответил — значит прочитал: чат отмечает сам ВК, как из своего меню
  sent(body) {
    const f = typeof body === 'string' ? new URLSearchParams(body) : body, p = f && f.get ? num(f.get('peer_id')) : 0;
    if (p && !f.get('postponed') && this.held.has(p) && List.can()) List.act(p, 'mark_read');
  },
  stat: url => /\/method\/(?:statEvents\.\w+|stats\.track\w+)/.test(url),
  // null — пропустить как есть, { stop } — не отправлять, { body } — отправить изменённое
  cut(url, body) {
    // аналитика: ВК ждёт в ответе список непринятых событий
    if (Cfg.v.noStat && this.stat(url)) return { stop: true, answer: '{"response":{"failed_ids":[]}}' };
    // связки ВК собирает из чего угодно, поэтому выходим рано только когда нечего придерживать
    if (!Cfg.v.noRead && !Cfg.v.noType && !Cfg.v.noPlayed && !Object.keys(Cfg.v.readOf).length && !Object.keys(Cfg.v.typeOf).length) return null;
    const m = /\/method\/([\w.]+)/.exec(url);
    if (!m) return null;
    const json = typeof body === 'string' && body[0] === '{' ? JSON.parse(body) : null;
    const form = json ? null : body instanceof FormData ? body : new URLSearchParams(typeof body === 'string' || body instanceof URLSearchParams ? body : '');
    const q = new URL(url, location.href).searchParams, get = k => (json ? json[k] : form.get(k)) ?? q.get(k);
    if (m[1] !== 'execute' && m[1] !== 'batch.call') return this.stops(m[1], num(get('peer_id')), get('mark_conversation_as_read')) ? { stop: true } : null;
    // в связке с другими запросами подменяем лишний безобидным, чтобы не сбить порядок ответов
    const key = m[1] === 'execute' ? 'code' : 'requests', was = get(key);
    let now = was;
    if (key === 'code') now = String(was || '').replace(/API\.(messages\.\w+)\((\{[^{}]*\})\)/g, (all, n, a) => (this.stops(n, num((/"?peer_id"?\s*:\s*"?(-?\d+)/.exec(a) || [])[1]), (/"?mark_conversation_as_read"?\s*:\s*"?(\d)/.exec(a) || [])[1]) ? 'API.utils.getServerTime({})' : all));
    else if (was) {
      const list = typeof was === 'string' ? JSON.parse(was) : was;
      let hit = false;
      const out = list.map(r => (this.stops(r.method, num(r.params && r.params.peer_id), r.params && r.params.mark_conversation_as_read) ? (hit = true, { ...r, method: 'utils.getServerTime' }) : r));
      if (hit) now = typeof was === 'string' ? JSON.stringify(out) : out;
    }
    if (now === was) return null;
    if (json) return { body: JSON.stringify({ ...json, [key]: now }) };
    const f = body instanceof FormData ? new FormData() : new URLSearchParams();
    for (const [k, v] of form) f.append(k, k === key ? now : v);
    return { body: typeof body === 'string' ? f.toString() : f };
  },
};

const Net = {
  isLp: url => /[?&]mode=\d+/.test(url) && /[?&]version=\d+/.test(url),
  isApi: url => /\/method\/(messages|execute|batch|users|groups|account|channels)\b/.test(url),
  // короткий запрос разницы только обновляет ключ, список он не сбрасывает
  light(b) { try { return /(?:^|,)credentials(?:,|$)/.test((b instanceof FormData ? b : new URLSearchParams(b)).get('extended_filters') || ''); } catch { return false; } },
  want(url) { return this.isLp(url) || this.isApi(url); },
  onJson(url, j, body, t) {
    if (!j || typeof j !== 'object') return;
    try { Log.net(url, body, j, performance.now() - t); } catch {}
    if (this.isLp(url)) {
      const id = /im(\d{1,12})(?:\?|$)/.exec(url);
      if (id) Store.start(num(id[1]));
      if (Array.isArray(j.updates)) this.push(() => lpOps(j.updates));
      return;
    }
    const all = this.parts(url, j, body);
    if (all[0] && all[0].m === 'messages.send' && all[0].r) Quiet.sent(body);
    if (all.some(x => x.m === 'messages.deleteConversation' && [9, 29].includes(x.err))) List.flood();
    const got = all.filter(x => x.r && typeof x.r === 'object');
    if (!got.length) return;
    this.push(() => {
      const ops = [], names = [];
      for (const x of got) this.scan(x.r, ops, names, 0);
      Store.addNames(names);
      for (const x of got) if (x.m === 'messages.getHistory') this.gaps(x.r.items);
      return ops;
    });
  },
  // Ответ по методам. batch.call — несколько запросов сразу: ответы лежат в responses, метод узнаём по id из тела запроса
  parts(url, j, body) {
    const m = (/\/method\/([\w.]+)/.exec(url) || [])[1], one = (m, r, e) => ({ m, r, err: num(e && e.error_code) });
    if (!Array.isArray(j.responses)) return [one(m, j.response, j.error)];
    let q = [];
    try { q = typeof body === 'string' && body[0] === '{' ? JSON.parse(body).requests : (typeof body === 'string' ? new URLSearchParams(body) : body).get('requests'); if (typeof q === 'string') q = JSON.parse(q); } catch {}
    const by = new Map(Array.isArray(q) ? q.map(x => [String(x.id), x.method]) : []);
    return j.responses.filter(Boolean).map(x => { const b = x.body || {}; return one(by.get(String(x.id)) || '', b.response, x.error || b.error); });
  },
  // Разбор после того, как известен свой id: по нему определяется «моё»
  push(f) { Store.queue(() => { Store.apply(f()); }); },
  scan(o, ops, names, lvl) {
    if (!o || typeof o !== 'object' || lvl > 9) return;
    if (Array.isArray(o)) {
      if (Array.isArray(o[0]) && typeof o[0][0] === 'number') { ops.push(...lpOps(o.filter(u => u[0] === 10002))); return; }
      for (const x of o) this.scan(x, ops, names, lvl + 1);
      return;
    }
    if (typeof o.text === 'string' && o.peer_id && o.from_id && o.date && (o.conversation_message_id || o.cmid)) {
      if (o.deleted) ops.push({ k: 'del', p: num(o.peer_id), c: num(o.conversation_message_id || o.cmid), away: true });
      else { const m = fromApi(o); if (m) ops.push({ k: 'put', m }); }
      return;
    }
    // разница после обрыва связи: что удалили, пока её не было. Свои чистки сюда не относятся
    if (o.conversation && o.conversation.peer && Array.isArray(o.cmids_flags)) {
      const p = num(o.conversation.peer.id);
      if (p && !List.mine(p)) for (const x of o.cmids_flags) if (num(x.updated_flags) & 1) ops.push({ k: 'del', p, c: num(x.cmid), away: true });
    }
    if (o.id && typeof o.first_name === 'string') names.push({ id: num(o.id), n: `${o.first_name} ${o.last_name || ''}`.trim(), ph: safeUrl(o.photo_50 || o.photo_100) });
    else if (o.id && typeof o.name === 'string' && ('screen_name' in o || 'is_closed' in o)) names.push({ id: -Math.abs(num(o.id)), n: o.name, ph: safeUrl(o.photo_50 || o.photo_100) });
    else if (o.peer && o.peer.id && o.chat_settings && o.chat_settings.title) names.push({ id: num(o.peer.id), n: o.chat_settings.title, ph: safeUrl(o.chat_settings.photo && (o.chat_settings.photo.photo_50 || o.chat_settings.photo.photo_100)) });
    for (const k in o) if (k !== 'attachments' && k !== 'reply_message' && k !== 'fwd_messages') this.scan(o[k], ops, names, lvl + 1);
  },
  // История приходит сплошным куском: сохранённого внутри нет — удалили, пока вкладка была закрыта
  gaps(items) {
    if (!Array.isArray(items) || items.length < 2) return;
    const p = num(items[0].peer_id), have = new Set(items.map(m => num(m.conversation_message_id)));
    if (!p || items.some(m => num(m.peer_id) !== p)) return;
    const lo = Math.min(...have), hi = Math.max(...have);
    // дыра больше самого куска — это не сплошная история
    if (!lo || hi - lo > items.length * 4 + 60) return;
    Store.queue(async () => {
      const all = await rq(Store.db.transaction('msgs').objectStore('msgs').getAll(IDBKeyRange.bound([p, lo], [p, hi])));
      Store.apply(all.filter(m => !m.d && !have.has(m.c)).map(m => ({ k: 'del', p, c: m.c, away: true })));
    });
  },
  hook() {
    const of = W.fetch;
    W.fetch = function (input, init) {
      let args = arguments;
      try {
        const c = Quiet.cut(String(input && input.url || input), init && init.body);
        if (c && c.stop && !c.answer) Log.add('придержано', (/\/method\/([\w.]+)/.exec(String(input && input.url || input)) || [])[1]);
        if (c && c.stop) return Promise.resolve(new Response(c.answer || '{"response":1}', { status: 200, headers: { 'content-type': 'application/json' } }));
        if (c) Log.add('придержано в связке');
        if (c) args = [input, { ...init, body: c.body }];
      } catch (e) { console.warn('[VERDICT ВК]', e); }
      const t = performance.now();
      // пока удаляем чаты, ВК не сбрасывает список: запрос разницы ждёт конца удаления
      const calm = List.run && /\/method\/messages\.getDiff(?:\?|$)/.test(String(input && input.url || input)) && !Net.light(init && init.body) && List.calm(init && init.signal || input && input.signal);
      const pr = calm ? calm.then(() => of.apply(this, args)) : of.apply(this, args);
      try {
        const url = String(input && input.url || input);
        if (Net.want(url)) pr.then(r => { if (r.ok) return r.clone().json().then(j => Net.onJson(url, j, init && init.body, t)); }).catch(() => {});
      } catch {}
      return pr;
    };
    const N = W.navigator, sb = N.sendBeacon;
    if (sb) N.sendBeacon = function (url) { return Cfg.v.noStat && Quiet.stat(String(url)) || sb.apply(N, arguments); };
    const X = W.XMLHttpRequest.prototype, oo = X.open, os = X.send, urls = new WeakMap();
    X.open = function (m, url) { urls.set(this, String(url)); return oo.apply(this, arguments); };
    X.send = function () {
      const url = urls.get(this), body = arguments[0], t = performance.now();
      if (url && Net.want(url)) this.addEventListener('load', () => {
        try { Net.onJson(url, this.responseType === 'json' ? this.response : JSON.parse(this.responseText), body, t); } catch {}
      });
      return os.apply(this, arguments);
    };
  },
};

// ───── в переписке ─────
const WORD = {
  photo: 'Фото', video: 'Видео', sticker: 'Стикер', voice: 'Голосовое', doc: 'Файл', audio: 'Аудио', link: 'Ссылка', wall: 'Запись', graffiti: 'Граффити',
  poll: 'Опрос', gift: 'Подарок', call: 'Звонок', story: 'История', market: 'Товар', article: 'Статья', other: 'Вложение',
};
// Отрисовка сообщения: общая для переписки и журнала
const View = {
  text(s) {
    const out = [];
    let last = 0;
    s = plain(s);
    for (const m of s.matchAll(/https?:\/\/[^\s<>"']+/g)) {
      const u = m[0].replace(/[.,!?;:)\]]+$/, '');
      out.push(s.slice(last, m.index), h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, u));
      last = m.index + u.length;
    }
    out.push(s.slice(last));
    return out;
  },
  atts(at) {
    if (!at || !at.length) return null;
    return h('div', { class: 'vks-atts' }, at.map(a => {
      const u = safeUrl(a.u), s = safeUrl(a.s), w = WORD[a.k] || WORD.other;
      const link = kids => (u ? h('a', { href: u, target: '_blank', rel: 'noopener noreferrer', class: 'vks-att' }, kids) : h('span', { class: 'vks-att' }, kids));
      if (s) {
        const box = link([h('img', { src: s, alt: w, loading: 'lazy', class: a.k === 'sticker' || a.k === 'graffiti' ? 'vks-st' : 'vks-img',
          // превью не открылось — обычная плашка со словом и названием, без кнопки поверх
          onerror() { box.classList.remove('vks-pic'); box.classList.add('vks-txt'); box.replaceChildren(h('b', {}, w), a.n ? ' ' + a.n : ''); } }), a.k === 'video' ? h('i', { class: 'vks-play' }) : null]);
        box.classList.add('vks-pic');
        return box;
      }
      if (a.k === 'voice' && u) return h('span', { class: 'vks-voice' }, h('audio', { controls: true, preload: 'none', src: u }), a.n ? h('span', { class: 'vks-sub' }, a.n) : null);
      const b = link([h('b', {}, w), a.n ? ' ' + a.n : null]);
      b.classList.add('vks-txt');
      return b;
    }));
  },
  quote(q) {
    return h('div', { class: 'vks-quote' }, h('b', {}, Store.name(q.a)), h('span', {}, plain(q.x) || (q.at || []).map(a => WORD[a.k] || WORD.other).join(', ') || WORD.other));
  },
  body(m) {
    const pc = m.rc && !m.r && Store.peers.get(m.p), to = m.r || (pc && pc.map && pc.map.get(m.rc));
    return [to ? View.quote(to) : null, m.x ? h('div', { class: 'vks-text' }, View.text(m.x)) : null, View.atts(m.at), (m.fw || []).map(View.quote)];
  },
  deleted: m => h('span', { class: 'vks-tag' }, m.dw === 'away' ? 'удалено без вас' : 'удалено ' + when(m.d)),
  // Версии сверху вниз: первая — исходная, дальше что поменялось
  versions(m) {
    const all = [...(m.v || []), { x: m.x, at: m.at }];
    return h('div', { class: 'vks-vers' }, all.map((v, i) => {
      const prev = all[i - 1], t = i ? prev.t : m.t;
      const same = prev && norm(prev.x) === norm(v.x);
      return h('div', { class: 'vks-ver' }, h('time', {}, when(t)), h('div', { class: 'vks-text' },
        !prev || same ? View.text(v.x) : diff(plain(prev.x), plain(v.x)).map(([k, s]) => (k ? h(k < 0 ? 'del' : 'ins', {}, s) : s)),
        !prev || sigAt(prev.at) !== sigAt(v.at) ? View.atts(v.at) || (prev ? h('del', {}, 'вложения убраны') : null) : null));
    }));
  },
};

const Chat = {
  info: new WeakMap(), open: new Set(), timer: 0,
  start() {
    new MutationObserver(rs => {
      // открыли другой чат: тег, пометка и свой фон — сразу его
      if (Look.sh && Look.path !== location.href) { Look.path = location.href; try { Look.apply(); Tags.sync(); } catch (e) { console.warn('[VERDICT ВК]', e); } }
      for (const r of rs) {
        const t = r.target;
        if (t.nodeType === 1 && t.closest('.vks-x')) continue;
        if ([...r.addedNodes, ...r.removedNodes].every(n => n.nodeType === 1 && n.classList.contains('vks-x'))) continue;
        this.plan();
        // ВК вернул сообщения на экран или убрал удалённое: наши вставки кладём до отрисовки, иначе переписка дёрнется
        if (Store.db && this.near(rs)) try { this.sync(); } catch (e) { console.warn('[VERDICT ВК]', e); }
        return;
      }
    }).observe(D, { childList: true, subtree: true });
    Store.subs.push(() => this.plan());
    Cfg.subs.push(() => { for (const pc of Store.peers.values()) pc.sorted = null; this.plan(); });
  },
  near(rs) {
    // вставок в открытых чатах нет — спешить некуда
    if (![...Store.peers.values()].some(pc => { const s = pc.map && Store.sorted(pc); return s && (s.dead.length || s.ed); })) return false;
    const A = 'article.ConvoHistory__messageBlock';
    for (const r of rs) for (const n of [...r.addedNodes, ...r.removedNodes]) if (n.nodeType === 1 && (n.matches(A) || n.firstElementChild && n.querySelector(A))) return true;
    return false;
  },
  plan() { if (!this.timer) this.timer = setTimeout(() => { this.timer = 0; List.plan(); try { this.sync(); Tags.sync(); Tpl.sync(); Call.sync(); } catch (e) { console.warn('[VERDICT ВК]', e); } }, 60); },
  // Номер сообщения берём у самого ВК — из свойств его компонента: в вёрстке без пузырей номера нет
  who(art) {
    const had = this.info.get(art);
    if (had) return had;
    let i = null;
    for (const k in art) {
      if (!k.startsWith('__reactFiber$')) continue;
      let f = art[k];
      for (let n = 0; f && n < 14; n++, f = f.return) {
        const p = f.memoizedProps, m = p && p.message;
        if (!m || typeof m !== 'object' || !m.cmid) continue;
        const peer = num(p.peerId || m.peerId);
        i = m.kind === 'Normal' && !m.isPostponed && peer ? { p: peer, c: num(m.cmid), a: num(m.authorId), t: num(m.sentAt), o: !!m.isOut, exp: !!(m.expireTTL || m.deleteTTL) } : { skip: true };
        break;
      }
      break;
    }
    if (i) this.info.set(art, i);
    return i;
  },
  domText(art) {
    const root = art.querySelector('.ConvoMessage__text, .ConvoMessageWithoutBubble__text, .MessageText');
    if (!root) return '';
    const walk = n => (n.nodeType === 3 ? n.data : n.nodeName === 'IMG' ? n.alt || '' : n.nodeName === 'BR' ? '\n' : [...n.childNodes].map(walk).join(''));
    return walk(root).trim();
  },
  sync() {
    if (!Store.db) return;
    const by = new Map(), fresh = [];
    for (const art of D.querySelectorAll('article.ConvoHistory__messageBlock')) {
      const i = this.who(art);
      if (!i || i.skip) continue;
      // одна беседа может быть открыта и в мессенджере, и в маленьком окне
      const root = art.closest('.ConvoHistory__flow') || art.parentNode;
      if (!by.has(root)) by.set(root, { p: i.p, list: [] });
      by.get(root).list.push([art, i]);
    }
    for (const { p, list } of by.values()) {
      const pc = Store.peer(p);
      if (!pc) continue;
      for (const [art, i] of list) if (!i.exp && !pc.map.has(i.c) && !i.sent) {
        i.sent = true;
        const at = art.querySelector('[class*="ediaAttachments"], [class*="__attachments"], [class*="ticker"]') ? [{ k: 'other' }] : [];
        fresh.push({ k: 'put', m: { h: 1, p, c: i.c, a: i.a, t: i.t, o: i.o, x: this.domText(art), at } });
      }
      this.paint(p, pc, list);
    }
    if (fresh.length) Store.apply(fresh);
  },
  paint(p, pc, list) {
    const { live, dead } = Store.sorted(pc);
    list.sort((a, b) => a[1].c - b[1].c);
    const cs = list.map(x => x[1].c), here = new Set(cs), after = new Map(), before = [];
    if (Cfg.v.del && cs.length) {
      const liveIn = (a, b) => { let lo = 0, hi = live.length; while (lo < hi) { const m = (lo + hi) >> 1; live[m] > a ? (hi = m) : (lo = m + 1); } return lo < live.length && live[lo] < b; };
      for (const m of dead) {
        if (here.has(m.c)) continue;
        let lo = 0, hi = cs.length;
        while (lo < hi) { const k = (lo + hi) >> 1; cs[k] < m.c ? (lo = k + 1) : (hi = k); }
        // между соседом и удалённым есть незагруженные сообщения — место ещё не здесь
        if (lo) { if (!liveIn(cs[lo - 1], m.c)) { const a = cs[lo - 1]; after.has(a) ? after.get(a).push(m) : after.set(a, [m]); } }
        else if (!liveIn(m.c, cs[0])) before.push(m);
      }
    }
    list.forEach(([art, i], n) => {
      const m = pc.map.get(i.c), ed = m && m.v && m.v.length && Cfg.v.edits !== 'off' ? m : null;
      this.put(art, 'vks-pre', n ? null : before, null, i);
      this.put(art, 'vks-post', after.get(i.c), ed, i);
    });
  },
  put(art, cls, gone, ed, i) {
    let box = null;
    for (let c = art.lastElementChild; c && c.classList.contains('vks-x'); c = c.previousElementSibling) if (c.classList.contains(cls)) box = c;
    if (!(gone && gone.length) && !ed) { if (box) box.remove(); return; }
    const key = 'g' + i.p + '_' + i.c + cls, all = this.open.has(key), ek = 'e' + i.p + '_' + i.c;
    const full = ed && (this.open.has(ek) !== (Cfg.v.edits === 'open'));
    const sig = [(gone || []).map(m => [m.c, m.d, m.q, (m.at || []).length, Store.name(m.a)].join(':')).join(), all, ed ? ed.v.length + ':' + ed.e + full : ''].join('|');
    if (box && box._sig === sig) return;
    const flip = k => { this.open.has(k) ? this.open.delete(k) : this.open.add(k); this.plan(); };
    const kids = [];
    if (ed) kids.push(h('div', { class: 'vks-edit' },
      h('button', { type: 'button', class: 'vks-chip', 'aria-expanded': String(!!full), onclick: () => flip(ek) }, `${ed.v.length} ${plural(ed.v.length, 'правка', 'правки', 'правок')}`),
      full ? View.versions(ed) : null));
    if (gone && gone.length) {
      const few = all || gone.length <= 4 ? gone : gone.slice(-3);
      if (few.length < gone.length) kids.push(h('button', { type: 'button', class: 'vks-chip vks-red', onclick: () => flip(key) }, `ещё ${gone.length - few.length} ${plural(gone.length - few.length, 'удалённое', 'удалённые', 'удалённых')}`));
      else if (gone.length > 4) kids.push(h('button', { type: 'button', class: 'vks-chip', onclick: () => flip(key) }, 'свернуть'));
      for (const m of few) kids.push(h('div', { class: 'vks-ghost' + (m.o ? ' vks-mine' : '') }, h('div', { class: 'vks-top' }, h('b', {}, Store.name(m.a)), h('time', {}, hm(m.t)), View.deleted(m)), View.body(m)));
    }
    const out = art.classList.contains('ConvoHistory__messageBlock--out');
    const next = h('div', { class: `vks-x ${cls}${out ? ' vks-out' : ''}${art.classList.contains('ConvoHistory__messageBlock--withoutBubbles') ? ' vks-flat' : ''}` }, kids);
    next._sig = sig;
    // щелчки внутри не должны выделять сообщение ВК
    for (const e of ['click', 'mousedown', 'mouseup', 'contextmenu', 'dblclick']) next.addEventListener(e, x => x.stopPropagation());
    box ? box.replaceWith(next) : art.append(next);
    if (gone && gone.some(m => Date.now() - m.d < 1500)) move(next, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 260);
  },
};
const CHAT_CSS = `
.ConvoHistory__messageBlock:has(> .vks-x) { flex-wrap: wrap; }
.vks-x { position: relative; z-index: 1; flex: 0 0 100%; box-sizing: border-box; min-width: 0; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; padding: 4px 0 2px 2px; cursor: default; user-select: text;
  font: var(--messageFontSize, 13px)/var(--messageLineHeight, 18px) var(--vkui--font_family_base, var(--font, sans-serif)); color: var(--vkui--color_text_primary, #e1e3e6); }
.vks-pre { order: -1; padding: 0 0 6px 2px; }
.vks-flat { padding-left: 54px; }
.vks-out:not(.vks-flat) { padding: 4px 2px 2px 0; } .vks-out:not(.vks-flat) > .vks-edit, .vks-x:not(.vks-flat) > .vks-mine { align-self: flex-end; }
.vks-x b { font-weight: 500; }
.vks-ghost { position: relative; box-sizing: border-box; max-width: min(100%, 560px); overflow-wrap: anywhere; }
.vks-top { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; }
.vks-top b { color: var(--vkui--color_text_link, #71aaeb); }
.vks-top time, .vks-ver time, .vks-sub { font-size: 11px; color: var(--vkui--color_text_secondary, #9a9ca1); }
.vks-tag { font-size: 11px; color: #e58a8f; }
[scheme="vkcom_light"] .vks-tag, [scheme="bright_light"] .vks-tag, [scheme="vkcom_light"] .vks-red, [scheme="bright_light"] .vks-red { color: #b32d36; }
.vks-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.vks-text a, .vks-att { color: var(--vkui--color_text_link, #71aaeb); }
.vks-chip { padding: 0; border: 0; background: none; font: inherit; font-size: 11px; cursor: pointer; color: var(--vkui--color_text_secondary, #9a9ca1); }
.vks-chip:hover, .vks-chip[aria-expanded="true"] { color: var(--vkui--color_text_primary, #e1e3e6); }
.vks-chip:focus-visible { outline: 2px solid var(--vkui--color_stroke_accent, #529ef4); outline-offset: 1px; }
.vks-red { color: #e58a8f; }
.vks-edit { max-width: 100%; }
.vks-vers { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 4px 12px; align-items: baseline; margin-top: 4px; max-width: 560px; }
.vks-ver { display: contents; }
.vks-ver del { color: #e58a8f; }
.vks-ver ins { color: #86c79a; text-decoration: none; } .vks-ver del + ins { margin-left: .35em; }
[scheme="vkcom_light"] .vks-ver del, [scheme="bright_light"] .vks-ver del { color: #b32d36; }
[scheme="vkcom_light"] .vks-ver ins, [scheme="bright_light"] .vks-ver ins { color: #1f7a33; }
.vks-atts { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 5px; max-width: 100%; }
.vks-atts:first-child { margin-top: 0; }
.vks-pic { position: relative; display: inline-block; line-height: 0; }
.vks-img { max-width: min(260px, 100%); max-height: 220px; border-radius: 9px; }
.vks-st { width: 104px; height: 104px; object-fit: contain; }
.vks-play { position: absolute; left: 50%; top: 50%; width: 38px; height: 38px; margin: -19px; border-radius: 50%; background: rgba(0,0,0,.6); }
.vks-play::after { content: ''; position: absolute; left: 15px; top: 11px; border: solid transparent; border-width: 8px 0 8px 12px; border-left-color: #fff; }
.vks-txt { display: inline-block; line-height: 18px; padding: 4px 9px; border-radius: 8px; background: var(--vkui--color_background_secondary_alpha, rgba(128,128,128,.16)); max-width: 100%; box-sizing: border-box; text-decoration: none; }
.vks-voice { display: flex; flex-direction: column; gap: 4px; }
.vks-voice audio { height: 34px; width: 250px; max-width: 100%; }
.vks-quote { display: flex; flex-direction: column; margin: 4px 0; padding-left: 9px; box-shadow: inset 1px 0 0 var(--vkui--color_text_secondary, #9a9ca1); }
.vks-quote span { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-wrap; color: var(--vkui--color_text_secondary, #9a9ca1); }
`;

// ───── теги ─────
const TAG_COLORS = ['#e5736b', '#e09a4f', '#cdb54a', '#6fb57a', '#4fb0b0', '#6c9be0', '#a184dc', '#d67fae'];
// Идём вверх по компонентам ВК, пока test не вернёт значение
function climb(el, test, max = 40) {
  for (const k in el) if (k.startsWith('__reactFiber$')) {
    for (let f = el[k], n = 0; f && n < max; f = f.return, n++) { const v = f.memoizedProps && test(f.memoizedProps); if (v) return v; }
    break;
  }
  return null;
}
const AUTHOR = '.ConvoMessageHeader__authorLink:not([class*="__forwarded"] *, [class*="__reply"] *)';
const Tags = {
  box: null,
  // тег беседы или человека: { n, c }
  of(p) { const n = Cfg.v.tagOf[p], c = n && Cfg.v.tags[n]; return c ? { n, c } : null; },
  used() { const on = new Set(Object.values(Cfg.v.tagOf)); return Object.keys(Cfg.v.tags).filter(n => on.has(n)).sort((a, b) => a.localeCompare(b, 'ru')); },
  set(p, n, c) {
    const tags = { ...Cfg.v.tags }, tagOf = { ...Cfg.v.tagOf };
    if (n) { tags[n] = c; tagOf[p] = n; } else delete tagOf[p];
    const on = new Set(Object.values(tagOf));
    for (const k in tags) if (!on.has(k)) delete tags[k];
    Cfg.set({ tags, tagOf });
  },
  start() {
    D.addEventListener('contextmenu', e => this.menu(e), true);
    Cfg.subs.push(() => this.sync());
  },
  // Подпись рисует CSS из атрибута: узлы ВК не трогаем
  put(el, p) {
    const t = this.of(p);
    if (!t) { if (el.dataset.vksTag) { delete el.dataset.vksTag; el.style.removeProperty('--vks-tc'); } return; }
    if (el.dataset.vksTag !== t.n) el.dataset.vksTag = t.n;
    if (el.style.getPropertyValue('--vks-tc') !== t.c) el.style.setProperty('--vks-tc', t.c);
  },
  sync() {
    for (const el of D.querySelectorAll('.ConvoListItem[data-peer-id] .ConvoTitle')) this.put(el, num(el.closest('[data-peer-id]').dataset.peerId));
    const p = peerNow();
    for (const el of D.querySelectorAll('.ConvoHeader__title')) this.put(el, p);
    Quiet.mark();
    for (const el of D.querySelectorAll(AUTHOR)) { const a = el.closest('article.ConvoHistory__messageBlock'), i = a && Chat.who(a); if (i && i.a) { this.put(el, i.a); el.toggleAttribute('data-vks-adm', Cfg.v.adm && List.admin(i.p, i.a)); } }
  },
  menu(e) {
    const t = e.target;
    if (!t || !t.closest) return;
    const row = t.closest('.vks-row');
    const own = (p, who) => { e.preventDefault(); e.stopPropagation(); this.list(p, e.clientX, e.clientY, who); };
    if (row) return own(num(row.dataset.p));
    // в самом чате — шапка и пустое место; у сообщений, ссылок и поля ввода меню своё
    if (peerNow() && (t.closest('.ConvoHeader__info') || t.closest('.ConvoMain__history') && !t.closest('article, a, button, .ConvoStack__content'))) return own(peerNow());
    if (t.closest(AUTHOR + ', .ConvoMessageWithoutBubble__avatar, .ConvoStack__author')) {
      const a = t.closest('article.ConvoHistory__messageBlock') || t.closest('.ConvoStack') && t.closest('.ConvoStack').querySelector('article.ConvoHistory__messageBlock');
      const i = a && Chat.who(a);
      if (i && i.a) return own(i.p, i.a);
    }
    const it = t.closest('.ConvoListItem[data-peer-id]');
    if (it) this.join(num(it.dataset.peerId), e.clientX, e.clientY);
  },
  // Пункты: [значок, подпись, действие]. who — человек в беседе, если меню открыли на нём
  acts(p, x, y, who = p) {
    // четвёртое — состояние: такой пункт переключается на месте, меню не закрывается
    const quiet = (k, i, n) => [i, n, () => Quiet.flip(k, p), () => !!Quiet[k](p)];
    return [
      List.router() ? ['card', 'Открыть профиль чата', () => List.panel(p)] : null,
      who < 2e9 && List.screen(who) ? ['user', 'Открыть профиль VK', () => List.profile(who)] : null,
      null, ...(who === p ? [quiet('type', 'nopen', 'Неписалка'), quiet('read', 'eye', 'Нечиталка')] : []),
      0,
      ['tag', this.of(who) ? 'Изменить тег' : 'Поставить тег', () => setTimeout(() => this.edit(who, x, y), 0)],
      who === p && List.router() ? ['up', 'В начало чата', () => List.open(p, 1)] : null,
      who === p && List.can() ? ['check', 'Выбрать чаты', () => List.choose(p)] : null,
    ];
  },
  // В меню чата ВК: профили и невидимка сверху, остальное снизу
  join(p, x, y) {
    const S = '.ActionsMenuAction', had = new Set(D.querySelectorAll(S));
    let n = 0;
    const look = () => {
      const last = [...D.querySelectorAll(S)].filter(b => !had.has(b)).pop();
      if (!last) { if (n++ < 40) requestAnimationFrame(look); return; }
      const box = last.parentNode;
      if (box.querySelector('.vks-mi')) return;
      const line = () => h('div', { role: 'separator', class: 'ActionsMenuAction__separator vks-ms' });
      const btn = ([i, t, f, on]) => this.flips(h('button', { type: 'button', role: 'menuitem', class: 'ActionsMenuAction ActionsMenuAction--secondary ActionsMenuAction--size-regular vks-mi', onclick: on ? null : f }, h('i', { class: 'ActionsMenuAction__icon' }, icon(i, 20)), h('span', { class: 'ActionsMenuAction__title' }, t)), f, on);
      const all = this.acts(p, x, y), cut = all.indexOf(0), up = all.slice(0, cut), mid = up.indexOf(null, 2);
      box.prepend(...up.slice(0, mid).filter(Boolean).map(btn), line(), ...up.slice(mid).filter(Boolean).map(btn), line());
      box.append(line(), ...all.slice(cut).filter(Boolean).map(btn));
      this.inside(box);
    };
    requestAnimationFrame(look);
  },
  flips(b, f, on) {
    if (!on) return b;
    const show = () => b.setAttribute('aria-checked', String(on()));
    b.setAttribute('role', 'menuitemcheckbox'); b.append(h('span', { class: 'vks-tg', 'aria-hidden': 'true' })); show();
    // щелчок не отдаём ВК: он закрыл бы меню
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); f(); show(); });
    return b;
  },
  // Рядом может стоять VK Next: одинаковые пункты оставляем его
  same(box) {
    const its = [...box.querySelectorAll('.ActionsMenuAction')], alien = its.filter(b => !b.classList.contains('vks-mi')).map(b => b.textContent).join('|').toLowerCase();
    for (const w of ['профиль чата', 'профиль vk', 'неписалк', 'нечиталк']) if (alien.includes(w)) for (const b of its) if (b.classList.contains('vks-mi') && b.textContent.toLowerCase().includes(w)) b.remove();
    for (const l of box.querySelectorAll('.vks-ms')) if (!l.previousElementSibling || l.previousElementSibling.matches('.ActionsMenuAction__separator')) l.remove();
  },
  // ВК посчитал место до наших пунктов и высоту закрепил: если меню вылезло за окно, поднимаем его
  inside(box) {
    const pop = box.closest('.MEPopper') || box;
    let n = 0, up = 0;
    const fit = () => {
      if (!box.isConnected) return;
      this.same(box);
      const r = box.getBoundingClientRect(), over = r.top < 8 ? Math.floor(r.top - 8) : Math.ceil(Math.min(Math.max(0, r.bottom - innerHeight + 8), r.top - 8));
      if (over) { up += over; pop.style.setProperty('margin-top', -up + 'px', 'important'); }
      if (n++ < 30) requestAnimationFrame(fit);
    };
    fit();
  },
  // by — кнопка, которая сама открывает и закрывает своё окно
  show(box, x, y, by) {
    this.close();
    this.from = Panel.root.activeElement || D.activeElement;
    Panel.root.append(this.box = box);
    const r = box.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
    box.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    this.by = by;
    this.away = e => { const w = e.composedPath(); if (!w.includes(box) && !w.includes(by)) this.close(); };
    D.addEventListener('pointerdown', this.away, true);
  },
  // Своё меню: в нашем списке и в самом чате меню ВК нет
  list(p, x, y, who) {
    const it = this.acts(p, x, y, who).filter(Boolean);
    if (!who && (List.unread(p) || Quiet.held.has(p))) it.push(['read', 'Прочитать', () => List.act(p, 'mark_read')]);
    this.show(h('div', { class: 'pop menu', role: 'menu', onkeydown: e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const bs = [...e.currentTarget.children], n = bs.length, i = bs.indexOf(e.target);
      bs[i < 0 ? (e.key === 'ArrowDown' ? 0 : n - 1) : (i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n].focus({ preventScroll: true });
    } }, it.map(([i, t, f, on]) => this.flips(h('button', { type: 'button', role: 'menuitem', onclick: on ? null : () => { this.close(); f(); } }, icon(i, 20), t), f, on))), x, y);
    this.box.firstChild.focus({ preventScroll: true });
  },
  // Окно сначала гаснет, потом уходит; фокус возвращаем туда, откуда открыли
  close(now) { const b = this.box; if (!b) return; const had = b.contains(Panel.root.activeElement); this.box = null; this.shut = Date.now(); for (const c of b.children) c.inert = true; if (had && this.from && this.from.isConnected) this.from.focus({ preventScroll: true }); D.removeEventListener('pointerdown', this.away, true); now ? b.remove() : move(b, [{ opacity: 1 }, { opacity: 0, transform: 'translateY(4px)' }], 120).then(() => b.remove()); },
  edit(p, x, y) {
    const cur = this.of(p), all = this.used().filter(n => !cur || n !== cur.n);
    // цвет не выбирали — тег с таким именем сохраняет свой
    let picked = !!cur, c = cur ? cur.c : TAG_COLORS[Object.keys(Cfg.v.tags).length % TAG_COLORS.length];
    const inp = h('input', { class: 'inp', maxlength: '24', placeholder: 'Тег', 'aria-label': 'Тег', value: cur ? cur.n : '', oninput: () => { const k = Cfg.v.tags[norm(inp.value)]; if (k && !picked) pick(k); } });
    const own = h('input', { type: 'color', 'aria-label': 'Свой цвет', title: 'Свой цвет', oninput: () => { picked = true; pick(own.value); } });
    const dots = h('div', { class: 'dots' }, TAG_COLORS.map((k, i) => h('button', { type: 'button', class: 'dot', 'aria-label': 'Цвет ' + (i + 1), css: { background: k }, onclick: () => { picked = true; pick(k); inp.focus(); } })), own);
    const pick = k => { c = k; own.value = k; own.classList.toggle('none', TAG_COLORS.includes(k)); inp.style.color = k; for (const b of dots.querySelectorAll('.dot')) b.setAttribute('aria-pressed', String(TAG_COLORS[[...dots.children].indexOf(b)] === k)); };
    const save = () => { const n = norm(inp.value); this.set(p, n, c); this.close(); };
    const box = h('form', { class: 'pop', 'aria-label': 'Тег', onsubmit: e => { e.preventDefault(); save(); } },
      h('b', { class: 'nm' }, List.title(p)), inp, dots,
      all.length ? h('div', { class: 'words' }, all.map(n => h('button', { type: 'button', css: { color: `color-mix(in srgb, ${Cfg.v.tags[n]} 65%, var(--tx))` }, onclick: () => { this.set(p, n, Cfg.v.tags[n]); this.close(); } }, n))) : null,
      h('div', { class: 'line' }, h('button', { class: 'btn main' }, 'Сохранить'), cur ? h('button', { type: 'button', class: 'btn', onclick: () => { this.set(p, ''); this.close(); } }, 'Убрать') : null));
    this.show(box, x, y);
    pick(c);
    inp.focus(); inp.select();
  },
};
// Выключенный тумблер — пустой контур, включённый — залит: не спутать, даже если расширение вроде Dark Reader перекрасит страницу. Оно темнит background, а color оставляет читаемым — поэтому всюду currentColor
const TOGGLE_CSS = `
.vks-tg { position: relative; flex: none; width: 28px; height: 16px; margin-left: auto; border-radius: 8px; box-shadow: inset 0 0 0 1.5px currentColor; opacity: .55; transition: background-color .15s, opacity .15s, box-shadow .15s; }
.vks-tg::after { content: ''; position: absolute; left: 2px; top: 2px; width: 12px; height: 12px; box-sizing: border-box; border: 2px solid transparent; border-radius: 50%; background: currentColor content-box; transition: translate .15s, border-width .15s; }
[aria-checked="true"] > .vks-tg { color: var(--vkui--color_background_accent, #5181b8); background: currentColor; box-shadow: none; opacity: 1; } [aria-checked="true"] > .vks-tg::after { translate: 12px; border-width: 0; background-color: #fff; }
`;

// ───── список чатов ─────
// ВК держит все загруженные чаты в своём хранилище. При отборе или своём порядке рисуем список из него, поверх списка ВК
const KINDS = { UserConvo: 'user', ContactConvo: 'user', ChatConvo: 'chat', GroupConvo: 'club' };
const FILTERS = [['', 'Все'], ['new', 'Новые'], ['wait', 'Без ответа'], ['user', 'Люди'], ['chat', 'Беседы'], ['club', 'Сообщества']];
const SORTS = [['', 'Как в ВК'], ['new', 'Сначала новые сообщения'], ['wait', 'Сначала без ответа'], ['tag', 'По тегам'], ['name', 'По имени'], ['old', 'Сначала старые']];
const List = {
  st: null, sel: null, run: null, gone: {}, f: '', el: null, bar: null, box: null, sig: '', t: 0, pullT: 0,
  start() {
    Cfg.subs.push(() => this.plan());
    D.addEventListener('pointerover', e => this.hint(e, 80), { passive: true, capture: true });
    D.addEventListener('pointerdown', e => { if (!e.button) this.hint(e, 0); }, { passive: true, capture: true });
  },
  plan() { if (!this.t) this.t = setTimeout(() => { this.t = 0; try { this.sync(); } catch (e) { console.warn('[VERDICT ВК]', e); } }, this.run ? 200 : 120); },
  state() {
    if (!this.st) {
      const el = D.querySelector('.ConvoList');
      this.st = el && climb(el, p => p.value && typeof p.value.getState === 'function' && typeof p.value.subscribe === 'function' && p.value.getState().convos instanceof Map && p.value, 400);
      if (this.st) this.st.subscribe(() => this.plan());
    }
    return this.st && this.st.getState();
  },
  // Внутренний роутер ВК: переходы без перезагрузки
  router() {
    if (!this.rt) { const el = D.querySelector('.ConvoList'); this.rt = el && climb(el, p => p.value && p.value.router && typeof p.value.router.push === 'function' && p.value.router, 400); }
    return this.rt;
  },
  // у контакта из телефонной книги номер не равен номеру страницы
  screen(p) { const s = this.state(), x = s && s.peers && s.peers.get(p); if (x && x.kind === 'Contact') return x.userId ? 'id' + x.userId : ''; return x && x.screenName || (p < 0 ? 'club' + -p : 'id' + p); },
  panel(p) { const r = this.router(); r && r.push({ kind: 'PeerPanel', peerId: p, screenName: p < 2e9 ? this.screen(p) : undefined }); },
  profile(p) { const r = this.router(); r ? r.push({ kind: 'ScreenNameProxyRoute', screenName: this.screen(p) }) : W.open('/' + this.screen(p)); },
  // ВК умеет держать историю закрытых чатов и подгружать её заранее, но обычно это выключено
  warm() {
    const f0 = this.st && this.st.featureFlags;
    // при массовых изменениях ВК перезагружает страницу; с этим флагом он обновляет данные на месте. Нужен в каждой вкладке
    if (f0 && !f0.vkm_hard_state_resync) try { f0.vkm_hard_state_resync = true; } catch {}
    if (this.hot || !Cfg.v.fast) return;
    const s = this.state(), fl = s && this.st.featureFlags;
    if (!s || !fl || s.convos.size < 3) return;
    this.hot = true;
    try {
      fl.vkm_skip_history_cleanup = true;
      if (fl.vkm_history_warm_up) return;
      // без срока: иначе ВК пропускает чаты, где неделю не писали
      fl.vkm_history_warm_up = { limit: 30, timeDiffInclude: 1e15 };
      if (!fl.vkm_history_warm_up) return;
    } catch { return; }
    const top = this.rows(s).sort((a, b) => b.maj - a.maj || b.min - a.min).filter(r => r.id !== peerNow()).slice(0, 12).map(r => s.convos.get(r.id));
    if (top.length) setTimeout(() => this.st.dispatch({ type: 'MessagesHistoryWarmUp', convos: top, now: Date.now() }), 200);
  },
  // Навели на чат — историю просим сразу, к щелчку она обычно уже здесь. Команда та же, второй раз ВК не спросит: у него замок
  hint(e, ms) {
    const el = e.target.closest && e.target.closest('.ConvoListItem[data-peer-id], .vks-row'), p = el ? num(el.dataset.peerId || el.dataset.p) : 0;
    if (ms && p === this.near) return;
    this.near = p; clearTimeout(this.hintT);
    if (p) this.hintT = setTimeout(() => this.fetch(p), ms);
  },
  fetch(p) {
    const s = !this.sel && !this.run && this.hot && this.can() && this.state(), c = s && s.convos.get(p), a = c && c.history && c.history.confirmed || [];
    if (!a[0] || a[0].kind !== 'GapNode' || a.length > 6 || !this.st.featureFlags.vkm_history_warm_up || Date.now() - (this.asked.get(p) || 0) < 10000) return;
    this.asked.set(p, Date.now());
    this.st.dispatch({ type: 'MessagesHistoryWarmUp', convos: [c], now: Date.now() });
  },
  asked: new Map(), near: 0, hintT: 0,
  // Имена бесед запоминаем: в журнале они нужны и когда ВК сам чат ещё не загрузил
  learn(s) {
    // при догрузке и удалении список людей меняется постоянно, так часто его не обходим
    if (s.peers === this.known || !Store.db || Date.now() - this.knownAt < (this.sel ? 5000 : 0)) return;
    this.known = s.peers; this.knownAt = Date.now();
    const out = [];
    for (const [id, x] of s.peers) { const n = x && (x.title || x.name || `${x.firstName || ''} ${x.lastName || ''}`.trim()); if (n) out.push({ id: num(id), n, ph: this.photo(num(id)) }); }
    Store.addNames(out);
  },
  // Создатель и админы беседы, если ВК уже загрузил её участников
  admin(p, a) {
    if (p < 2e9) return false;
    const s = this.state(), c = s && s.convos.get(p), m = c && c.members;
    return !!c && (num(c.ownerId) === a || !!(m && m.adminIds instanceof Set && m.adminIds.has(a)));
  },
  can() { const s = this.state(); return !!s && typeof this.st.dispatch === 'function'; },
  unread(p) { const s = this.can() && this.state(), c = s && s.convos.get(p); return !!c && (num(c.unreadCount) > 0 || !!(num(c.peerFlags) & 1 << 20)); },
  // Действие с чатом выполняет сам ВК, тем же путём, что и пункт его меню
  act(p, userAction) {
    return new Promise(done => {
      const r = this.resets(), t0 = Date.now(), end = ok => { clearInterval(t); done(ok); };
      let lost = 0;
      const s = this.state();
      // чата или человека в хранилище нет — ВК промолчит, ждать нечего
      if (!s.convos.has(p) || s.peers && !s.peers.has(p)) return setTimeout(done, 1500, null);
      // после сброса ВК ответа уже не отдаст: null — неизвестно, вышло или нет
      const t = setInterval(() => {
        if (!lost && this.resets() !== r) lost = Date.now();
        if (lost && Date.now() - lost > 2000) end(null); else if (Date.now() - t0 > 40000) end(null);
      }, 250);
      this.st.dispatch({ type: 'UserChangedConvo', peerId: p, userAction, uiCallback: ok => end(ok !== false ? true : Date.now() - t0 > 19000 ? null : false) });
    });
  },
  choose(p) { if (this.sel) { if (p && !this.queued(p)) this.sel.add(p); this.sync(); return; } this.sel = new Set(p ? [p] : []); this.y = -1; this.sync(); this.load(Infinity); },
  // stay — вернуть список ВК на том же месте
  unchoose() { this.sel = null; this.run = null; this.every = null; this.stay = true; this.sync(); this.stay = false; },
  going: new Set(), kids: new Map(), stay: false, need: 0, loading: null, every: null, from: 0, y: -1, want: 0, knownAt: 0, back: false, hold: null, shown: [], r0: null,
  // Shift — выделить всё от прошлого щелчка до этого
  flipSel(id, range) {
    const on = !this.sel.has(id), ids = [...this.kids.keys()], a = ids.indexOf(this.from), b = ids.indexOf(id);
    const s = this.state(), fixed = p => p === Store.uid || num((s.convos.get(p) || {}).majorSortId);
    for (const p of range && a >= 0 ? ids.slice(Math.min(a, b), Math.max(a, b) + 1).filter(p => p === id || !fixed(p) && !this.queued(p)) : [id]) on ? this.sel.add(p) : this.sel.delete(p);
    this.from = id; this.sync();
  },
  // Текст ВК хранит кусками: слова, смайлы, упоминания, ссылки
  text: m => (Array.isArray(m.chunks) ? m.chunks.map(c => c.text || c.displayName || c.title || '').join('') : plain(m.text)),
  ask(e) {
    const s = this.state(), ids = [...this.sel], n = ids.length, r = e.currentTarget.getBoundingClientRect();
    if (!n) return;
    this.every = null;
    Tags.show(h('div', { class: 'pop', role: 'alertdialog', 'aria-label': 'Удаление чатов' },
      h('b', {}, `Удалить ${n} ${plural(n, 'чат', 'чата', 'чатов')}?`),
      h('div', { class: 'names' }, ids.map(id => h('div', {}, this.title(id)))),
      h('p', {}, 'Переписка сотрётся только у тебя. Вернуть её нельзя.', ids.some(id => id > 2e9) ? ' Из бесед ты не выйдешь.' : ''),
      h('div', { class: 'line' }, h('button', { type: 'button', class: 'btn red', onclick: () => { Tags.close(); this.wipe(ids); } }, 'Удалить'), h('button', { type: 'button', class: 'btn', onclick: () => Tags.close() }, 'Отмена'))), r.left, r.bottom + 6);
    // фокус на «Отмена»: Esc закрывает окно, Enter не удаляет по ошибке
    Tags.box.querySelector('.btn:not(.red)').focus({ preventScroll: true });
  },
  resets() { const s = this.state(); return s && s.meta ? num(s.meta.resyncCount) : 0; },
  // Очередь удаления переживает обновление страницы: оставшиеся чаты снова будут отмечены
  keep(ids) { try { ids && ids.size ? sessionStorage.setItem('vks-wipe', JSON.stringify({ u: Store.uid, t: Date.now(), ids: [...ids] })) : sessionStorage.removeItem('vks-wipe'); } catch {} },
  restore() {
    if (this.back || !Store.uid) return;
    this.back = true;
    try {
      const q = JSON.parse(sessionStorage.getItem('vks-wipe') || 'null');
      this.keep(null);
      if (!q || q.u !== Store.uid || Date.now() - q.t > 6e5 || !Array.isArray(q.ids) || !q.ids.length) return;
      this.sel = new Set(q.ids.map(num)); this.y = -1;
      setTimeout(() => { this.load(Infinity); Panel.toast(`Страница обновилась. Не удалено: ${q.ids.length}`); }, 0);
    } catch {}
  },
  // чат чистим мы сами
  mine(p) { return this.queued(p) || this.going.has(p) || !!this.gone[p]; },
  // ВК просит не частить: очередь ждёт, а если просит снова и снова — останавливаемся
  flood() { const r = this.run; if (!r) return; r.hot = Date.now(); Log.add('просит подождать'); },
  // остановили — невыполненное снова отмечено
  halt() { const r = this.run; if (!r) return; this.run = null; if (this.sel) for (const id of [...r.left]) if (!r.busy.has(id)) { this.sel.add(id); r.left.delete(id); } this.sync(); },
  queued(id) { return !!this.run && this.run.left.has(id); },
  calm(signal) {
    const run = this.run;
    Log.add('сброс отложен');
    return new Promise((go, no) => {
      const t = setInterval(() => {
        if (signal && signal.aborted) { clearInterval(t); no(new DOMException('Aborted', 'AbortError')); }
        else if (this.run !== run || Date.now() - run.last > 60000 || Date.now() - run.t > 9e5) { clearInterval(t); go(); }
      }, 100);
    });
  },
  async wipe(ids) {
    for (const id of ids) this.sel && this.sel.delete(id);
    // удаление уже идёт — добавляем в ту же очередь
    if (this.run) { for (const id of ids) if (!this.run.left.has(id)) { this.run.left.add(id); this.run.n++; } this.keep(this.run.left); this.sync(); return; }
    const busy = new Map(), run = this.run = { t: Date.now(), last: Date.now(), hot: 0, busy, i: 0, n: ids.length, left: new Set(ids) }, nap = ms => new Promise(k => setTimeout(k, ms));
    const tries = new Map();
    let bad = 0, done = 0, waits = 0, gap = 200, resets = this.resets();
    Log.add('удаление', ids.length);
    this.keep(run.left);
    const one = async id => {
      const c = this.state().convos.get(id), last = c ? this.last(c) : null, t = Date.now();
      // строка уходит сразу; не вышло — вернётся
      this.going.add(id); this.plan();
      // чата нет, хотя список загружен целиком, — он уже удалён
      const a = this.all(), ok = c ? await this.act(id, 'clear') : !(a && a.hasMore), ms = Date.now() - t;
      Log.add('удалён', ok, ms);
      // долго отвечает — ВК просит не частить
      gap = ms > 1800 ? Math.min(1500, gap + 80) : Math.max(200, gap - 10);
      run.last = Date.now();
      // ответ потерялся при сбросе: строку не возвращаем, чат проверим ещё раз
      const n = (tries.get(id) || 0) + 1;
      if (ok === null && n < 6) { tries.set(id, n); return; }
      // код ошибки приходит чуть позже отказа
      if (!ok) { await nap(80); if (run.hot >= t) { this.going.delete(id); this.plan(); return; } }
      if (ok) { done++; if (last) this.gone[id] = num(last.cmid); } else { bad++; this.sel && this.sel.add(id); }
      this.going.delete(id); run.left.delete(id); run.i++;
      if (this.run === run) this.keep(run.left);
      this.plan();
    };
    this.sync();
    while (this.run === run && run.left.size) {
      const wait = [...run.left].filter(id => !busy.has(id));
      if (!wait.length || busy.size >= 5) { await Promise.race(busy.values()); continue; }
      if (run.hot) {
        if (++waits > 3) { this.halt(); break; }
        await Promise.all(busy.values());
        for (const t = Date.now(); this.run === run && Date.now() - t < (this.pause || 30000);) { run.last = Date.now(); await nap(200); }
        run.hot = 0; gap = 1000; continue;
      }
      // после сброса сбавляем темп
      if (this.resets() !== resets) { resets = this.resets(); gap = Math.min(1500, gap * 2); this.load(Infinity); }
      const s = this.state();
      let id = wait.find(id => s.convos.has(id));
      if (id === undefined) { if (this.loading) { await nap(200); continue; } id = wait[0]; }
      busy.set(id, one(id).catch(() => { this.going.delete(id); run.left.delete(id); }).then(() => busy.delete(id)));
      await nap(gap);
    }
    await Promise.all(busy.values());
    if (this.sel) for (const id of run.left) this.sel.add(id);
    this.keep(null);
    Log.add('удаление кончилось', done, bad);
    // выбор остаётся открытым: место в списке не теряется, можно чистить дальше
    if (this.run === run) this.run = null;
    for (const id of ids) this.going.delete(id);
    this.sync();
    Panel.toast(`Удалено: ${done}` + (waits > 3 ? '. ВК просит подождать, остальные отмечены' : '') + (bad ? `, не получилось: ${bad}` : ''));
  },
  async until(f, ms) { for (const t = Date.now(); Date.now() - t < ms;) { if (f()) return true; await new Promise(k => setTimeout(k, 60)); } return f(); },
  // Чаты догружает сам ВК своей же командой, по 20 за раз
  all() { const s = this.state(), o = s && s.organisers; return o && o.filters && o.filters.all || null; },
  load(n) {
    this.need = Math.max(this.need, n);
    if (this.loading || !this.can()) return;
    if (!this.all()) { this.pull(n > 200 ? 200 : n); return; }
    const go = async () => {
      for (let miss = 0; this.need > 0 && miss < 3 && (this.sel || this.f || Cfg.v.sort);) {
        const s = this.state(), a = this.all(), was = s.convos.size, r = this.resets(), edge = a && JSON.stringify(a.boundaries);
        if (!a || !a.hasMore) break;
        this.st.dispatch({ type: 'MoreIMItemsNeeded', organiser: { kind: 'filters', filter: 'all' } });
        const ok = await this.until(() => { const b = this.all(); return !b || !b.hasMore || this.state().convos.size > was || this.resets() !== r || JSON.stringify(b.boundaries) !== edge; }, 6000);
        if (ok) { miss = 0; this.need--; } else miss++;
        await new Promise(k => setTimeout(k, 100));
      }
    };
    this.loading = go().catch(e => console.warn('[VERDICT ВК]', e)).then(() => { this.loading = null; this.need = 0; this.plan(); });
  },
  last(v) { const ns = v.history && v.history.confirmed || []; for (let i = ns.length - 1; i >= 0; i--) if (ns[i].kind === 'Node') return ns[i].item; return null; },
  title(p) {
    if (p === Store.uid) return 'Избранное';
    const s = this.state(), x = s && s.peers && s.peers.get(p);
    return x && (x.title || x.name || `${x.firstName || ''} ${x.lastName || ''}`.trim()) || Store.name(p);
  },
  photo(p) { const s = this.state(), x = s && s.peers && s.peers.get(p), f = x && x.photo || {}; return safeUrl(f.photo100) || safeUrl(f.photo200) || safeUrl(f.photo50) || Store.photo(p); },
  rows(s) {
    const out = [];
    for (const v of s.convos.values()) {
      const k = KINDS[v.kind], id = num(v.peerId), fl = num(v.peerFlags);
      if (!k || !id || v.spaceId || fl & 1 << 23 || this.going.has(id)) continue;
      const m = this.last(v);
      if (!m || num(m.cmid) <= num(this.gone[id])) continue;
      out.push({ id, k, m, un: num(v.unreadCount), mk: !!(fl & 1 << 20), maj: num(v.majorSortId), min: num(v.minorSortId), n: this.title(id), tag: Tags.of(id), wait: k !== 'club' && m.kind === 'Normal' && !m.isOut && id !== Store.uid });
    }
    return out;
  },
  pick(rows) {
    const f = this.f, s = Cfg.v.sort;
    const is = r => (!f ? true : f === 'new' ? r.un || r.mk : f === 'wait' ? r.wait && r.k === 'user' : f.startsWith('t:') ? r.tag && r.tag.n === f.slice(2) : r.k === f);
    const vk = (a, b) => b.maj - a.maj || b.min - a.min || num(b.m.sentAt) - num(a.m.sentAt), nm = (a, b) => a.n.localeCompare(b.n, 'ru');
    const by = { new: r => (r.un || r.mk ? 0 : 1), wait: r => (r.wait && r.k === 'user' ? 0 : 1) }[s];
    return rows.filter(is).sort(s === 'name' ? nm : s === 'old' ? (a, b) => num(a.m.sentAt) - num(b.m.sentAt) : s === 'tag' ? (a, b) => (a.tag ? 0 : 1) - (b.tag ? 0 : 1) || (a.tag && b.tag ? a.tag.n.localeCompare(b.tag.n, 'ru') : 0) || vk(a, b) : by ? (a, b) => by(a) - by(b) || vk(a, b) : vk);
  },
  sync() {
    const el = D.querySelector('.ConvoList'), items = el && el.querySelector(':scope > .ConvoList__items, .ConvoList__items'), s = items && this.state();
    if (s) { this.warm(); this.learn(s); this.restore(); }
    // в поиске, архиве каналов и свёрнутом списке нам делать нечего
    const ok = s && items.querySelector('.ConvoList__organiserSection') && !el.classList.contains('ConvoList--collapsed');
    if (!ok) { this.off(); if (this.bar) this.bar.remove(); return; }
    const words = [...FILTERS, ...Tags.used().map(n => ['t:' + n, n])], sel = this.sel, run = this.run;
    if (!words.some(w => w[0] === this.f)) this.f = '';
    const own = sel || this.f || Cfg.v.sort, all = own ? this.rows(s) : [], r1 = this.resets();
    // ВК сбросил чаты и грузит их заново: пока не догрузит, показываем прежние строки, чтобы список не прыгал
    if (this.r0 !== null && r1 !== this.r0) { Log.add('сброс списка', s.convos.size); if (own) { this.hold = this.shown; this.load(Infinity); } }
    this.r0 = r1;
    if (this.hold && this.loading) all.push(...this.hold.filter(r => !s.convos.has(r.id) && !this.going.has(r.id) && !(num(r.m.cmid) <= num(this.gone[r.id])))); else this.hold = null;
    this.shown = all;
    const rows = this.pick(all), can = sel ? rows.filter(r => !r.maj && r.id !== Store.uid && !this.queued(r.id)) : [];
    // «Все» нажали до конца загрузки: отмечаем и те, что догрузились
    if (sel && this.every) { for (const r of can) if (!this.every.has(r.id)) { this.every.add(r.id); sel.add(r.id); } if (!this.loading) this.every = null; }
    const full = !!can.length && can.every(r => sel.has(r.id));
    const bs = JSON.stringify([words, Cfg.v.tags, this.can()]);
    if (!this.bar || this.bar._s !== bs || !this.bar.nextSibling || ![items, this.box].includes(this.bar.nextSibling)) {
      const bar = h('div', { class: 'vks-lb' },
        h('div', { class: 'vks-words' }, words.map(([k, n]) => h('button', { type: 'button', 'data-k': k, css: k.startsWith('t:') ? { color: `color-mix(in srgb, ${Cfg.v.tags[n]} 65%, var(--vkui--color_text_primary))` } : {}, onclick: () => { this.f = this.f === k ? '' : k; this.every = null; this.top = true; this.sync(); } }, n))),
        this.can() ? h('button', { type: 'button', class: 'vks-sort vks-sel', title: 'Выбрать чаты', 'aria-label': 'Выбрать чаты', onclick: () => (this.sel ? this.unchoose() : this.choose()) }, icon('check', 18)) : null,
        h('label', { class: 'vks-sort vks-ord', title: 'Порядок чатов' }, icon('sort', 18), h('select', { 'aria-label': 'Порядок чатов', onchange: e => { this.top = true; Cfg.set({ sort: e.target.value }); } }, SORTS.map(([k, n]) => h('option', { value: k }, n)))));
      bar._s = bs;
      if (this.bar) { const t = this.bar.querySelector('.vks-pick:not([data-bye])'); if (t) bar.append(t); this.bar.remove(); }
      (this.box && this.box.isConnected ? this.box : items).before(this.bar = bar);
    }
    const see = new Set(rows.map(r => r.id));
    this.tools(sel, run, full, sel ? [...sel].filter(id => s.convos.has(id) && !see.has(id)).length : 0);
    if (!this.f && !Cfg.v.sort && !sel) { this.off(); return; }
    const now = peerNow();
    const say = r => { const m = r.m, w = r.k === 'chat' && !m.isOut && m.authorId ? this.title(num(m.authorId)).split(' ')[0] : m.isOut ? 'Вы' : ''; return m.kind !== 'Normal' ? ['', ''] : [w, (Array.from(this.text(m).replace(/\s+/g, ' ')).slice(0, 120).join('') || 'Вложение')]; };
    const sig = JSON.stringify(rows.map(r => [r.id, r.n, r.un, r.mk, r.m.cmid, r.m.updatedAt, say(r), r.tag, r.id === now, !!sel && sel.has(r.id), this.queued(r.id)]).concat([[!!sel]]));
    let from = -1;
    if (!this.box || !this.box.isConnected) {
      this.off();
      // выбор чатов открывается на том же месте списка
      const w = items.querySelector('.ConvoList__itemsWrapper'); from = sel && this.y >= 0 ? this.y : sel && !this.f && !Cfg.v.sort && w ? w.scrollTop : 0; this.want = sel ? from : 0;
      this.kids = new Map();
      items.before(this.box = h('div', { class: 'vks-ml', onscroll: () => { const b = this.box; if (!b) return; if (!this.want) this.y = b.scrollTop; if (b.scrollTop + b.clientHeight > b.scrollHeight - 600) this.load(1); }, onwheel: () => { this.want = 0; } }));
      items.classList.contains('ConvoList__items') && (el.dataset.vksOwn = '1');
      this.el = el;
      this.deep = '';
      this.top = false; move(this.box, [{ opacity: 0 }, { opacity: 1 }]);
    } else if (sig === this.sig && this.deep === Cfg.v.sort) return;
    this.sig = sig;
    // чтобы старые чаты и правда были старыми, нужен весь список
    if (this.deep !== Cfg.v.sort) { this.deep = Cfg.v.sort; this.load(Cfg.v.sort === 'old' ? Infinity : 6); }
    const fade = this.top;
    this.top = false;
    this.draw(rows, say, now, fade);
    // возвращаемся на прежнее место, как только хватит строк
    if (this.want > 0) { this.box.scrollTop = this.want; if (this.box.scrollTop >= this.want - 2 || !this.loading) this.want = 0; }
    else if (from >= 0) this.box.scrollTop = from;
    if (fade) { this.box.scrollTop = 0; move(this.box, [{ opacity: 0 }, { opacity: 1 }]); }
  },
  // Полоса живёт постоянно, меняются только отметки — иначе плавно не сделать
  tools(sel, run, full, hid) {
    const bar = this.bar, at = (el, k, v) => { if (el && el.getAttribute(k) !== v) el.setAttribute(k, v); };
    for (const b of bar.querySelectorAll('.vks-words button')) at(b, 'aria-pressed', String(b.dataset.k === this.f));
    const c = bar.querySelector('.vks-sel'), o = bar.querySelector('.vks-ord');
    if (c) { c.disabled = !!run; c.classList.toggle('vks-on', !!sel); at(c, 'aria-pressed', String(!!sel)); }
    o.classList.toggle('vks-on', !!Cfg.v.sort); o.querySelector('select').value = Cfg.v.sort;
    let t = bar.querySelector('.vks-pick:not([data-bye])');
    if (!sel) { if (t) this.bye(t); return; }
    const mode = !run ? 'sel' : sel.size ? 'more' : 'run';
    if (!t) { t = h('div', { class: 'vks-pick' }); bar.append(t); move(t, [{ height: 0, marginTop: 0, opacity: 0 }, { height: '28px', marginTop: '4px', opacity: 1 }]); }
    if (t.dataset.m !== mode) {
      const btn = (n, f, x) => h('button', { type: 'button', onclick: f, ...x }, n);
      t.dataset.m = mode;
      t.replaceChildren(h('span'), ...(run ? [mode === 'more' ? btn('', e => this.ask(e), { class: 'vks-red vks-more' }) : null, btn('Остановить', () => this.halt())].filter(Boolean) : [
        btn('Все', () => { const a = this.pick(this.rows(this.state())).filter(r => !r.maj && r.id !== Store.uid && !this.queued(r.id)), f = a.length && a.every(r => this.sel.has(r.id)); this.every = !f && this.loading ? new Set(a.map(r => r.id)) : null; for (const r of a) f ? this.sel.delete(r.id) : this.sel.add(r.id); this.sync(); }, { class: 'vks-all', title: 'Кроме закреплённых и Избранного' }),
        btn('Удалить', e => this.ask(e), { class: 'vks-red' }), btn('Отмена', () => this.unchoose(), { class: 'vks-end' })]));
    }
    const put = (el, v) => { if (el.textContent !== v) el.textContent = v; };
    put(t.firstChild, run ? (sel.size ? '' : 'Удалено ') + `${run.i} из ${run.n}` : `Выбрано ${sel.size}` + (this.loading ? `, загружено ${this.state().convos.size}…` : hid ? `, скрыто ${hid}` : ''));
    if (mode === 'more') put(t.querySelector('.vks-more'), `Удалить ещё ${sel.size}`);
    if (!run) { put(t.querySelector('.vks-all'), full ? 'Снять' : 'Все'); t.querySelector('.vks-red').disabled = !sel.size; put(t.querySelector('.vks-end'), sel.size ? 'Отмена' : 'Готово'); }
  },
  bye(el) {
    const o = getComputedStyle(el).opacity, m = getComputedStyle(el).marginTop;
    el.dataset.bye = '';
    move(el, [{ height: el.offsetHeight + 'px', marginTop: m, opacity: o }, { height: 0, marginTop: 0, opacity: 0 }], 200).then(() => el.remove());
  },
  row(r) {
    return h('a', { class: 'vks-row', href: this.href(r.id), 'data-p': String(r.id), onclick: e => {
      // второй щелчок по кнопке закрывшегося окна
      if (e.detail > 1 && Date.now() - Tags.shut < 500) { e.preventDefault(); return; }
      if (this.sel) { e.preventDefault(); if (!this.queued(r.id)) this.flipSel(r.id, e.shiftKey); return; }
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); this.open(r.id);
    } });
  },
  // Строки не пересоздаём: новые проявляются, ушедшие сворачиваются, остальные едут на место
  draw(rows, say, now, fade) {
    const box = this.box, kids = this.kids, first = !kids.size, y = box.scrollTop, end = y + box.clientHeight, seen = t => t < end && t + 62 > y;
    const live = new Set(rows.map(r => r.id)), was = new Map(), order = [...kids.keys()].filter(id => live.has(id)), next = rows.map(r => r.id).filter(id => kids.has(id));
    // строка встала выше прежних — им тоже ехать
    let fresh = false;
    const moved = !fade && !first && (order.some((id, i) => next[i] !== id) || rows.some(r => (kids.has(r.id) ? fresh : (fresh = true, false))));
    if (moved) for (const id of order) was.set(id, kids.get(id).offsetTop);
    for (const [id, el] of kids) if (!live.has(id)) { kids.delete(id); if (fade || !seen(el.offsetTop)) el.remove(); else this.bye(el); }
    const none = box.querySelector('.vks-none'); if (none) none.remove();
    const add = [], set = new Map();
    let cur = box.firstChild;
    for (const r of rows) {
      let el = kids.get(r.id);
      if (!el) { el = this.row(r); add.push(el); }
      set.set(r.id, el); this.fill(el, r, say(r), now);
      while (cur && 'bye' in cur.dataset) cur = cur.nextSibling;
      if (cur === el) cur = cur.nextSibling; else box.insertBefore(el, cur);
    }
    this.kids = set;
    if (!rows.length) box.append(h('p', { class: 'vks-none' }, 'Таких чатов нет'));
    if (first || fade) return;
    if (moved) for (const [id, t] of was) { const el = set.get(id), n = el.offsetTop; if (n !== t && (seen(n) || seen(t))) move(el, [{ transform: `translateY(${Math.max(-600, Math.min(600, t - n))}px)` }, { transform: 'none' }], 220); }
    for (const el of add.slice(0, 60)) if (seen(el.offsetTop)) move(el, [{ opacity: 0 }, { opacity: 1 }], 220);
  },
  fill(el, r, text, now) {
    const sel = this.sel, at = (k, v) => { if (el.getAttribute(k) !== v) v === null ? el.removeAttribute(k) : el.setAttribute(k, v); };
    at('aria-current', r.id === now ? 'true' : null); const q = this.queued(r.id); at('data-q', q ? '' : null); at('aria-checked', sel ? String(q || sel.has(r.id)) : null); at('role', sel ? 'checkbox' : null);
    const ph = this.photo(r.id), t = num(r.m.sentAt), time = t ? sameDay(t, Date.now()) ? hm(t) : dm(t) : '', sig = JSON.stringify([r.n, r.un, r.mk, text, time, r.tag, ph]);
    if (el._s === sig) return;
    el._s = sig;
    const letter = () => h('span', { class: 'vks-av BasicAvatar__noImg BasicAvatar__noImg--color-' + Math.abs(r.id % 6) }, (Array.from(r.n)[0] || '').toUpperCase());
    // картинку оставляем прежнюю, иначе она мигнёт
    const av = ph && el._ph === ph && el.firstChild ? el.firstChild : ph ? h('img', { class: 'vks-av', src: ph, alt: '', loading: 'lazy', onerror() { this.replaceWith(letter()); } }) : letter();
    el._ph = ph;
    const nm = h('span', { class: 'vks-nm' }, h('span', {}, r.n));
    if (r.tag) Tags.put(nm, r.id);
    const rest = [h('span', { class: 'vks-l1' }, nm, time ? h('time', {}, time) : null), h('span', { class: 'vks-l2' }, h('span', {}, text[0] ? [h('span', { class: text[0] === 'Вы' ? '' : 'vks-who' }, text[0]), ': '] : null, h('span', { class: 'vks-say' }, text[1])), r.un || r.mk ? h('i', {}, r.un ? String(r.un) : '') : null)];
    if (av === el.firstChild) { while (av.nextSibling) av.nextSibling.remove(); el.append(...rest); } else el.replaceChildren(av, ...rest);
  },
  off() {
    clearTimeout(this.pullT); this.pullT = 0;
    const y = this.box && this.stay ? this.box.scrollTop : 0;
    if (this.box) { this.box.remove(); this.box = null; this.sig = ''; this.kids = new Map(); }
    if (this.el) { delete this.el.dataset.vksOwn; const w = this.el.querySelector('.ConvoList__itemsWrapper'); if (w) w.scrollTop = y; move(this.el.querySelector('.ConvoList__items'), [{ opacity: 0 }, { opacity: 1 }]); this.el = null; }
  },
  // Остальные чаты догружает сам ВК, когда его список (он под нашим) доходит до низа
  pull(left, miss = 0) {
    if (left > 9) { clearTimeout(this.pullT); this.pullT = 0; }
    if (this.pullT || !this.box) return;
    const w = this.el.querySelector('.ConvoList__itemsWrapper'), s = this.state(), was = s.convos.size;
    if (!w) return;
    w.scrollTop = 0; w.scrollTop = w.scrollHeight;
    this.pullT = setTimeout(() => { this.pullT = 0; const more = this.state().convos.size > was; if (left > 1 && (more || miss < 2)) this.pull(left - 1, more ? 0 : miss + 1); }, 900);
  },
  href: p => (location.host === 'web.vk.me' ? '' : '/im') + '/convo/' + p,
  open(p, cmid) {
    const r = this.router();
    if (r) { r.push({ kind: 'ConvoRoute', peerId: p, entrypoint: 'unknown', ...(cmid ? { cmid } : {}) }); setTimeout(() => this.plan(), 60); return; }
    const it = D.querySelector('.ConvoList__item'), go = it && climb(it, x => typeof x.handleConvoClick === 'function' && x.handleConvoClick);
    if (!go) { location.href = this.href(p) + (cmid ? '?cmid=' + cmid : ''); return; }
    go(p, false);
    setTimeout(() => this.plan(), 60);
  },
};
const LIST_CSS = `
[data-vks-tag]::after { content: attr(data-vks-tag); display: inline-block; flex: 0 0 auto; margin-left: 6px; padding: 0 5px; border-radius: 4px; font: 500 11px/14px var(--vkui--font_family_base, sans-serif); white-space: nowrap; vertical-align: -3px;
  color: color-mix(in srgb, var(--vks-tc) 78%, var(--vkui--color_text_primary, #e1e3e6)); background: color-mix(in srgb, var(--vks-tc) 18%, transparent); }
[data-vks-tag]::after { max-width: 96px; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; }
.ConvoHeader__title[data-vks-held]::before { content: 'прочтение скрыто'; order: 9; flex: none; margin-left: 8px; font: 400 12px/16px var(--vkui--font_family_base, sans-serif); color: var(--vkui--color_text_secondary); }
[data-vks-adm]::before { content: '★'; margin-right: 4px; font: 11px/1 system-ui, sans-serif; }
.vks-mi { color: var(--vkui--color_text_primary); } .vks-mi .vks-tg { margin-left: auto; }
.vks-mi[aria-checked] .ActionsMenuAction__title { flex: none; } .vks-mi[aria-checked="true"] .ActionsMenuAction__icon { color: var(--vkui--color_icon_accent); }
.vks-mi .ActionsMenuAction__icon { color: var(--vkui--color_icon_secondary); }
.ConvoList[data-vks-own] { position: relative; }
.ConvoList[data-vks-own] .ConvoList__items { position: absolute; inset: 0; visibility: hidden; opacity: 0; pointer-events: none; }
.vks-lb { flex: none; display: flex; flex-wrap: wrap; align-items: flex-start; gap: 0 4px; padding: 2px 12px 4px 20px; font: 13px/18px var(--vkui--font_family_base, sans-serif); }
.vks-words { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 0 14px; max-height: 112px; overflow: hidden auto; scrollbar-width: thin; scrollbar-color: var(--vkui--color_icon_tertiary) transparent; }
.vks-tpl svg { display: block; }
.vks-words button { flex: none; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 5px 0; border: 0; background: none; font: inherit; cursor: pointer; color: var(--vkui--color_text_secondary); }
.vks-words button:hover { color: var(--vkui--color_text_primary); }
.vks-words button[aria-pressed="true"] { color: var(--vkui--color_text_primary); box-shadow: inset 0 -2px 0 currentColor; }
.vks-words button:focus-visible { outline: 2px solid var(--vkui--color_stroke_accent); outline-offset: -2px; }
button.vks-sort { padding: 0; border: 0; background: none; cursor: pointer; }
.vks-words button, .vks-pick button, .vks-sort { transition: color .15s, background-color .15s, box-shadow .15s, opacity .15s; }
.vks-pick { flex: 1 0 100%; margin-top: 4px; overflow: hidden; display: flex; gap: 14px; align-items: center; } .vks-pick span { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: var(--vkui--color_text_primary); }
.vks-pick button { padding: 5px 0; border: 0; background: none; font: inherit; cursor: pointer; color: var(--vkui--color_text_secondary); } .vks-pick button:hover { color: var(--vkui--color_text_primary); } .vks-pick .vks-red { color: #e5736b; } [scheme="vkcom_light"] .vks-pick .vks-red, [scheme="bright_light"] .vks-pick .vks-red { color: #b32d36; } .vks-pick button:disabled { opacity: .45; cursor: default; }
.vks-row[aria-checked] { position: relative; user-select: none; } .vks-row[aria-checked]::before { content: ''; position: absolute; left: 44px; top: 37px; width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: 2px solid var(--vkui--color_icon_secondary); background: var(--vkui--color_background_content); transition: border .15s, background-color .15s, opacity .18s, scale .18s; }
@starting-style { .vks-row[aria-checked]::before { opacity: 0; scale: .5; } }
.vks-row[aria-checked="true"] { background: var(--vkui--color_transparent--active); } .vks-row[aria-checked="true"]::before { color: var(--vkui--color_background_accent); border-color: currentColor; background: currentColor; }
.vks-sort { position: relative; flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 6px; color: var(--vkui--color_icon_secondary); }
.vks-sort:hover { background: var(--vkui--color_transparent--hover); } .vks-sort.vks-on { color: var(--vkui--color_icon_accent); } .vks-sort:focus-within { outline: 2px solid var(--vkui--color_stroke_accent); }
.vks-sort select { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; } .vks-sort option { color: #111; background: #fff; }
.vks-ml { flex: 1 1 0; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 1px 8px 52px; scrollbar-width: thin; scrollbar-color: var(--vkui--color_icon_tertiary) transparent; }
.vks-row { display: grid; grid-template: 'a h' 20px 'a m' 20px / 48px minmax(0, 1fr); column-gap: 12px; align-content: center; height: 62px; box-sizing: border-box; padding: 0 12px; border-radius: 8px; color: var(--vkui--color_text_primary); text-decoration: none !important; font: 13px/20px var(--vkui--font_family_base, sans-serif); }
.vks-row { transition: background-color .15s; content-visibility: auto; contain-intrinsic-size: auto 62px; } .vks-row[data-q] { opacity: .5; } .vks-row[data-bye], .vks-pick[data-bye] { overflow: hidden; pointer-events: none; }
.vks-row:hover { background: var(--vkui--color_transparent--hover); } .vks-row[aria-current]:not([aria-checked="false"]) { background: var(--vkui--color_transparent--active); } .vks-row:focus-visible { outline: 2px solid var(--vkui--color_stroke_accent); outline-offset: -2px; }
.vks-av { grid-area: a; align-self: center; width: 48px; height: 48px; border-radius: 50%; object-fit: cover; display: grid; place-items: center; font: 500 18px/1 var(--vkui--font_family_base, sans-serif); color: #fff; }
.vks-l1, .vks-l2 { display: flex; align-items: center; gap: 8px; min-width: 0; } .vks-l1 { grid-area: h; } .vks-l2 { grid-area: m; color: var(--vkui--color_text_secondary); }
.vks-nm { flex: 1; min-width: 0; display: flex; align-items: center; font-weight: 500; } .vks-nm > span, .vks-l2 > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .vks-l2 > span { flex: 1; }
.vks-nm > span { flex: 0 1 auto; } .vks-nm [data-vks-tag]::after, .vks-nm[data-vks-tag]::after { flex: 0 1 auto; min-width: 24px; max-width: 72px; }
.vks-sort:disabled { opacity: .45; cursor: default; }
.vks-l1 time { font-size: 12px; color: var(--vkui--color_text_tertiary); }
.vks-l2 i { flex: none; min-width: 18px; height: 18px; box-sizing: border-box; padding: 0 5px; border-radius: 9px; font: 500 12px/18px var(--vkui--font_family_base, sans-serif); text-align: center; color: var(--vkui--color_text_contrast_themed, #fff); background: var(--vkui--color_background_accent_themed); }
.vks-none { margin: 40px 0; text-align: center; color: var(--vkui--color_text_secondary); font: 13px/18px var(--vkui--font_family_base, sans-serif); }
`;

// ───── шаблоны и звонки ─────
// Шаблоны: кнопка у поля ввода. Текст вставляем как обычную вставку — её обрабатывает сам ВК
const Tpl = {
  sync() {
    for (const pan of D.querySelectorAll('.ConvoComposer__inputPanel')) {
      const has = pan.querySelector(':scope > .vks-tpl'), wrap = pan.querySelector(':scope > .ConvoComposer__inputWrapper');
      if (!Cfg.v.tplOn || !wrap) { if (has) has.remove(); continue; }
      if (has) continue;
      wrap.before(h('button', { type: 'button', class: 'ConvoComposer__button vks-tpl', title: 'Шаблоны', 'aria-label': 'Шаблоны', onclick: e => (Tags.box && Tags.by === e.currentTarget ? Tags.close() : this.show(e.currentTarget)) }, icon('tpl', 22)));
    }
  },
  field: b => b.parentNode.querySelector('.ComposerInput__input[contenteditable="true"]'),
  show(b, draft) {
    const el = this.field(b), all = Cfg.v.tpl;
    const set = (v, d) => { Cfg.set({ tpl: v }); Tags.close(true); this.show(b, d); };
    const now = el ? el.innerText.trim() : '';
    const inp = h('textarea', { class: 'inp', rows: 2, maxlength: '4000', placeholder: 'Новый шаблон', 'aria-label': 'Новый шаблон', onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); add(); } } });
    inp.value = draft ?? (all.includes(now) ? '' : now);
    const add = () => { const s = inp.value.trim(); if (s) set([...all.filter(x => x !== s), s], ''); };
    Tags.show(h('div', { class: 'pop tpl', role: 'dialog', 'aria-label': 'Шаблоны' },
      all.length ? h('div', { class: 'tpls' }, all.map(s => h('div', {}, h('button', { type: 'button', title: s, onclick: () => { Tags.close(); this.insert(el, s); } }, s.replace(/\s+/g, ' ')),
        h('button', { type: 'button', class: 'ic sm', title: 'Удалить', 'aria-label': 'Удалить шаблон', onclick: () => set(all.filter(x => x !== s), inp.value) }, icon('x', 12))))) : null,
      inp, h('div', { class: 'line' }, h('button', { type: 'button', class: 'btn', onclick: add }, 'Добавить'))), 0, 0, b);
    // список поменялся в открытом окне — второй раз оно не выезжает
    if (draft != null) Tags.box.style.animation = 'none';
    const r = b.getBoundingClientRect(), box = Tags.box, q = box.getBoundingClientRect();
    box.style.left = Math.max(8, Math.min(r.left, innerWidth - q.width - 8)) + 'px';
    box.style.top = Math.max(8, r.top - box.offsetHeight - 8) + 'px';
    (draft == null && box.querySelector('.tpls button') || inp).focus({ preventScroll: true });
  },
  insert(el, s) {
    if (!el || !el.isConnected) return;
    el.focus();
    const sel = D.getSelection();
    if (!sel.rangeCount || !el.contains(sel.getRangeAt(0).commonAncestorContainer)) { sel.selectAllChildren(el); sel.collapseToEnd(); }
    const dt = new DataTransfer();
    dt.setData('text/plain', s);
    // Firefox не знает clipboardData в новом событии, ему нужны data и dataType
    if (el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, data: s, dataType: 'text/plain', bubbles: true, cancelable: true }))) D.execCommand('insertText', false, s);
  },
};

// Звонок: ВК звонит через одну функцию, перед ней спрашиваем
const Call = {
  at: null, on: null,
  start() { D.addEventListener('pointerdown', e => { this.at = [e.clientX, e.clientY]; }, true); },
  sync() {
    if (this.on) return;
    const el = D.querySelector('.ConvoList');
    const c = this.on = el && climb(el, p => p.value && p.value.router && p.value.calls && typeof p.value.calls.callPeer === 'function' && p.value.calls, 400);
    if (!c) return;
    const go = c.callPeer;
    c.callPeer = (...a) => (Cfg.v.askCall ? this.ask(num(a[0]), a[2], () => go.apply(c, a)) : go.apply(c, a));
  },
  ask(p, video, go) {
    Tags.show(h('div', { class: 'pop', role: 'alertdialog', 'aria-label': 'Звонок' }, h('b', { class: 'nm' }, List.title(p)),
      h('div', { class: 'line' }, h('button', { type: 'button', class: 'btn main', onclick: () => { Tags.close(); go(); } }, video ? 'Позвонить с видео' : 'Позвонить'), h('button', { type: 'button', class: 'btn', onclick: () => Tags.close() }, 'Отмена'))), ...(this.at || [innerWidth / 2 - 132, innerHeight / 3]));
    Tags.box.querySelector('.btn:not(.main)').focus({ preventScroll: true });
  },
};

// ───── размытие личного ─────
// Каждую часть включают отдельно. Аватарка остаётся ровным кругом: размывается то, что внутри, а у букв прячется сама буква
const Veil = {
  rec: null,
  parts: {
    vName: '.ConvoTitle__title, .ConvoTitle__author, .ConvoMessageHeader__authorLink, .ConvoMessage__authorName, .ConvoStack__authorLink, .ConvoStack__author, .ConvoListItem__author, .Reply__author, .ConvoPinnedMessage__authorLink, .ForwardedMessageNew__userName, .ForwardedMessage__link, .ServiceMessage__link, .ServiceMessage__highlight, .ConvoProfile__name, .ConvoProfileName__name, .ConvoProfileMembers__memberName, .FCConvoHeader__title, .FCThumb__title, .SearchResult__title, .SearchMessageResult__title, .SearchMessageResult__author, .SearchAllTab__importantUserName, .SearchConvoTab__importantUserName, .MentionSuggestion__name, .PeersList__rowItemTitle, .IncomingCallHeader__title, .vks-nm > span, .vks-who, .vks-wr .vks-who, .vks-top b, .vks-quote b, .lnk.chat, .names div, .pop .nm',
    vText: '.MessageText, .ConvoPinnedMessage__text, .MultiplePinsItem__text, .Reply__content, .SearchMessageResult__text, .vks-text, .vks-quote span',
    vList: '.ConvoListItem__text, .ConvoListItem__message:not(:has(.ConvoListItem__text)), .vks-say',
    vAtt: 'article [class*="__attachments"], article [class*="__mediaAttachments"], article [class$="__sticker"], article [class*="__videoMessage"], .vks-atts',
  },
  near: '.ConvoListItem, .vks-row, .vks-wr, .ConvoHeader__info, .ConvoHistory__messageBlock, .ConvoPinnedMessage, .MultiplePinsItem, .SearchResult, .SearchMessageResult, .ConvoProfileMembers__member, .PeersList__rowItem, .FCThumb, .MentionSuggestion, .row',
  css() {
    const c = Cfg.v, P = this.parts, on = Object.keys(P).filter(k => c[k]), b = Math.max(3, Math.min(20, num(c.vPow) || 6)), out = [];
    if (!c.veil) return '';
    const t = still.matches ? '' : 'transition: filter .2s, color .2s, scale .2s, clip-path .2s;', all = on.map(k => P[k]).join(', ');
    // внутри размытого второй раз не размываем
    const put = (s, r) => out.push(`:is(${s})${all ? `:not(:is(${all}) *)` : ''} { ${r} ${t} }`);
    for (const k of on) put(P[k], k === 'vAtt' ? `filter: blur(${b * 3}px); clip-path: inset(0 round 10px);` : `filter: blur(${b * .8}px);`);
    if (c.vAva) {
      // увеличиваем и берём середину: по краям размытое светлеет до прозрачного
      const z = 1 + b / 12, cut = k => (c.ava ? `inset(${50 - 50 / k}% round ${c.ava === 'soft' ? 28 / k : 0}%)` : `circle(${50 / k}%)`);
      put('.BasicAvatar__img', `filter: blur(${b}px); scale: ${z};`);
      put('img.vks-av, img.ava', `filter: blur(${b}px); border-radius: 0 !important; scale: ${z}; clip-path: ${cut(z)};`);
      put('.UsersStack image, .UsersStack img', `filter: blur(${b * .7}px);`);
      put('.BasicAvatar__noImg, span.vks-av, span.ava', 'color: transparent !important;');
    }
    // заголовок обрезал бы размытие по прямой
    if (c.vName) out.push('.ConvoTitle--singleLine { overflow: visible; }');
    if (c.vHover) {
      const any = [all, c.vAva ? '.BasicAvatar__img, img.vks-av, img.ava, .UsersStack image, .UsersStack img' : ''].filter(Boolean).join(', '), n = ':not(#vks):not(#vks)';
      if (any) out.push(`:is(${any}):hover${n}, :is(${this.near}):hover :is(${any})${n} { filter: none; scale: 1; }`);
      if (c.vAva) out.push(`:is(img.vks-av, img.ava):hover${n}, :is(${this.near}):hover :is(img.vks-av, img.ava)${n} { clip-path: ${c.ava ? `inset(0% round ${c.ava === 'soft' ? 28 : 0}%)` : 'circle(50%)'}; }`);
      if (c.vAva) out.push(`:is(${this.near}):hover :is(.BasicAvatar__noImg, span.vks-av, span.ava)${n} { color: #fff !important; }`);
    }
    return out.join('\n');
  },
  start() { W.addEventListener('keydown', e => this.key(e), true); },
  // Сочетание — по месту клавиши, а не по букве: раскладка не важна
  combo(e) {
    if (/^(Control|Alt|Shift|Meta|OS)/.test(e.code) || !e.code) return '';
    const n = e.code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ').replace(/^Arrow/, '');
    return [e.ctrlKey && 'Ctrl', e.altKey && 'Alt', e.shiftKey && 'Shift', e.metaKey && 'Win', n].filter(Boolean).join(' + ');
  },
  // своё у панели и то, без чего в браузере никак
  taken: k => /^(Alt \+ V|Ctrl \+ [ACFLNRTVWXZ]|Ctrl \+ Shift \+ [CINPRTWZ]|Alt \+ F4|(Ctrl \+ )?F5|F1[12])$/.test(k),
  key(e) {
    if (this.rec) {
      const done = this.rec;
      if (e.code === 'Tab') return done();
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.code === 'Escape') return done();
      const k = this.combo(e);
      if (!k || e.repeat) return;
      if (!e.ctrlKey && !e.altKey && !e.metaKey && !/^(Shift \+ )?F\d+$/.test(k)) return Panel.toast('Нужно с Ctrl, Alt или F-клавишей');
      if (this.taken(k)) return Panel.toast(k + ' уже занято');
      return done(k);
    }
    if (!Cfg.v.vKey || this.combo(e) !== Cfg.v.vKey) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    Cfg.set({ veil: !Cfg.v.veil });
    if (Panel.shown && Panel.tab === 'set') Panel.redo();
  },
};

// ───── клавиши при правке ─────
// Когда курсор не в поле, ВК по Esc закрывает чат, а стрелками и Enter уводит в другой. Во время правки это теряет набранное
const Keys = {
  last: '', at: 0, off: 0,
  start() {
    W.addEventListener('keydown', e => this.key(e), true);
    D.addEventListener('pointerdown', e => this.mark('мышь ' + (String(e.target.className && e.target.className.baseVal === undefined ? e.target.className : '').match(/[A-Za-z]+__[A-Za-z]+/) || [e.target.nodeName])[0]), { passive: true, capture: true });
    W.addEventListener('click', e => this.photo(e), { passive: true, capture: true });
  },
  // что лежит поверх середины окна: просмотр фото, окно ВК или сама переписка
  top() { const e = D.elementFromPoint(innerWidth / 2, innerHeight / 2); return e ? `${e.nodeName} ${e.id} ${String(e.getAttribute('class') || '').slice(0, 60)}`.trim() : ''; },
  // открылось ли фото после щелчка — для отчёта
  photo(e) {
    const a = e.target.closest && e.target.closest('.AttachPhotos__link, .ConvoAttachesPhotos__link, [data-testid="vkme_photo_attachment"]');
    if (!a) return;
    const was = this.top(), url = location.href;
    setTimeout(() => Log.add('щелчок по фото', { отменён: e.defaultPrevented, адрес: location.href === url ? 'тот же' : 'сменился', было: was, стало: this.top() }), 2500);
  },
  // поле закрыто окном или просмотром фото — клавиши не наши
  covered(f) { const r = f.getBoundingClientRect(), e = r.width && D.elementFromPoint(r.left + Math.min(r.width / 2, 40), r.top + Math.min(r.height / 2, 10)); return !e || !f.parentElement.contains(e); },
  mark(s) { this.last = s + (D.querySelector('.ConvoComposer__editing') ? ', правка' : ''); this.at = Date.now(); },
  // для отчёта: что нажали перед сменой чата
  why() { return this.last ? `${this.last}, ${((Date.now() - this.at) / 1000).toFixed(1)} с назад` : ''; },
  key(e) {
    const k = e.key;
    if (!['Escape', 'ArrowUp', 'ArrowDown', 'Enter'].includes(k)) { if (this.last !== 'набор') this.mark('набор'); this.at = Date.now(); return; }
    if (!e.isTrusted) return;
    const ed = D.querySelector('.ConvoComposer__editing'), f = D.querySelector('.ConvoComposer .ComposerInput__input[contenteditable="true"], .ConvoMain .ComposerInput__input[contenteditable="true"]'), out = e.target === D.body || e.target === D.documentElement;
    this.mark(k + (out ? ' мимо поля' : ''));
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || e.isComposing || !f || Tags.box || List.sel || this.covered(f) || D.querySelector('.ConvoMain [role="menu"], .MEConfig [role="menu"]')) return;
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (k === 'Escape') {
      const mine = f.contains(e.target);
      if (!out && !mine) return;
      if (ed) {
        this.off = Date.now();
        if (out) { stop(); const x = ed.querySelector('[data-testid="vkme_composer_editing_remove"]') || ed.querySelector('button'); f.focus({ preventScroll: true }); x && x.click(); }
      // правку только что отменили: второй Esc подряд закрыл бы чат
      } else if (e.repeat || Date.now() - this.off < 1200) stop();
      return;
    }
    if (!out) return;
    stop();
    f.focus({ preventScroll: true });
    if (k === 'ArrowUp' && !ed && !e.repeat) f.dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k, bubbles: true, cancelable: true }));
  },
};

// ───── список фонов ─────
// Файл собирает tools/walls.py: раздел, название, вид (v — видео Mixkit, p — фото из walls/), id, акцент, превью
const WALLS = [
  { c: 'winter', n: 'Снегопад', k: 'v', id: 8412, a: '#a9c4dc', t: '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' },
  { c: 'winter', n: 'Ельник', k: 'v', id: 9933, a: '#9fb8c4', t: 'UklGRi4fAABXRUJQVlA4ICIfAAAwbwCdASoAAZAAPpU6lEmlo6IiOxpcuLASiWlr217wHDZt8Af0XgT5S4nmF/s51C/CP/75+96fzr1AsTOvm3f/l+gRfT4MeID5fd/bQG8m7/o8m37D6hiJBk6iQQX5mXB182h9PDR7fZ6esmw59G+4F80NtDNTaejkTvDN600Ap8wI1jrAsTirDLlqLpkxaZdxUBKTBI2A7rTZCEzGeAqsgYQLmQWyXdL2zwtFDTrr7VzvYBGJJXA/8I6gcjusAB5mmTWk6Dy0LL7zfwO3U1XMaLuLkCrD/LOZyeRYbh4XD3q9mE+BLmdZvLUZslQzgjIy0h72UI3+ODaRMxUMntF8KIRCTwhUtQ8/d+7vkokuCG06WIUBnGFcFAMCIGp61g65KN4ZZ1qR2xg5Xsx6XMbAbFfe/rsh9dBZDiunZkWY0KaoZkazQ7allSKus9zPAqDQtAluXuLc7s3T1H0laoXPy6jJtd5fFltM4DkxhxI3yWQH+OfnZ9nPPkGI1WipEl7sc1e5tWrZBMugcrhCJGLokeksnKwxF63w9kuLzxSzjDmumL3Xtrbh1IaaZuHBs7kRbiTE0WTiRhxTb8cEgm5/3rEKrQeR+qQ1g3vDEqLz0qzssNYhkUD8+mEe5WIJP1DZLXeEGLt5tHDuHRpjASZ6vvaYEPNHf5yIOhKQ6KGXzf0Mg8sCYlzGH7bVQbVyzjhvU5AfuBwW/M1jPpc61sHkO9q2V2NuiiY2kYIgBPsT+sNdDDg3bMTVQRK3BspSsj/Vz0rxVGjV8Y4mIJJ6sSy1nTnl5vzrWk0UVnSeznVDuR8IFuXvo4AOoGt8p8cMD01J64rTWHFx61ugI28m69D4yfwchQKBiKBvoJ5o0+xLeZDkCyKXs9tgRB2g46T4le7VxSZP62H3ra2S3jZxxlbvmr7n2fQWuQueLNg8uMeVnJmSf3Dgu36e8u9gm0zx0FE/PlND6Ml7GM2ivJDyT8cx5mXz4fH47yNHxov+cOfRD6Sbce2HN0TbbaSnjPALMjFVTMVNvl5bHdmqTXKX8BfqzndpbF6CumebTX11Vs5jcGGBcZnEWfH4grzRO0E4axqzc5hyNvsT0VYa/BAhPGlZDPCi3GorB7FzcrKZC4W+kKAfl2vxt9IbA4XuYe3SAj1Rpxst0z61mjWf5VvodEsu07bVqfS28mzrRHuunJc/xpqAAP7sz+yU4d+1wBJQ0NHUeBQLnXb4Ow4yfnTmMXk2bhtxooKL0bVVoaqkiQfBUS91U6tXAZcrNkxdKmndW/tYtI2RzW2LlGuKBXiWKKGLCwh9tVVmgedxHZ6IDgkJtU/RW0vrEzMXWdUvCKKv18TZZfW4ohVSjw9yvazsfdxdZa1y5FzJ/IHjzl6pIQgGGGSWe+6Yz6Ss/MzRY2kOC85SLcuEQw90Yv5n5uIgrn1MoAGU7BflDqJO7Wc8iCKt3FLO2HfSw+qOdFnOY01x7Wjo44jv9nZYpl91olu8+krYu8o6HJhGt71xaGPMf7G1Z1EiFd6olV6CQRXxV42L7fdtyvbXqMBE0xu+ohPeZ98E1s5zZiyfyhDR9SzU8CUx7XZC7XsCFMGBCsfJ/eC1VCc/XK9qL3HzRT2ZRNtfsSOzkovbGeBvkNfUmCONO24gqdGpFKtvhhHXRT2+HGo/sH8frSMLgSrw3vOfm5HOHT3JmuCoDMMuVxQ7n4BXlZjbw0PJD74XulXN/k86rl8DklQ4xwerUSrmAYy+htYiRhuoxRfwWNJGFmw0V253JRqBfIsszGBsp4o0T7c1XU56uKLNS31/8PeNhSlmtY4HBw+PrbBEnX7BEWYX40XZTDTFT3dzsuwbexqzLx/lY1CJfsgaFIC5SCBGNEcjOrETKuAodokQwED5oSCQBvjUwxkSCCTVyzKwtQyM8lINZo13ApEEoNg7soXAEuzzudUj+gHGTKTjjrph02Azl9j9edJGFWz93+tPto81wb+HMpV4TVhhZKUD7vXHkSocfzkZOeFESwrY3lGy1/SywRppK0oPgU5Ys3wbCptmB/WPGo2fRsNWwOT0B7PR+IdRXHJEngq4uhybonVnajE2jNde5arlTVwU34tyHSEgMcZJbCSdCTcXowcilzfpEDE4G0PquNrxwgrd3mj3siWrcupDa4/v81IkRxoIcLa1h7Lkx7QY7SZjgQo0PE2opL6iErxOLgWrWgE+0Vigrob9D8HHEGBnSs6A67fTmup3dQcRjuzaplD0ZCBftIbs2Ot/+kDwDOt1FxTqgKBOxWGUBiZsRkxn8tY+T0C3x/xcstZ21UpPyq4xgRMGDjEFpiqyvf3Ft2kTfXbwCz3iIeZCGN64Re2wnV6eAYK8ZWKcimEr6/BTPk2StyGLG0fH9TCmJHAOFWAEqtiisH7ZdD/VRUH3dXX/bDLF013mpm/00FD9famTYM5RAwsTlAVEVYlQA2g/RmDQwwL4YZ9tQdDdeuhQHbKartm6x+Nrqa1r7s+JwQsmklOkh2FVGnB/730MefOnWQhAdIZO2ncfFJTiflf2DOm5U18Nzrr3UzcOaXnB8jpj9Pdq0rpGKdn7TdGy1tXsMiK+c8jCsswVqzqLqJtXAclaIxz75c79ZXt92sFOuBNTn454iYE7jFrTwFCuoNsQZ4syXnY8B0Cn1TlXSPa+Fpd36q1Q3c9HXA+jFpC0Q4WmbCMUYOoJ06nXWjN3pdS1HE5Ev5+5qAawG5eW3J5LGfqeMg6gxMYKId9hhL2qJeuIZa4KqM7CnaBwO1svT7hLdFttrLIF8C//IzczDEt5rSb0jWNJ6f6jQVeY3izJe3ElxV5eYRORwJEcRqNyYHuQmdN6DiQXzlMXP7pWGXVbc+K7paG/vDUHy3izms0T9WKrf0ODMqnPW00Ve1qJEQqbA7xnK4JrazNsWvhX4wb1V4eDICbzUTTqoF2YCLgId5cjxLkj2xBQiFknWShIG+FgElgY+uxfi6u9bGKEHTCvdL0JlJ9y31za5LIYKFsJ4JxhblYLMNMhpbfbJqVES9RwoqYJCaBGXD1Oa99kxmTk01TXoL6AvOyBdfgZqDBY/VglCB4U+hWEUHVTNvuRiTNXZe3eTqvDbEo0WvPG4F1O+ipAb3pWj51z8vQYVkof8il1UE1DRQ55rtdVCbvQkqnzeVdEtIsCvD5wuyFWaIJiI19IfqqHuMJRcJYYFw9o/OjBaHmKgFTdX0RaC/wiFWPjlmeHMSyeaHmLAe2HuEfa1y+R1/9KGTk3oYtqfL3OKlIEbqU5oLBuQy9TI98D7vjLjQA5YuJI/P6rx/CaMHm9qrFs74u1s+x3+Cq+QAWHoMPsiTQixI5MPriPk7oI4QcL0U3laZhkpZLFnacgXIh0M5cQ1Xszs+8GlJPHlXg1fpEmV4eQQuJSVCOZp9dfKwdqylPqFRs4SdcsqhY+H4wXaDGJlnEWiHStzX8JgYK6Xv5+fRHhu+/DalYnnBlJpULnZh1ynPmNMeDYrP8qRA2mNuoMlvzY18QVjCvSK2YyBn1L2dPgwdw3Y9Y9twqFiwaHR/ST0K800eQxkmxX5IbEP2V+cWqktiUDYbNNosEsBOyL/USPJqZjdcvhwEBViM8NC2UuD7b6CTwCVtEwS3tlxtWk6zLyXpMJkMUZg0g6aRTl+bqwhmbqaHqD3C87EXtCTGvd+2R1dFHHtotWbt8Gk13Yias0zgJh8S5ioSr7mwlaxCfz6FqnNRtop5Y/RZrHpG9H+uoxlu7gSLpCCObQw7CrulsPqcyOZMkRlsfLRT3jYbeqf0FFUT3efddkFHrKghXbVZiOBlHDdmYeSP8Wxc1aGEnosyB6XH9k67LpE6uPvDvvMy7zOHRXjNTXcKt9FiEP3niHpLVB3AZ1NilEQGaniqSwPdbh/hDQyKHXH1BjhUjGknXUmhGvVRT+b+eYReHRgSgSw2dW20kpz9CDCAfFpxReVBtZfQ2N+OAI69V9ZSqMlU5dD9M7UKSZc2txkJw19zcOe9ZzMSQiFRWawwZn3ymLOdVPDDqp43QpdmCN3wM81cQN7MIOsfMtDlxBMGSybujOgxsUlhv97FlUWFoolWtRhlYOS1Tn70KawABkYldXMBk4o+1stoTCa1Df3bsEQyArFCZ8L3sWpxgaHoM/58ZlSZfBG5xvpkpgI0M2sXMig5oiD+Av3XjnN82lkfeDA7d3bsnDjC/Kl59XaY5DknUt3sN8lccKOQVMzOA5QF+ivi5vk2vZdvIBxbCou1cGdM1AZb/ey+YgtbGZo4fLA63/j5xIffUKn8f4ZgOEt79VTpZLOPPrwlrUyEFnJHmYrlAC4UEUjy/cBwtpIcltlcYqEBYH/vDQSVFiodsHyFg8dPKe2lj0CT0D90zLJUAz2m7UcD9rV8XZpZK1+/GatHy00Akax3JEhsd+i9Yxgoc909dbRSPfbitpOxrRSUBHvKR3XL7fNavswTqV3dCSYmMkUwOdry1W4eiPd11Tm2P9euv+GRCKeggFQExrNocICxUndiU7329Us7MUb7Gjirkli8Y9FW748yKMC78yb6l9QJZmljXnRLEeUD4/I2TzaVHa1odfZdpZZ85ie6cYY1/bsYxYrwvvVCdYTaqRtepCPNSFQvr3zEyftwhvs1ehV6tmEdu3otdMBBhdG5N3UC6QNrooSMHyb96/UXQM3TM+qtiuuYEP676diXbwb3yWiUqs3xg4DPNdKXXBeLzhbW7vKdEFekmZYqkmHuV2dv1X5lzjxcwyam5EiP7PigLxEt/V7m8NOWY1dnJSbtNh+pbH8c6P8MSeuVyQ4AUsrc6ljPs/y0ZLw4FATrjJSLV8S4FNAnuZkWBZxEIsXws3rntQW5Ro+HlSlORo+aUM2cMeGQR72kZsL3BgNtcoF2Qd6rcEfIpunlBXCfyTnCGN4Vyn6gx2x+2vRbiI4FZIl2+mCR3jMIhYnOO+bn/E/fw94vxVaRkd0+Wrp43OkMf9m5f1fg4bgoRiYD2+ClbzZ3BXg4CCM2ej85q7NVgZ9k1MAY3pgIv2SspIyJRtaLXFDTIrDYUCY7BQumUZ6EANYwqq4JFeI2NOO0K9UJIFoql/qfALffceSUQUTUX8DOFrZpadW6Us2Qou0CZmFHT5Ehj1OGt3SEncEZ2FSdwZ3DpGuicmLCGV1l4ORosqjkt9Pfju9tyoxUD2hZw4LzgdptpZWH2dsbXL+lvqyfloPFdh4S29KSwaE8bV1vds1jMcsofdeU5WxmOr6+yRXDD44isw3Ux9/0E7LCwzWf3QhEZPNU6svbC+HQ8LxKqD+ojke6JnHYGzv82+coYt7B1Ut27dS+NNi6IBLCgPrKd2PI4BaUtMKMaRpmoxPDV+ef1qHLmQMi9+6Vqg6NHwx5sdzE/jdZnaSGHxoFm8rXHsOdWTCnzwRnSehuqlKK67FCqm7oI0HMWM7LwBq0A+32YHIB5eZP1inUUY6DNbdSSITv+zLg+eUOP5TAG2SoynWMtjt+BBFvsoooeqyM8bA9NUSUnfmAOs9kI9wDS4sxEzVcbqR/v1h5m11tU1HNhkcLMuQ6fVhzD+qCGlSfZ1avpBRXGhUhJanT3pFOu9QNX0lOlPct3lwa5eC/g4fsxZ+dgs5Xdav67wGKbeHrjLFgPdQAokMCSop05n7ujk8CBZHXZszcRjVkXwGOsQAI7rkDRgU0643MpUgjmXCiqgYv2+fx3UhSN544re7FZbJhALXOq1kYr70UxXU93ZGoPHjXUidAwydTKeTk1B0elQDaaGeQ+at64ASTAKUVyTL9kp/TXC8XmRhZSTGDjEvs85UvERSCWaTVUXOV6uNj0MV4lau8OhJtuoQEKB4OSso2DSZpiZqPpmpnt16IKi+b4UkxE95GF3BKLUgenECRBVTxfSz5RgUogz6TASgXSOLGpt9E26fna+0dObj2hwSiZSOLqQBbuatTNSNO7aca6g+VnQ1us2fJ0Qy6IWFfzJZTLCnRPBEYil+S/1qHBnDGnHMms0jnZ+q77nFd730AhVKxngIyII5aVl1phievL+nkwf4D+e22AaPM0W9Oo2iR8TM9FNdz39PmIbf0InsgMN314dhVeL9qUZLcqIdrOVKFEkPHq5y20wX8LMnHRjZco19UyvQG9RRQd+1yPyrywR3UBjbFFn+RRIwB9HBcXYp/Cm2i9GjBTspv4syDsOU3Zy/R5Z1njP+Xptlr1u6Y8Hbxd9GWKsvZ8TDqbEOvxktCe9pEN6o6NiB7xxtRAnIgGnpuUqbbCz1gbCc8JSx59Ajs01JdTdBlnEsyq4FJV9mksqcbYUk/b8R/HvdQD5bUyE+WPYBg2u9tTbgKbBsxoxMUOWvNDAz0DI/vwTWldpwj5iOcexElym18+7XjTRhneCqSxDxaZQJjhKz9B6XlKVSCBYFXSNdwHu+oPR7xW4KLBPJEuNVL8elUwFHGU8baDNN+6zEsiADQCP/845j7Q7oBZ/gNTM0z3/6J6QL3VPu23QSHSIpUrYbfJTYTvOC8x4/ra15CwVqJRPceMX89Wi5B284fkGXEPA1oHrcToHxCbdrI9iPWtjPJ5KsK6gm1qLtYc33fLhTY3C4dld2ypsU4XSkzQzNwMgH7MLj/ZA9l8Lmg/EgEdjg2XiuCGR5vc85TMM7k7KpIKow1bagOEjgnMdxLMRYXT6pf/sQtlW7zybw2RKdFTs3b4Qr1emlg2EuyKaQbyJbABdvmjEp2bwmon5ownJEsKBon+UtAAOG8+aA8LOCFFjIDSIhXkIAchjPrMMjaWtrhIOiok1cFCIexMWIniO7njvtAQ9S32nryNE7pSq7li7luffxvriX5tR3yJMIFMinPwLqGSPoHQZrZkpaAbNOl9AQt7zYeq7YMCN3o1fniJxBHZlHg0+VuaZPsVPXWHHzA2OQ9cPkxmtZTjkoPfJh11+7bOJBEdIfmWtPytIPIjEbhDceQLsGnqXiQMlmalmI9CBoqKKfeOt5TQ3CJm4hylq3cG+oVmn9F436J3TcypS6kY3DOHlAAmec/XvPhTG3Mky1+O9AgBTiqcl/u4h7HWJKz74S2i+By0ACSCwSy0KRcSBcczeVCYK0dUoE9KlyKaQEgWaTIqghfnfnI2gpWV7jaEQvATMx86Y6qzu5S5wY+os332YJz1ZyB3ZKs3BfuTJChihXse5TwmT77bLLhU4P/JM/ezTQowLZ40qQCFq6zKeyn6eCuR2dqlHQjtGA6kHjuLRu4ojj/Ymu+pnHRMfuZymybIvmOcmfts+BhkkWhJLBYCxdNGSiax6d1Mn0gWKRvwUR6wkGipViph741KFNrhQrWnCap1L7Mm5wuC2DxH1gCdtIlpZAHHAxdQBjn5LJK9YjOdGMYAYem9k/jGKOYxJf2XCm56rO1y5Wn4ATdO+0kEF3qc2nqxB4oE7laVZ/svWxL3rWMrrMsI5mFtbW5HFKpYNtGJ0toWPsHOk9oGlVRj0uk2zc8opnZOvUWgrYphCceTK9XyDcIzv5La7SfZ1LLxe1feJShfEPPEU1DHvB6t/cx4u7zfvsEMV2RxJogBHr4V0All7cFvcp1Brg9qmoARd3yu2G9L0MQPsZEaIvJadt6V6hSfKO1/IviXssGm91XHFrreaCoSTrdHhot6nqCUVM8IB439wNyfUwF/wPWwlNd0mfHHgrebgY+/RkEbeHq0DcsEp4TQdrtwUCfOeR5qVo0wORX6OuA96ecowfneCfQdc36+5QlbU3D7GlVBdgaVOJN2eBpFfXbaFZQ9wEXWIpO1vxSVe/N79Cp+J0sh5ahIkj/b1yjJfcZKc/+iFZqCkwHZgUBnRVe7zIRgBxgq70HxViY+kk7kE7183OoKQc4HIJxjHws9EhRHJ0R5esxbJtknT1xSZh+zy0t+QtJc/zcZWdBW/C/unqIJHKZOL9HMbv7i4OvaMMLa1oTeYgUgB91a6T8i2J6yMngaZ0iV1RvtETEygoLHpdSEmaDTn2yl09CItZ5Gc1wEnL9Mfiz7TFidrc3hO56myksj+yI9aHVrq9z8xDgZy80CllRhM02ojX3b4YEx9qi5NhwcqLzs5E39fHaCq4tq0B/gBa+ZABaRRDbVRVcH6X8xzT5iPYmtKZ7hvI1SWwk2D2msYyOiBsgX5YSNWUfwx782LJoJDkQaSgJzLF9tXUJXaM3X3fVdTkfXcpg87foIIDHPooEXKm75txN+FDk+k15BL7lI2O4GU7LDFt7b/BgT4DKETo95och4ZzOc+f1al4V7j/UNeMG0BudFTDTyXWMTHDSW2GEE5pHleYrluexjv4rME3S6So4N7yoiO2z3AGJxIBfwBn9LvHT7M108ntDqpsl3/2FY2p/Uu8xT2lKYgmyw8HTyW2VPGmoO8qSxF//1STEsQTAf8J6auP90JPlgrWujrt8xujZ+KDAUhQrT1GPHgPonw+Pik34SSz0BdO4K+IqAfsLVYDSI+Z4P9CwimYRvRXr/eHbjj4SKRj6tL1kON65zP7ChNY8fLpfzHR0NQwIPLOkclVE+lZhr0/HtB96pMuNcDLqDHFF6CNEfcaG6X8EIZrm4z157ztYgAxdAZDX03WjO43TpNe2dZb4/lYpdAEs9ZBTz0sMYb0r+k6HRUPiRm6RjtN9Ya1pkJZPaYGlfwpcwOgAwIZGAG6aruWpa/w1r1s0iOHHNKzq6Ce10AxFirG0QkpowxWR4xLqBVMVvFlpIjrwKJuKNxynnvMaWaY/gVS1kriM7oyT/N5OHzNZZIsE+h1bN4GKWQBGHh27w2rK0zq+wU52zFBfwWPHx4yGzYbbXGtMuE+cz4fNb65u0hF+k2yZ3QhgG6/1FEbuf4qBHcUdoVc2bh+9FHNJkfPDRKFjTCocqD4l6O0f+5QdJnAqI9ZP9kFoy977JIKf3eiCXxPEAFymue1arHUIiJxn1oRZ0DUED329iNqn56oLDuUZ4y2HZ3o8cJH+rlcp44KcZfSGI8+JPIL8H0gFIa4Dh/raqOPagQq9gxUcr10XAHxXmRy7npYKd033lz7C2RO/DVh37AgmASNb8c1rlX8MsfZu5fSM2n4igZ4gEPBww9TBGDqdgLmsfJfxzL4N28tJpmntis3Jrne6Ya/lPCLJPFnbk9/kx6ldATw1OXh1PYQd91JjTkj0hZGkzB6Q+CDTHfdjySdrNEIjvpDYAVeXTD3lcfogFFvCHXK8w05jynlE1ouWAm+7I85BGnPWvBTV/AIkTmpAMvi9dlHmSaJ4zU3i7qB7K2wTEEMGxptDCAMGMq6UBIogOOkgmpxIfTofV1jHeUGppexVm8OVi4Xban4I15Ix3oxuewGV2FzQpR9b2JxoV/eSwlXZ5FgDHybZaidUW1CBUs2XGBMvhrzbQUGdpKlEzCQXkJLVM9OSPO4mrnAYwWvQbNC1Gwhnptq825/KSxEinigviGdRneJBGFmTez6NyOxW0sDG4ApRuYyI9ohYOaIWBX8nAHRBGMmVImlVpE3OWWnYLc6oLO34DiZq20eMG9ebCtJ3KA2B3MLGQdjrKWcZtFPdsZKihyy4+ijW8vwRlBszUnQ5vSmlmlc9oncHLH/qCUWt4rHEDGpv2AH3lA5i2OZdH5X8GUoX6oZ+i7q9rqy9BBtXGaL3qMwU2YpxOVNWCITkAFjByd1sUoUzJW/Ij1x7qHz1jWmJO9FADA8yVhHAcRFYBlky48INZp8F/AmJApHnQrI6eQp1dMJtRzxdnNQuwu0YcEx4HmxWT2/BgKRzxclxexd80CCjVlhFB/i/dRp8keWBYFf2AC4KRiuVeEzTuWeZgMbJ800FAmT/KizBroV5iNQcgAnHnRc+cZE6HQzpgaVNoaEg3Z4Ng7BL/O8syNbR//RUfgzV7fs5IEAVBJizuqfFml5kK6JnS8Ij+uWfs28MEJH7EMgAys493CqAVlKMN2VH7V80FzusYveZ9BYxMugyPp1PFzG8XlY/AF03dh17UO2TVfHzgA7Pb2duaCQ43LVxGh72HyZUyBIGj5jSmhy3XK5sMcHtMfgcakcOaRlrj5IK7kcZKB8qkcR27t3VzUnS91eXPjFVMbj4hAj1mjxyJgiGm98d61vYUUE8iThmXr29KBy1R2uU/mzMQhaPpYEvoqakV5NNK/N8gvtZupJGXQJzyCjn988cQzzSF2A1sWmyKmKsYVoTy9yz+9uF2Yobc7G42UgF9dYV6zgtOMihyq6hpD0kd7z3eWg1dNTd9ZK0U5k/tUXjG5aPFgrdX3LAwMXyKvy+RwOBlobs2uJlfkK6rbRTCgRpBBZ+oQLiCv9rBYRfMPggj2XIiGkO9PXb3LEyFJ2EkOjqsZJEVEXB07blF2L3d2SRJoOavFT6nUcEq60BIhpcn7R84dIB4HiFWf6yi+nMJMH9FWrTVHdvVkJUxcSdjy+QKvCe1miJZzsydGDP2102+J+1sup9iSfHnzO5qKMgMR4obIysd4sEogp9wvzF01zICvyasfBRkZZqsSS7YTu0gBRoB+lkK6XQWjVNXpNp7qA6/AnEcOLX+/8LgTt256RrZiMr9eLHMgL1YtI1DC0D+qFsUachYNQxGp9SU57QJav4uCo0FKmTDH4TRW8CT5hZ5wf7c/KdFjHg+h9MKninZdiL7X54wJk6JeyTcwAA==' },
  { c: 'winter', n: 'Камин', k: 'v', id: 2707, a: '#e8864c', t: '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' },
  { c: 'winter', n: 'Огоньки', k: 'v', id: 12547, a: '#7f9fe0', t: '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' },
  { c: 'winter', n: 'Проспект в снегу', k: 'p', id: 21674832, a: '#d8b484', t: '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' },
  { c: 'winter', n: 'Тихая улица', k: 'p', id: 21838613, a: '#e8a45c', t: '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' },
  { c: 'winter', n: 'Звёздная ночь', k: 'p', id: 18823659, a: '#a08ad6', t: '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' },
  { c: 'winter', n: 'Метель', k: 'p', id: 754147, a: '#a9c0d0', t: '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' },
  { c: 'winter', n: 'Домик в лесу', k: 'p', id: 2403402, a: '#e89a5c', t: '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' },
  { c: 'winter', n: 'Шале', k: 'p', id: 6550342, a: '#d8b070', t: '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' },
  { c: 'winter', n: 'Хижина', k: 'p', id: 3551230, a: '#e8705c', t: 'UklGRooNAABXRUJQVlA4IH4NAACQRgCdASoAAZAAPrFQoEynJKMip5PLkOAWCWVsS6gBztB1DZpWbDRjyj5Zg2nmnYfA0TvD00wK3TEBQ1DCtjLe0MzgYjvqlqzeZl8Pn8pHfEyGDkZ8XiJCD9ynKOERgdVQHd3nnvYNXf7Fe0i9wCMiejL8QXmlT2zh2txY3yzX1yUD33lDabq8N3YeDQLkbZoQw0MJ9mbm3n2dQJDQYR5/lzIBt96WPm/b4jgQsRNo92L5oSBRN3UbbZCu2OSNYvei4HAWvJqrGMl5b4l/K+2PNln+W46fkbvYu39Y6SuS/DXmJZaJoP9ZFdNGn8m87FTGCU2a9UzK1zfgALgg90MkhS70+639vIPSIWf9XIDct6yr4d7QrnWSaZHXbLKyrZRZKyO3id20S/rDfEXLh4ceXyeV3UcB1xNICszPmaqVmLkpeJpSU7tqAFE72T8VjMRza81oSFsAhiU6zE6vmgKJOIqmx03jUS4mxVvxf7B42hCV4Nk4z51vxcX5by/4e/N5o2h3JJ1IVyrfBm6IjIKDFKiIE0IFGUXCTX/oK3zvj3kS1RFI6u5rCiY7Qzx8WvIMgP8HtHgbtMh8h/JtktB+vJoHGKktBonHRg4oJ3/cmpTjqpiqaXk5QZrLwHIHh1B+1ZZP4Tzc6AJbjc4OoFwnJfeV/nk52ghrLxEGX8D2t4NcAaU93sr7mpzpNldoreasZg1rgnsq/U5e9UJ610aNQJOyfz/grcTCbAI0OEsLRfz3TUijN8gBpm8k8AAA/vXzpsAyxqIIhEobdXQle0H0HrkHPHXvdVCCWmDKefzNSmpL6jxgrngooPWFQJsp2meDbU67XkKpd62LWgEryB9FF+PiTmlXUkmOwdAk3Fw5TFuQDsLaLbmbhH5Y9cgd9BQHkase9yp5KYNLFEKuXQNp8bM7v7NMUo+I4AAaflHcROKdcYOK+DwiZyc/eKFiiVOJRTgD5BVjtxFj6qXwiZPIHkmZmDa32F8FeKEdr+j0iX2Q0HzEzDv1ThTk0q6Qw3JzpT9XOMJ6rh12HxOp8h/iroMGbNgcjq8r45OC5CskxS6PxcJo9PZm8k/ZK3miqGBpmz85We7/sqhaIGOQ09wDrDmFtBleax8Mi+stLU1nxIraBo6hi+0jZJH8xEE6Do0+8SjjCM3ueG9rl816GgsDEXaaF2J7znxRQsKwbQqRVXGlHSNeADE9kHyzdd6dfFqv57HIk95A4TBxwgydpwWm702RRQjuMTPsOSPNsx2ypfw1NXv/mS21+X1J30fSofg3VOd5vujazAIviZevuWqQZOz/q2aeZtDNuMiNUXgIpTsjS1w8CHdVs+oQ1gyugM9lzmP3b058pSiuJAUfGKvSehpLDGHphz3weti0fvX5/JXl++IybkANZ+z5R4BryGv9J7tABaxJ1na8ZJ3JdlfcO/02GF4F2qD5wreu9HiRlGnPkv9cBvUWryV/CLJVlxtOhTOIUkwcDhEqHbmZhMepspjPn60c4XL18MBDEZ9PeXYbpe2ecODLzFSWoiSuzHJrOO8VRUnN0PPFUQCzfNAwe/OAJ1jf/dBYq9A0om4gre0ehnhX2a+sWXpeh+MMV1jMHG/J/mqt9vmgHXOciHFTqAAbkL3xgsX9pGCvsDU4iPC4Ub3l7gEVK0f29R4h9tZBWqa06yvp0q0q8Ur2e90gLfHrnctikEUli7Irq6f0ct7YQnh2Jfev4a0AY/v8YU1m+vpvgNDkyOAYYGW7mEKD4Zr2DbOb4MrNHivkhgJxAeEMz3srMJdJjRb+whJJyUd9w7G6iAAQCdmrM356kSErIgFRd8Jrn/9vWb3d/HoHBxBOn9RzesyVPkrIHmeMjfeRqpWeNjNKdpfpx2rZUV9PkaTqmlYXeHDgaQ2RH+pNoiA5BxK/R31kuKzS1aYYCPjaSCBFo30Z9CKDttPmfApJ4K7FjcakncLiyqlfuusNrZBH4qoym/Ec4MWKTHL+MJEjU/eFTSXA431TSKEMH69OXo3/+Q3qbCZ4rMHKtGVRTp540PzYN7eCf0cOMIYrWzGHUaKOnzxToVKjbd1iLtOg7rpJTqTZiJqSuduku/kg/Ug+u9jf4q4HmTZ/wWHhuAu3774kvpwkZXYfa9iMpfn5NI2F6fERk1rY3CudA5bU5g8GAD/R9ow++a42iX2LHSYHAWAyknIB4jWwWtZsxQPkggqN4fTHZ02tDcddCX6p8ywNZvH5uitW0StkdSPnvPADZ13JxDj0WycReDDSVDsFNkbLMHXKSlmC8916eysjNlaf0EmbH62wdKgncw56ROrshG7kgOOnf5YCPXYj5O0nULrD0gUV7oEd3v/jvfJQnn25riKCjE6LPUBMBnpW7tkXmlUQrl8Rc64DAhD1WzLZondI9sd6/BaAqGIsWPCD2SD8TxXdcRm1JM4+7DmFfvM7WxxOuFNkwZ8j6XYoIM0bJd52tbFofEO6CjSCfudZJuJU1MAnbsNyzpGp1Cz3UZ6BPRXM+ebt/HGyKxNdA4qe/z9y8U5xGFPCC+nKBtQXtsoL8H7OEpq5Ms7qr3EhqTCysSxnT9JjTXhC9O9NXQDjTWGACTbSk0DT9zSlWhlBWd1M9+ipp1xVUoBHVkwt9kH2e2yiy1BB9xhnPuY7FbgcTFG7p6FEcUAoFmFRzP/yQ9RPJaxoosOnBNbwm+aOgBWAEHIO6HeV2lww0Zzbbb98L8+cq4VqC/pie5AOcwE+4CRbAak16RsO1Jg/aBG2CRym+ZljEVR2Kch42QnTmOz3Ns5/5EqLpm0GL4Z3L7WgTm+n8DcDsm0q4lxN/L20rZ6/XB/UfZXGjhnF51HMlmB8ISswTop6PdaRL4WxVvweQoggU9vjelDW737xk7P6RJX2modMVkcKqrEjce1FZYjVfPN4oWcOPBqt/XfGG14agcsdH/mRzzoebWX4Oj8hmD6JH63wjB8EBHK0unrLGK+BfX2xiVYu5lveHY5QYsMW+97MxCS6hMkpghnnvEuxlwmBh2mBWr6wjSPUSeGEetJ76rAeG6bENcYjn/hw1lPkTgTP6cim4q3uXxZyGV2OpQQfzYL2i90RE2R54jSgVhpYjZhMoEuQA5h4DKQWQPxQyQgjHTX4YjPBouZu51OE71NzBkkF6Fiw4uv2Zo4yRSRHj77bO0qAfMqdbcdmY3/EG7LImZEjW8Czcut4QDBs36E+ttTCx7gOvHCI9x3RbND/pnmX0qUMwJKJ5jns0EintIiQpNvWfrxvJQkbfDvbwXIfZ9xvWrudAD5PuizMzZS8E+MrlgOCZq0wkMuSczxazeRgxJN8+IYAIkRnOO21BAOljBeuSu8w4rxLGVYTyys/3gsrEiDugbFMtzc9Eu30uHLEvRa4BRWUMYdydy2XDpkBP9HE1lVPwmTQCTmz1ncaYcfU59M+k6r2Ztz6jQ9Sxvb+B6UDMP6PFUCpi+rMLksUv7UThSBPjD2GL3c7y22DTmpy80J7tX+23KcT8yFZ8UXV9GJYBC2AAGXy3ug9CYhDhgXxCTR7ihLpYBUMlD8iDmIalyW6PfNe0udZJ5iEWPyywhzXC3dB+1DybLdmRSuej2JyG6rlpMb/8kOgI2NvMWL2+oVFwdouMHJKe6rDR/rMAAubGE2bxfpHOM4bUMPYyNl4Ryq60ZOz6/sbfDMVTWnGb++fkJpRZ4FhAH1oHkt5KfmnMnMIVFzuSNv3jMtm32k5tIzWG6wJd8Nib1xIgP1eu/e0cTS33CnipuzgjQh0PJ4gbqb/qBSDpvt8LeGUXj8x4eKAJOxGnOAy/n+c+m7S0m3iM4lEalSyk/RyrUuIRPu+l4uI9+l3gtqQ14AFCBwGCo2u4kaFIe9jbX3lv5AN+PKbh4erOc1eyHXhxkBPFB20X7DUQX114S4Qe66T1f+vWO/c311Ihg8i/0rmsKPwefC2hWMO7LvYnPMqIMKBCpUVeQbu/VYy/X+QTnEw2ikztCCRMPxZwYiTp3bCo8o07nkMkm1POvqh797xJ3ECaPPFNH/WHT7ix39vH9aYzpXvZL9nXXERH7pwhfXXKyVGGMw/vfHCSAUi0snUTxKjaUcjID3EimzmrACCPZA96cA0L8c+3Q9Lc2X0wTfWLOGm1PLrRtIRFvffBTaecJXq1IcMZYVPW7vx/ALnEWWL2eAAbMpZ0VIeyrOA6qYUQc1IGGR6X40PYlMKeYdYwurUiHz/g/4dIiRdnlfGy5he/82fTMcvDC8KP+EG+2couCEehWBmBeS2xX6+JZ3QzEEGjCLQYoG7AQyIYJitxoPd7KCWAmxYOl8wbEt221r+xaSnnwyORT7HH3YFdsg0VFy1Dbdm0PbUz3prvo4JM7tvjhMgV+ZwhhfaX9rVb5NrmP+nXeEoFDVDAImbc2GDhAAl5yjY3RLa0tl4yf1m7oMX0vhQlWpkpgS0gCMdfD2zNSIMSogmshwcOgZUgzDgp8cqUhCRltIJ0deqO+0o1b+8EIHdRKerDE+XZuY0Zj82Pj0XhAZjnc5XEd208LXPZHY01ZvhOKhNoPE8BOAJ/ol2TyaE24CQ1nB46KMPd/OzJkUdO3KDQpqDVZEQyrQsXl+LYNpoLAW0CJaTzwAA' },
  { c: 'winter', n: 'Полярная ночь', k: 'p', id: 35813158, a: '#6f9fe0', t: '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' },
  { c: 'winter', n: 'Одинокий дом', k: 'p', id: 7451146, a: '#6f94d8', t: 'UklGRjwBAABXRUJQVlA4IDABAACQDgCdASoAAZAAPrFYpk+nJKQmoXK4aOAWCWlu3V93AqDJDB9a6I+tgXcKSQwfWuwVl5ytdEfYz7x9DAvOj44YPrXRIcbboj613O+a9caH8KSQwgFlG3Q0eEPmCY5wCZeEpY/TJikeFIybsEvdPXvPeOLb9hMFa09eokNmwAD+8U7/7s7RaY4/9cXNkQFRnNXHyoiYvmz+S4AOyu1K5M/QX/Di1BNCABoErgaCQwA1oABXPDF9FjULWebUkIFBh1gKyJjHCdMqPUSYAjtkoHWjyr/9vWUQDSLBbItxefqstPrpvVq+ITa/5/5svY/El30GrKwGV7mqcSTgSqYAkkVvdLEcmGfCP7iZf3+B+mBJEbEFaj12kG/GoChm9sSZoRrQ8s4RdghDBd9YS6qhsAAA' },
  { c: 'winter', n: 'Поляна', k: 'p', id: 3540375, a: '#e0a070', t: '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' },
  { c: 'winter', n: 'Холмы', k: 'v', id: 35064, a: '#6fb0d0', t: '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' },
  { c: 'winter', n: 'Верхушки елей', k: 'v', id: 19436, a: '#c9b070', t: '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' },
  { c: 'city', n: 'Мегаполис', k: 'v', id: 28707, a: '#e8a04c', t: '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' },
  { c: 'city', n: 'Небоскрёбы', k: 'v', id: 49847, a: '#8fc4a0', t: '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' },
  { c: 'city', n: 'Центр', k: 'v', id: 42342, a: '#8fa4d0', t: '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' },
  { c: 'city', n: 'Развязка', k: 'v', id: 11, a: '#e88a4c', t: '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' },
  { c: 'city', n: 'Барселона', k: 'v', id: 4066, a: '#e8b04c', t: 'UklGRqQXAABXRUJQVlA4IJgXAADwWwCdASoAAZAAPq1KnUmmJKMhMPfLKMAViUAZA99TIdLvtVQd75frfKy+d733pu/xu8t50expLUw4q4nedMIvxU1ILDPKJ5uah2InZm7J/yPQLgWcgDyx8EH8h6hnk3d/XUVYX0Bz8HmhpmWSRyg5Io1SjysNRRCfdeCvfrj9HmzNNEUXMBvJS7VEhEx8Gtzk+txsq+5baXMBA2jIsejI8UyBTn/FIPTX9B8oJAwstYzffWG1qW1ODDsxQFB02Ck9XtxwPscKY1OtNls4ZKtKzuI55aUESm7cugKSgWP58r+s4mVRfhebi6WhYfT3nhk7krX+Sb0T31tgVPeEUb1SvCjJDkG3LE3UWdykCpkYUPrcX++DPDO/cni406X28lOnLMfx0jD7D70dps625T7XjRrjRMQlckiX986ioqavZojTK4yaGNlR5dm4qB4zNjWfeeqochLgVvWyspYyVZzA15fCIGl1cguTPNJzVFc5EwpX3/9pWXga71q6AaTvkex6/Eq8G5Xq1rgHTN8AmIDpFOC7SJytHqQbUyP4darqAxlBPik/wqY258HsdP7GMPDkcW51E6+RVUoPdQAmp6dZRNoRk7jOxERHXOC8KZ54QTpvMFS3KsxxgUwN8/iv1udyUuuH7HotnKx2PJ63iuLAmAtLF/yoxlzHHezQh+lklVNkodqiKfPQT/IighC9dqZZLUmTiYyjEwNVpey5qK+Okb5LNTuDdIOstJEgd7HYgvusnYr38af5MQFJVOLum6IcsqwAvVMiq5228lS2b3Zn+5f9iKr1YBWyjAzM/5jt7q6jvK8JXv4OaMewYq0siatt2cKKeZtS/3uETF17JrwHZnu6tl6n+wNlj3wEQfBam3piaq/nMGNODkXnYOH3JcyV94meOuszbY4HUBuZ3ckrCmZDbCbIqJ++es/4JkXzAiVDYFDvUp3kzfd8RqGFNd4VkiLqxIR2pUw3020qQ3V6cFVCZ5ZlkAAA/vfvnXtitLz/KXN5tLKvve6ysQJmtXCm27LcX3QtvT82W6GpbdEz2oef19VKffnvLDnMA4Qg07fmlfH2HaqWJj9Kw7cbAT7kSAkGoAeRxJyEVlchZ199jet9LdtvT7zM9D+1UwaX0vRNgkQv3u2pAcT1NJmyRQxcPOBasCOqy2bq/1YrnV/5NxSKa0gT2QOv0O6miafxvFdubjn/q1sOJkx7nagdp68XY9rmEABFkt4ekDIUOuK6dNr4TdagV0PlfiejPfe5UHw/tgKs7kFt+eT6ozoCZAK/Y5rWWHe/ty1SgInh2FyMZ57wT5XSxRdieFwDIXA6MXRNAC4I+bxLEFfY2JZ7gEON5IU2mx3Uc36x94NVQU3LFdV/T9w8NBLG8PBpWoI8RFoma0eCiXrGehzXnB4qVgv7v9aWiiRsRfsuT+Ygritj5/JD9DveOky0ZsR0LhBR/OVZUnmj5GBAjp8N57eSD9FF5XDiegwGdh3tLLJwbEuDQJo3G2fYU8+euFjyvbHjtWRP1t/TNpKUuu0i16+s3by1XhYf08q4OU6sp+P0wHrbYjEAXP/sIPsySDZuT16yWHAfjzZki0RrOGzHSP+sP2bK/kfcBEZ26Jik4b6jXnXr4ko2RX3YjumledwuJMUCuoOhiZVJyqf30S6kMsL6II1QI8U1ha92qX+XTKNXj5ICKp85ergUCtrktuFh9m2ecdMecEDx6whLchoNDFklYkASuko3jrE5QSUc5tkInmaCkCCmH6lrfr4Ic98CwPuZRbfynMRfToWXzpRJgCGiYPeNOsOitu6SeVEcqFw0Vz+4DMKvKYwUkdV2jD6/SM2ieLCeJjQMbmTmuAjLtgJcZhMv/+E25r7/Dvp9pQOxyIS84mCRkZdANoBzwkjKK+wKoTueJ9QuNVMkkvoSVRqMwPah5wmQt6lDMW6Rft4v/oIkJJYqeyahQI0X9YJK8SxypYXlRD6fhiKxEFsfot3iSIezFhCZ8lOrfdp+D9/yqoWHXGHnTom0CGPCQ9atijNY0lS3CwtyhEOuAwim2MEL2BImss1JeBQf4SDYXZG3LB+QaB78exBPLOpAcC6/ZqgvGEiY5TEKh6v2Wy623OTFAEZ9M45E2q6ID5l4V+r/Y8geontUUAaA8um0KZNYABzNhbAZB7fTDjr8/HBBtvu68KZzU57HimclQYh9MmSwErsNfT24gLMHD3tmgafXfMQWPjV+mY1BXivCJkfg81/3SsvscVTrLYF2bYjzC5UoWI6nBQUpy8DMHE9kqnTAkPljq2Lz7mJCELMz/AQsL0sIj3a81qYPX+X/lydfsMYQyAxEKUym7FGKwCIaUNyxTkh369BNr9+PunXyMgOWFxIk+GldZmyhZDh+A6QDPa88EfWe97dyr5sSsyDXdtLubEVcmXEqAAMoj0nKkcYUiunTUoDe/byWtuT0St02xEckFuq8HVGcb6v/Hc7liBEYFC35YbSe/CIsq47GV0kyTq3Ea2Q+IfyXuhkactG47JRRt97qsXykX4/4oDG90TxlyTBjUCplJaCtQ6gq4fFNeNjMM4FoIwCoD+WcQR8IiXSemdgRqYedDeIrh1bdVhCbfU0QALN1SYvx00ph2rkFK+MOdy4TMEY7XBycaCi6ue0bMp/lEEzh10wEJf4lSg0MGdOYBcH42UwD3zoKxSD2WCAWQmbgTSq42RQJR0F6oL5+fnKxnj0q1tylTXzxPMQPDdUsVDh/bpxq9SBsL+qylbbkPjHtaLgXmpVUXpwiDinONU36FwOETav1caEvezQy8KaEWUjpNo+T7m8N5ub3hZT5RlxTlkCDvLujnKJXcRMnN9VJWPUqpwRzJSYOjsVYzRawChiYQ6UPfhC31oFuVPG2UG89QN3+VYwD+vUAqaa+DerCF983YxXB4vQQmsCmDNXpdsRLEGh+I/N8zyHRuI+8t6NXIfE/AaORliwCO5Qg3Y+A4Lo3EmQTI4EzGmTOsJ/Hsq5no4AmkVkpvIEfWtZ5EoViInNhWV50zXBjTxDwZl/vp4HLCjZZAZa9XlPEd7dhMN5SBVLAlCNwKTO860EP0bFrEEMiB58uX4qwM8yteZlGq8zmU9xtUapB5fsoSlcBvYy0E0rxZy/XEJM+kAMbL+k+OumqrG5fKCOsyE4j9HK1OdSMCvK2mzCfqLVgvmIyAnUgJfYWeHrXamxBV+pFGITIAjtBMbYpnZULUsSmhFCdit2gLwVgk1f3WO+39zad5kCy1WZPoSlqu7tHIx6cRd/vjoDhZtWIA1MfvZ/W4pfmGSRKMa1WMehmyd8vrhOFnR5K7KCvvLkZO+IrnjNpglFhfb91cc+Py3jr1056PA57WEuK56JRqB3kRWIwwwizLMxsYZ9ZczmvDx12fiZ/v6ka1JYeW5ZdRKZ+JK1mtgXcxPqSIb8C8x2NfvrLyHls+VTDgyf8qUG7CRfrERyG3E9tL11DgrvAHlQv2o7DC+/gOcxx4Jm8vrxYJgxDd+abaYmFOsFD/io2k1R+kxJYCn/r/XKUf9V43J0OfNut6Kpjf5vvopye8kME+X/+ZHIRaX6N+L705tPZn++A7wfBWf921AI4UkUEqbYG5bWPvtDdTs93iWNdMKaIKivmkSEP9j7jFxMJK8029V5RVdHX0LUizR2OZ6bu8caa9ni8s9XBpBk8RB2gReZMs1+iPgQH5dnrWOPtA9OMpdQ1S9xVXtlkH8tJ/T5K5oyV4OWDsQ18uQBNYbnxXpd4u7BdsENnP0j2nwiG8/dgksEpSOZaD9mqU53MrLyB5YZHMsNbv0LnsUbmmpCHXEwPRDrEdPZC+SPz6r2HdWe41I+Wta0+wNRZR9iSFZIt4nW7V9+wMudRwWyAPYcbDYTLVbPwZG3IsG9sDRp8twWF2MQrgUgStzLRrauIbpnQkYsuC6ZE1NOg0TzD57D7hKqcZ232dXGgdyKnWFvp1vp3IFsr66b9gBWx6YqmHW8t00ju8pQIwt7h0qcg/oUIzeVtNgMA8XLqLsbd+Wm9DUEBAAjjFsjAirv2T8QXLiVPvCopsqlS/MQQihTvWGht3N4z63cLtgaGgHfImoW5Ko1yb/hgzvU/Ex1gn0hksXWNvmWzG4OqGMXUPMSu1Fv6R90WpxQ7eBIxJxOsN8UWE3S38RLOvjdPVnrLToMak0gjAYcVC9U5NofocZX8Ol4MP+DDoPrMHKXrxvUOePYLeuDWV9bHDI2BIEhdfY0uCZFKJ4tlg4R/OnINtlwiYN3tNXGtOQTieFjmBy4Eh/5zH3jjYkzM+XybKMItW9tN1Yv6wrL+Xm1SdX0SxYxpsMngXJxwSFL140vCNPtIP+4jE3MI0U4THc5oC12sNWIcFmg+LsVD1yAB5vSONE1TN26DTbwVje2LUmr7P/pTYH1SbouU9bH199A2Di2xvkiU89c5gPu/mYq4M1MKhhPea6FkQJAvBgLh3vHpH/REp9mNUktojV4KII+UBC/SMck2wUCA7gJdNp67s+nob0Ypx+YyuHn9RyzobBi2g9WBw3itLd0yFTHZE6LmxU7pKsE77bTRTw8YnbfDqIC+c7MFO04UE7vw/5YtN18oS0f47xqtdLe+ecH/NBIvo7kEwHGYZ9IUGx4orfROrTdrTqYgMiMfUHkV+/JvCHpnqiPly2wn7K9/NKhLOXzggFIWVpmW+qpXtjTIQTATLUQ4WR93wxUdRqmBPQEufIKU6i9VM25PRv8LwKi0PfEBBP93TkKhnJlO5NcX69wNHYLJCVjyKXsAhTq69EeYjtKYfZo0aJAIxSnUJh6asn4RLovwc1YktU3Pl5yghCffjOdbJcpyQ4ZWrVXA2tgIQV3VzA8rRCJyh/XWbU4mTpfER6T4QmpIs4+1yj13HuYdyrJwetkVkR2UXBt7p0lLrNfoXLDyBmPQGMOwXKvSNIpiP4Iqn/UV7yIENf6pMgw5a3l8EmWwcv7aZGqsKJW05xGQiX6FqTKAb5JHe6tc4qwr4PAAmSjiFZ6Yr0lh6J9Gs1fjFQaD4q7AI9vge1P4ti3SfPAHYD+JNnGsh3uzjn04+C3uYugLruieEkKbg7ZiYEtgmt/u1iUEaIcc9fvh/cA++9dxc97OeANeqC+lnI4F6aB1M5vYeTY6whmWTBBSaFx0Z4XbtGHZc2E9w+Oo2I24hTTZufe0TK9b5wZyozLOZp6Z5KsVoVn8lixYgbbWTZvrwU1G5n+1BRvnb4hbU5esfTWuWJNYY927IiCK/wq5ajhOWeX0DEfh82d4UJGzE0Y0zYTBQ467Zg1ppzRxJSqfF2CVvLwa/2g/gnDiicJuecR4yMP9IjJo2Bj9ysQv4WCWhN5Nu58MuhMWVsVW86VUSf5RJfdC0KG9K7a9XGjnyNZn0qkEEWWhN1qM4G9Rr9W3LYJJPaAfDpVnrdGwooXE870vPE4TYSJrY6BfIO6Cmlc1SI+yqAMvUI7EycZows6kcUTOiL+6CRCyTnYKm6toa+nPDOCWTlNoTtxWNJeYTBILoj0Dk0Zo3QQnx0L03po1KnKvrPOSD3eSdr/MkSNGJTLAhqXJtCaXycCcegG/B0EdjgiW6TrsgzNS8r+XYetfLe68YxPFj68A0zIHB8/Bu91Y+i2/W0hyGQJBks1JctPiJHGQbIM6cuk+GB655rYBrwBMUaakmP4v6Xk6Xn8QPNR55bnFW6zcbCc6ZIYSIqymJe3unfWbm41Po3BpghzcfDaI8uPkBiOUwoApaT1MZ4BZTuN3v46FeM2CB7Eg97gu3m9asckEhQbfJsRJQghX7SfQX/bucuUjToHzV6abkCY1o5MFJMWjS5UkW4Y49Dbvvpomq9nJBXtrxFBP+dwLLtk4mXFsBBcUj1EfD1RrccoPlE5DhufwQvlI/ATUno1xCME6aC4tEX2xkT+xgfudLKsWqe8f5xzEch4RbW68bIyNbWjXCwkxoxHJ2zJnMiY27z+dXM7c270WHhv2az5yf14hTqPK1mIKsZgw9KPN6Zb1rKo1qMM2N8dM5anpwf/JDLZwdyn7G0VpxJ0rheFQduCYoJbCVT6wHXrW/0PIs9lHN1GdFnaeD5weoK0k54nWsSoB7/jcwhflMwPObVe83FElZfxEAATCBMbkq5qM/R9PnPSs0njp5T1eApOAUgJYnFu6EvZpmEiqDWi02Ej789XWH2jPjfvwRXDh6Ui5jT9HKrctg9Gqzjnh1OCP7/BfQSp4RO57eCEcD2kldXUTLNuAiqS33Fj40xr6LseM07cAaRwkVkl0nYt07zRuLqg6VLNWj20LddcBYaaJmW20ZjW8AD6wlkj44ExReQVFPvCm0eQUpC/up52at05eGHt4etjVTTZHGuktJpdtOGQwBm6bFwBNKRRlP1BuZ+g1leteAG5tAzKrr84ma2UoqmmBmeFC5EAIyNt8W6WGQyeMlI6CD+hN/8sl56T6WMhqg76g+QGkAX6Ih/74fMxkqVVREIo/AqaJjB0CGfBYhMYFNw+ViXEYNIWxF5/xlfHl0UxHkKP4BFsay4dwAOXzidwh3Y81nHHmWFFtbyzRqtH3lpkpEoOhgy3B5yRLObG59TML1/3mKfzmU1uujxE9C/kYg1qpho0XeG8JT8IIJWcJb+W6iEqDNkxMEguh0C5IKmszpxDGkMXPORO3js7pZSlHWpGyC44+JoNHIAhK5Fk0qC9QIV3vr0HIxW5CJddz6jceIXRUqPvXlQzfmCo5HSx9CUgRD7IWw5l9NEXjNblGsTNnJ4sEoFhOVLeMV9PZd0kV4vfFeV6fPdy9T7i+jptyvYq/JsjyMz+GjIxzYFE01T4XsK6yyOegrK+rZZVv6T1GAcPq53h+mM3xrdsvxn+rbi/hoAWZ30quKfFiubtH+IkGiKqHXIhb6GgPS41zhrm8siaBgsXKjz14EE+JuL226fzg7W3P1evRCr3Ub9wWG+5VL90E2nRab/Npwo3XSaicUHxcOsxb0EFo7zHSsU0MH8IaXbIZ4YgsXkTOsW1LvWHAmVhgKx6qwKYzzWH5jOozv3H06PWvmvbG/iiWeLGS1bFFBkwwf/S1XB3maevFLuLswNmbR+TrLXY0iLuFG3oxVGNalzUlzBPMXFKbIPFzBJbV6pey6yS+5Ph2DZqNoiS/CQC8dmSvS7AFs36ljgcyk11fq0Z8v+2lZY+iXWOZhX3rPaFdd1oLu1srUiCmGmybTr+4OXTcivltoZxexNixHffRiCIwq53JL3PfOohKspfyEbgIkIw8GOs8WCBHdFsJeedN/0zpIvb3q0FPjcHQCkksXclRjwOU96FjmpZcSRVloJB5BF7jqx0JPkRGSCVSjuJN7eYDONx8TQ4rAvjjJnJb+K79pogL2jPW6+LlpolI1kGsKlEriFjdIM2GA8rm9DP/6iVVLqtflCAuQikO13O7nEZK+bvbEtQuM+8SfaUmIRrfhEULErVQddIBIItIkscQgRbLgHEaA2me/dMdx0S4TuaZ/hdWf3O6ujSzR2NJFwN1SL7tCTIJjJVrQZ6acx9zoLQPbmdAcR1UOzR3TRt1abkuv1mSY4BDh4xb9qBkrZSytc+mmE28h1fvs+IXedxau+X+RghR53zqG8kYCvflvS2BoS1+wRtO2ac9f3MTdkA6SWeOcWEE+MFHwGC73lgPTdkazz1MhQ6nO6oc47ImTUQosYs1tCdnHGNB3wfhQvJrjBPPRSybzed6sNXl+RV+Ej6ZpZx53jtBqZCl4OFoFxV6vJCVOFmsXdUd6hG5HAp6+1SVpKt88LoQ8cb2R8M8NCiAyxYtKdWqCIS398qOQa2OzDhK53zzUJxImxlnWQ8VTbSvB1Q6ptc2MDd3LhG91es3io1RrVZwsin7vzQL3b7E7MffEZrC0UUJ3Ntdc3ViQDTwVxXVxKhTISNW4x+cz6r82Q19Rkm0yebnPbJ1KaTiy83eo8DgMtyVtRtoWseujA6FAHqPuxVn5uF0x1fntd8E9iQk4c38cA9Fw/EKLGImAAeChExcYiyDLGKbQVUtbDFMZ9GIwGUX7TAP8a1A/KnRWErpSRYTUbu/pe8gAAAA' },
  { c: 'city', n: 'Гонконг', k: 'p', id: 16732094, a: '#7f9fe8', t: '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' },
  { c: 'city', n: 'Огни до горизонта', k: 'v', id: 44690, a: '#d8a878', t: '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' },
  { c: 'sky', n: 'Зелёное сияние', k: 'v', id: 4035, a: '#8fd05c', t: 'UklGRgQEAABXRUJQVlA4IPgDAABwIACdASoAAZAAPrFSn02nKLQpJlgK+oAWCWVu4DaKEVGpPJpe31XPVjMICLMyz9vO1PkyLHRi+9zP0WqpJB3jv3n5urx/VKYzO8TyZ562h6OGsA9BMQf21YNBQAMcxWRIN3HXo1Z46mTMjCeR+RJv5Dhdd2siFQQfiU3e5L/FPqd/UKKp+/s65/d5Mu0GD47WU6pi2P2u/mdQD5xsKrj9c0NdMsxYJQUeAM18IDMreV7BKvy2Ixo5WQfVEwwxeyXKca36cps8Dj2yxLL6k2bzr6C+Bc49Jbi9r5GkDLms619AVX9ztrDF1oZHviVchm/gOBcCXW2w6IVrGCnPqTeTs842PbSjeF4nYpSQAP7xY9nX61zy9sxhLBrc5vYUHhKE9PyxyaNnhSaCexHKbmsBmf1MCJ7PT2rWHHE8mu7bcHaaJq9JdI9d/cXTbNsliFPglh+SC5DiBplH5YCcxgG8Tu7q2w+yriyK2QuGGBEsPK92mKsBlsmQDl6hH69YuE+kYr80jVVkmQpEh9UR4ESbP5+PETv4drvNMrTZ1cYmESG/DxGV82e7/b6hJWC7nyu40Y5xsPavo0uisdjMbD8rdBkHrs/S94oge4FBVU5tXtFfoeynifGqb92GbD7UxBBnSUyvsMD3rcp/RYZJedkyCvrGltyJq2MXBKc2OqGVg8S6VFN0/3pNRsGvUQCtNHfN79CegHknM5/PIqTbSW7oHR0JZXD0m0wCKCU/LgjE3NsfxQTaLjplsqXqno50kUgGqQzN+91OOfahXrYpbmIwqbQRK06+3OWb1VSr5N1u/taIiDUPbMsxIV/CJMajS9Fqk5+O9RzHL7JMZHpmTkTn66r8gE57SvZ9/MRYzr0lXcNhPIk9BNDWMuRQLYYCYXdepI4l86TbnI/TyQNN31rSeeYHoAVO7wINht55b+CRcjSbdsFUPMRYyQMwGUxlp683DzCiyGm5XPkA6da3dLKOUhyVWDUeclR81K4sGLQaPWpnn0MU4mZKQLqibuNu8I0VmNN/5cbGMvbxdEH1IeW51rUe3+5qAn8YrUrhECsCbEfxgy3Z3w7yiTThOXXpZFU46dFDRoIODqpOvgp2tF+GQ5glH55C8m6BXXLgzYMCO7U9HG6zva1uoqseK4csbTcVe8d32d7i+fKzRarNUyHEYhr5n2Wb83DOqq3EiJcPswWxOfTebvxg6wH2llyN96qwYNCenmoIv6CZZJYVRyWQpJ/AWxU6V7BfVEW70+Tn69M5+pjSHZR6p9+P+yvMrOACBx6TkCk6KvizvzlDT/zv3/xVuJlybiMAPPxlsqiiDR8bFdADsozg6By3GqQ6AQFQEgzuAAAAAA==' },
  { c: 'sky', n: 'Сияние в облаках', k: 'v', id: 4039, a: '#a894d0', t: 'UklGRkIEAABXRUJQVlA4IDYEAABQKgCdASoAAZAAPrFWokynMjWoKBVaErAWCWcHAjmFLLca1Wkcb4Mr8NlmC/1Zve0LcH6xG9m5Fwixy1WOsHtRLI/RHlD8lVmulST6Tf2TXl7pkC0RKeaeFgL7vPtaHkmJn2d5fkMbalSUBMhQtefNtIFQ2rNB4XsKalLeXqdKR7tIKDMTAMHGVoY59z8bq/YKG044CQUbc99oG1Fsl0bX7VrOjvN58p6U28bMYMdH2Glgm92E64RsGotm6twU/5MDEGjvylnoAXta2KfZNW9DVCIn7vrn4xdKV1foaBHAIU0ZLFB6nL0urpzJnP3fJDvmvjYtV74OKSZ3M0bAvHuenQlO0/NQWe4LsiOmW2p84wtoZ9gu9u2uDHwlpOSgPAbzjY3YDGcUFVHJqnz7njbpREMHwKDGyrpC2VRXL7aOqcfMKKba8S5Ml7yMlXUHrPf+yYJOsNR/mGSDgAD+7514BhY78NBmPy/Zvt4iVIkeoRi9/i/uUZ8jwrta95zn0NT15NSYlydG4jJ4f3rRX9NWfFRHQ5RPNvkcczByCu2e0s7uJrYs+MiL2qsRoHM6LOAYcybs2dlFgBTqHNAq5PaM928yn7jKeVCqczcfSbjDP/pVyR4MkvLbaWtwqplReddStPWKds9F83IxjMhci2TTwRyzCzRYMJwryGP42nhIJg9vJJyHiBeXpPB8tha+uArs0cf0CmajAM0kPYGMXNixSkoUu8GoZTwz/s/wdJZnZ5wI3t0ECBJ4VtrkSUClhutE0f0S+23MwMYBGk3feKiiD9zAKDGigX8FR8mqhbXnT4IPaw0cUjOELHPnU1AB2Cahrd/5henVQIvHmqDtdstgvLZbRN+PxaZ6avG/vh6XQFRcqf95kRzrYMG2VIgPv3wFDKcoi/WKjE8DXOP5hYjmIxPYmMR4zFhumasI63K4yU4ON3Mt/g0D8/Y4cApvGqnOtULZtbU9E+RrBUiUuYRkz1D1XiBlYIbQwCIxu95KvmAtlhJn3gfvhQPhZqWHjmZSZuNEd2bZ8vBMc8C2yNGJKtxYUTR70hUWAZHqXDnA5h90sNBXNxkaRgiCG0CO/6OEfUiMCwG1hfPxDPOq/C9LPc14YnDqDACk/JowJp+TkI9GbltAHyYksKjQaLbo4bgBdUhzchoOQ8trTxfGdUihSIt/LeNOp4Uz5AB6KuY7aZ0FM7D4FaW3sITJryD/XShKh73jHzitWdL9UPVq9Kpe+NypGd+8S9B+MKZd5ZvgQWD24p+i4XBPFE8qG5YX5PoAOgiUKG2MxKnp+fLAAABLiN2boEeySMKTA6eFz1emBbf3AjmFXziGAvkjHyNAPKdSImmiydA43XMmPHzHFHkdMhBq8rcT+Kp4jUkxxsol8u2OPIPbvdtv5GdJvpdNx/cbyBV9Lpo77aP0BN9Sa4iK00GhzwAA' },
  { c: 'sky', n: 'Рассвет в горах', k: 'v', id: 4040, a: '#e8a05c', t: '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' },
  { c: 'calm', n: 'Туманный лес', k: 'v', id: 50861, a: '#a0b8a8', t: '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' },
  { c: 'calm', n: 'Тропики', k: 'v', id: 2168, a: '#e87a6c', t: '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' },
  { c: 'calm', n: 'Костёр', k: 'v', id: 22730, a: '#e8864c', t: 'UklGRmIIAABXRUJQVlA4IFYIAABwMgCdASoAAZAAPrFWo02nJKMsJZUpwYAWCU3bq2NX07quzhnkCWz/S1t5ude9Lu9Db1CWI43ba1yDMdgV/tw+GUwK6KoSKa4CCuTGWm36wqicG3divi8GZaXMU+654sdPUe9jow4aHlLKCDCraPL+Bc8r8qtbGL8LerRLj83NHKXAk3EGJEWmdQuCcHKJ7PBgCfyRkhl7SArpHypiPnWGa8vN9FvJbBcjn0aEi0EqSomM9J7Ej7PD0MvSVdRFa8e0TjxisjG6TFEIb4bZtVU4dw3J0na5Yv+fm1QN2VbUE5+9VOugH4nJKcHr16tvAW3mdsa+RYBFTwoS1nwG12YfeSmT6PML9Tzk5waFUtgiWOZVpW+lnxVJp2txv8Rmen4f6txphk+/tX36xbuXCmS4qoINcAis8bhddV/8YGObt11ZBVRTa4S7F7T33A3e8LxbunlB5T/+Pj58xYuJnKqfVdEIFMDLc2WdbkKGCGY4HKwg9Sq494mKM5U8dIWYayDPQYBa80KlYhizndDQD7uAP2L73Hqgh9lrNQJ4AP71Wyy2JvBoxWu/mK0TqpXmqwFSavk9Jz+d4dI7tY+KfqkZFiMtt6X8QMpRxmJpGjJQUxU5BM0KezKcA149Yib6H5WtzOc0tnc2M84lyN7QqdwhXOKYbqgZs54NDyJzzuJ26nboQFhRijS8X7N+JMpCPKAX9XK75ccxPzeODkWxMY6v0RC/QMI+MeXWb5TY3Mmyztsd2dv/3HIhdAELKbLwou+Y56aEEXmiiKd2AheFYYO1jC9xeqAPEXZwzYVYKRzoKa4jSzzsStg+pmhyUiHfbhKZba5WNJN2HwXt4hRRZczAAUEZbZmddRFx0BDaE0f2QrkcRi1josYc8KFBlBGGlZ2VBkGBXaevuHuSQ5ua5jMJw1B9rzNF+Y/Ug2zNBxaf+h5ZFuKaHGinGF1Nl7JosdE5eTXM/Z3qxO0WYbTWwTdmba/20qWaxUL/ydnD5TQM3qRamQvEkl49e8jVPlgP3dKrR7kPz1Uxs/TztVi7VOWehYR6xYXrwELXwITifFPb7xQsy4eqL3CyLk+rlqkgpK3YS2ylHqG5dWiF1tSpWvaOrsBjvjGk0CB5vl0IG9Csik74kiAbUU+GXiqYPlIm0l+9OCr2CtgtpBnEi60B/PUPoh2Yd//406Pu7rtsLj7M6q7nqrYWv72GDejgg5UJwILUhzlE0nQwQIFeE5l+LvwKOsvAUftTXLHO/sq/EG1CEYUvuygZ7ZXd26ZbQsIT+fxqVuvb4RPFs1SBVNGi7QyNUwVBt0PLQGNpgsfk+MsAI4EdzRV2UEYs+Ceqoiq7Z8UapweyT2ohCbM7g5Axmq856eomnsYKJvxTHxNULGPMR7HFysHCjDk3icVAYYLQ7A6z4mmA2eLc8+g38Xf5IwCw7fUG9Anv54GaeL3BoG6pxubogqGdRTnaN6go+OO/kPpK4KLyBwUp3Bqc+Tt/OJtBSvBiYXwmJiHxuoaaE2qicarBo3HtSEc2ZDBTGlfWsxA9eFG2bjb059SdlXyHI30GMF/bhBhHE4/PNpRfV7KrWTvF3QL341aXYRElqKbxb1wy8w+KU1O52OF6Cmq/XuilkcY3SSOVcJ+SXXOPkNJ/QTFINfafkjgFPfh6g6nomL3GKCRgNtkGcAN86K2i8pg78QdZMLAs5Ko4fqwmt6TTD8qxVXRxpLrFAKeQ30GgaXgEjJnptKd8x7AfRezVa4Bg259lbnUh2CxVICfSOJ4CbbYrndMlKcV/V/bfgY1djlr4Hyd3FTdSigG2nNV6pQKqjf1/7ZrcP9LDZPl5GQ4BOwKer17Rox4hqdL95EPD2huZCP8q/SQ5eXauaw3RQJE3dHQDNsA59yFHQoF1cfZonN8+1NJYiJdoSJPVnoFQxymjlEtrq8fPWiASa/bcwkyOpMqi6gqFCmiUhmK1BVwpj5ZhCEZNMTNRl3CZwlUDzhpk5nFrVovRf/OTab0VBaAWHwrvHMIULfWYS3EKA1LSjhmZwrpUgy3qinEMs4rfPv3z8YsNqmes3LJ59Sli86C4u0fr004IxsZQCBMGBaAuLuz0xbK9SsFbSqN4G5cv/gJ5EWoq7xZquyNffaLhnenvkMmmRDmQlZ2phTTSbCDXthavUAbszQ+iw9FxJmKx9k80oq0b1inlK6W6dWUDzwN5eTS3PbAaINyCn11LqJAxw9uSbOJ+HdOZM1THrohnkQCaq/gA8hjw07Obxt94Lboq2qGL0BVJOArZkUmpJM3VkFQRiT74vhdVuRIwuseYDOJEsesfPDUNTfTJzdvmqqx/6u8Iz3ZlKfxnmdOiSwzK+iK3NH0y3DMHzC2uWnfkabdfjYS7pwsfB5qQZNc5iDjlx3Co1cUrnkwyf8zia3Ff+57WdbZHn7eBAsMEw0eLzHdJj0Lqhhuo4NdNtMJC7a5xckUpp9+Fem6tsSxdw2IN0QgURfR1JrurrQf00rmdR9OPMnAa1cHO5yd8QqVfyQjgTLxx3aAW0jvpdRPze3F19dLfOOc8TRRgUFLmgcRIJgGYv1DPg6c9zxGaRF65Hbqf1Q4dztBbCYNHNZd9nLIpvY2bEz94cX9h3wUyxqNLrfeQoD6ivkrVXv9dfj5bClBezCikm3fNDcfN7FwAtdfHNRBgp2qcqNn747K8V5pNitoFtxD5MvM2CTPkpnB1HY3PijpOb6QvpfnKRyVq/BHfQK0AzpSD3IqXXpguCPunir+jC8zab9LUq2mieSqHz4dps6YFpWD4RnsxQhqSRkknBhQiGSrKfxgq3wZl7pA74omCdlcCEd9o/YOpUwG/dp/LYAAAAAAA' },
  { c: 'calm', n: 'Волны на закате', k: 'v', id: 1927, a: '#e0a06c', t: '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' },
  { c: 'calm', n: 'Море сверху', k: 'v', id: 34971, a: '#6fb0b8', t: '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' },
  { c: 'cars', n: 'Skyline', k: 'p', id: 8590613, a: '#e85c5c', t: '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' },
  { c: 'cars', n: 'Supra', k: 'p', id: 7465819, a: '#e85c5c', t: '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' },
  { c: 'cars', n: 'GT-R', k: 'p', id: 18818784, a: '#5ca8e8', t: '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' },
  { c: 'cars', n: 'JDM', k: 'p', id: 18818779, a: '#6f8fe8', t: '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' },
  { c: 'city', n: 'Ночной Токио', k: 'v', id: 28687, a: '#f0705c', t: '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' },
  { c: 'city', n: 'Токийская башня', k: 'v', id: 20061, a: '#ff8a4c', t: 'UklGRu4UAABXRUJQVlA4IOIUAACQVACdASoAAZAAPq1InUmmJCKhMdWbgMAViWU91+5iT64tp/K2ft+ySB/wrkAw+9wVzuOnZbulauPKzFl1GiGnH9XHfjg2YJHUOgLds06jTH7zrifmogvbwZ/z25G0E9gUT4vV724gnl1+JpeFQlfpcH8hVlwlRk2NDJ90DyQmvesJ+jGXlPmsechgUctv+izuhanjasuvDvup+k7gijqSBZP8K+OrIvxu9usfmkfOswjiQ99rmzrHyKAb1ogcVN02B/BCODsJ9zTp0AEEpEMCsDT2lBBDPryXO84SHr9mCBA4iDQ/cjsJqBwky8yejFKM223+dT7SAKQ5QmiWPocGyqa0yi2G5uzZ3prmt2sf0/AQ24p7ABy48RFMZXPZ/jaPetB9ciFghESyDZDL0sppItvtS6MkHGcUwhLtkVBcaiIpU+yXPqDjIhT8eisWx6LvdrCl+CybPJ6ogjXEu8UC03HqiK2yT9MdU8MtsxDK8REyopkmasqkWpov2H/IjtQOShTNrv/hvcgEiL8icSE9gRQ+HcLwOXikmRobMZCvuk2Vi5st003P/VAHbcUIBlyDLkA6ha9mKAPLA8ZQJQig9jZ/d0X/V5eInk1Cq8KDWAinjf0FhPYFUX7OzrWc/uGo39e8C2pNMTsYXbrJSKjzczeQ+QcD05fd5I0nViHlgAvOyy3JbMxTjJOSKnlVaEnA84FXcBBDF9Fdm8s/QiLoTHK2t1FChFaNYph6I3p/BeAPQwW4Hrx2fsZdgDKcSpn+J2OBPKzH6bkrD74zK7fmPeooOAp8y9QN9Dl7NYSDsuqEk59MlcWnQ1I8Px/2gv0TqxHR3ATyQboyFdJJXhxpjpxYUwe0tZeiq6/4RkqK/a4LwKm+Fguf8f5t1nOBd+hv9f/RAbpXcyySi3pgAP78EhdexEmVq6VEVp8K00CRTXtdyLCPsZdxL2nSHyE7B3heRWAdoeMRFzD6DzAbYzZkn1SizLM3LRnpAx9B2dnwdZk4lu/NSRDPJqiCfjBGc/Rqv7vfYV78ZIGvuf+M9OJ7i47J1ULi0UgU7yanvlOUHJf/Ka9dU+0lEJyLFl96ltFRGfZWTKgOkq5tRLeuEJv/Cqc1piQpwtrkQ7vkuxzbmtZZByP56k2iR3+4hUVLIujI7NBzq8Mxjvc0nR5VYvKx3VQkFml85gY410pmNpxiEENKcx4zan+dbtVp/7gAxOgrhiz9VkgFSInBNPoASvkNGVFqBf6bA4Vm8cq6zIRovpOPBx6A43o5k20RGfLY2vYLGTbT8I48BZxdimRnwFg7Y4iJWuGRiglQNTlPa9WpjqRepE+PMtpBIjYUsyTVbzViJfpvTcdFpVySs7sU7gql5Ml5hIWe61wYVfbYiRREiL0LK4ZRUl40vQpc4AyWwQt2ractV0eGhclkzGfGFblXBjuDFolUxNOCG2I31+CXifuR8qFCX6PX1aqB0fLVzsUELk2oA3v9P7UlAmDTFUuOMRr50g57uAjedSJ8vJFFZc7JYJx+JANNl475I1AUSeJEALsa3a6cqPNy4/0xAuajFwBkgepcoDstt0RmuiOxhQndxcXaB4TsAHwHTxLSUznEIeqlTodweeEgK5+KaYSmXNkv50lFx3Qh1tYBeL87RyvR1iuo2VlPO/JeSguFz3FJgpZTd41b3T94SPczN97NEJk6m7/SP+FXWcE5tD8xsKfEblw2R0u/rwozvNCkqJgQ1V2HRgdW1JPSWA3xWgPjwRgfSV3f/l1PCJmUgp6EuA2LzZnFV+1pPyUisxereyELA5Ly1IhVl4vfeWXw7AgYaBcxoRAhArJVt1MK+ShgluJKQO9IXSrZNR0jwgDm2zazAIXU/BwA5IqGEDeS9dcqAfuULC327O0L21Sl9zkyR4d51w4wCjT8n3jtTkBgQRbpSTkMeuxMxPDaAR7silRQ20YAQ21XcwjJwIHRdIMoPZMOH4JlEtwz7BoiGlB8TQT9hG29xqu0mogJma9OQI/lkKEnPvlWRZ2VSV0/pyDfqObomkj8eaUKzy7bV7McBcc1gl/j/Bx8o3esX1Kat0mCSDbO18wYzNgFwmn1XLeIhYfSr9KClMh5h9eAiqBP7aCXqrAb6N1VNZPMrJRbOkaTLMsTPGjb8bjz1kX0s5DJTSkeXqh6AUpigheG1BmQC+7cCTjX0M+do/117wS+Bbp5mbJVFVnNUkLOEpEV19yaknxuzOG+gKbf4n3CkIzNpY0vMf45Gxuasx28HO9+uYhs3j2tzINpYaAfjBVeJAA1VXS9r6/17vivqy0o/kOa7XXlpgTlK3jm3VNtgQE9hEDWXJw3X7h+Zje3tljW7Ppnf5p1uTB019iD11F4TnZUGXIj09FBrgbN6/DQ9wideEyAehcPB7K6Cw4ev2twu5uTc/VozGuuPFt5dKUNPk+5omX3ZwEZKcjsUUvP6Y4pQaIt9Pk/och2DDLtDjQwJhIcmpWvP7ndGzVN2+3gZh3r7Yui3ssroYEqtj5L9FnMdHUe27F3SQ/YRvZqb/B2Ck9tkoR3rZFDAa8hHsQEoqo2aaA15dKar++frbCQGD57e7EeEFzr/hqoEV8hFqSkoBGjnx5QIuRQz35cphuNP7H7M21mB00bOeNbyrAaJN2MKe5CfYf1/heIuTI4PLnpuwWs3Nw/WL54vNPPDjmD1ZdnowolCyyVNLGzocVtrG9rzZDW/7h84+FVH1tXawyyxiWTXMMQnfqVBaPUnktM9/5FxSDKcCsoPvmRs11aCZ/ZJjvdEhVeiETgg38euQpXDkxsPLBsmcn1pDdRlPNTkCoWmPmnxukPNuQefWI2RNIWl6mGq5gRNto5iR2yRaS0n1iz1lcmOY2BVVgYUc0U7rrJgaYvVz6ipuUBh6cW8oO1GbfDjBckWty5wbMSHjjJERZQ9+FSyVMphVeQt+QqQGwmPEKlytAhn41rUkyOQ5HQ7mOqAu7r/5gSOQCZnko7RLtTd7NCz6uuto4EUb7bmi49yMO3aRgY99Vjld8YyWofmR6wRz9To0fetNmAacvAMRZBoVNHH+T3xp7lKHyCn5bt51u/ElVQSYerXLgLNo9syVFawdyQiIrxeI30QgAcQoVfyCtNEt4ld6pR16Kqf2rW0xpGfNuJTFjiL/0hnSl180/+iWOG0SpPcDSjLn9b8LB6DnQxLWJBAQ5oh23r0dIbx35JbwR6M0TpTVz2cep+7ipfm5FuLEKX2D2ECsVznCxK9wEEdFWsx3HUsiawgvPzSjqOehkQ7cFjMUz1lKOqiWxsS1dYfJk5qv1x2L9F2IYc1LUBV/irgzA/j7Zws85LscOGsxsXDdvWff05v21nxjtHQz5/2//xLwdmbsYyll9U4ekK8JiZihXKYyNBTEmdXDW5Gh7vy1X3oTlsPKrhx6NzAqlic77lXytKKUyBkjOi1AYGy0tVNIScc7enM7SB3cqPxP/O378d/bI09ckSRj3wVFBvBXH47QMQ5CijMDO4RNEnL2M4sKdJ8Q8lrGa3ekO8yVlcRNMRv3bHLdDcZqjNWyelj08wCkiVzOv3ZZd8FrTHsHypelG9orFZ2ViW3ae/fdrGg+SWvIcRzmV94WmFuYsYEWiUPtq7dweNdhMEX5rDU26QEj1FRic0XBomhKXMReyiRHNEtqm4BbWgrc2vm8ITLPp7kudiVw4s4JFuv3cJI47Prk8FZHqYZaYdnYNSkVSywzAdoPMiPKhEvZAa+ZDg8E0kYR1sa+B7P/jHPC7Yn0vi++13bdtVPByUjNXcpd+/Hvj5Oh9E3zjU0QEKakxXAD4fE0d69c7jzz9ZTp+70YTCA/G/afECmVmVAz6a98eubW/6/EWNUOjhFkQAEX6poMJgx7a6fM2F7YTcl3gZW/HJ6Nb0p7PS0RF62If/vDT/SR5G9dHi6izOR92pFv5BTv6tTqSyuV87uBqp86W0S0dkyjqrFcKnAzQCQzAHYJgIHr8RWBIDA+swDMxyPHOH4IctJw+/oAR0fKzl0uj0ijCwYlHNbV5EA2CL5cLci+pxMJyn8JxMrM0GJKJpIP2N2YSc6LCN8ALEclM0CDfX2mUcrTVLb1na528v1SIqybGctzABiUn49kRWVQ7vfj98jqwHHglL4nMGrpU9L7tty5o+6xQOBSHHwtRw5+tSRtdhlgyXG/cHG0KXV6GnCUnF8YRJy7dXqbSLj+MpP04TikiBaA+cI37bVBBcbGSZYzh3F233+CoT7KpdmD9yh6nuOkWitGyt9XEMG6WkXLEo3637oAGrpgeGGKnc4BkXDaJBaABNEZJnVPiYStyXOPqyV6FFceQqfqmk/3tfXc1D/urWwEk4jrJ32s+sV6SXOqdtrP8dECiKWInyrE0zWLdz4aFy7/gMJSiytDm8PRI+5aWKTmAa+Qd9p9W6/Z20qdOVszwMQn4Bf5jMAb33KOJt/Sy/rATFnfh/91MjngrlHYHmial2MbYG+BZfFkhrNa2JsyZM5M+maE5vaYKXH9vLDszNZalMmM20oMEdHZpOBI9RzJwFwty8wzw+uPWR6jbeKxHRAT80vgEUyW0RjG0hVX8DR0vQI3tS0CAqBSLsM71K5i8wxCOeSNS8YKZG9G/abeR2/gqIDawsXFMlAckCLZHEPta9jKTL8ezPHcwN0WxM0f0I/4TT41TMHxVtGSOPbohBc2nWcYW3x+tIcDwQIqdZXb23uZoVNn68LfNzA32yUSRwjcAHzrxT2+kqa1M2q00Y//elqIg/F+qT3+S4Dxw6bkG3O9c8a6elW8JSJNrYkNw2qiVkVZ8jbLGNd93fxYxAMH5yd54thkwWgUFQQ8hZWbQiRCZYb9NUBbmji040itOLxc9NWGPMNxq6jCI+GDxoBkPaTbZA1iL4fjQomdEVZngyX/E9UoyOKd3GYO6i9cbkJ1vhKd2PA2T6jKOuQ0P7lTPD+aszv3El7KuBZL9XCypmnbs69m9gRt8uigusxdWvTea7Xo/ML7azwhrHWugvJHkwzMeQDZIPW4nHErWd+BgkG/Parv9GLBqryizlKVaIHEIa0anLFs8sYOyDNBGbQr8/ZWfo1wAA1U3Lnb34BM5goaWC2BVEKOuiDuCpf7M0ibs84Y6klmBpU6cZ24eE8YldwYPvD6g3rewuv+xiyQIRjS6fFWBDDEW6Rr48VBW/DMKL6s8XJZt+wN+onvEn0swTfZuX87vpKAoS9xl0h2SoIQ6qR1xreCVmSgrBFuT7pziSLLGq1RgGCFvav+E5Ml5AZAimSP8hL9JCZJ36eVfp6RTFf3Cg3wkjj7SI3P0L4nZpxc4k4KpaNIvVEm7/+w1DPGuHiDx8Cm1XMFu5/500x68jmeE07FZ4klCvCMESTZO0px3rcTifxZNyavGMZVAFbXD3bb5Ynf7CeUQUeFXFxK4FPLfHgjLgvT5rsO/m+kFgJGtQ7Cbyjs01K32YZPaKdilH+AMpw5eg6Azr2bNNIMuSjbJic1EiHXwGukrI1ccfuMf+YlkcDfH84rK6Hih1nZKcpy2s1AK7JY5o3usMbPP50PujAOjKq6Vz0EoK/szHOuB2f+mZ5I6X1AQF7yecrnoQtPFRQnlSyCMMCjr0wI0zovcZsSBXpejIOPtYng4Q2HhnNU7CcaNIMjcj8WQoaNFEst9QuAwpV+7efA88g3MetNzXwH1CPsYcqNG7fF3tXEt9st188IsdD9Uxz4Tyd2IQpFkiC39KEx9/DtZb9c0tiSerQlid1JJwyfdemhdyjnlNbm5SHu5+H/Wnx3393ACdFsNwoiNr/Vx7jyP8kfi/aiaDyC+ePfIPS7ay0oqhNghOXMp9CD8wzP+UcaA0YImanlbgVHtvufz7cxTW7eh5yoUWFSLRq4KGVop4KG/f3fv0QkJ0h8S/hToi770n0nJ9hFskYt4RBpX2+nmhVGnP+W1rYTrPkfXmrENTqtwzREr3WmGBpE05K94DmcquduEf+ch2YvsN4C0CI1kK5RHU6DTYV1dpQ0xNyQO08GLHc4K+w2Uany6z5cvu/FGowmucklxPFjmWivAa0NTAVYs0/5Dx03nKxjiDdnf7JxGFVeHITWHKzr9uK3FekCPWJYJO9ykF2NNqqKkWihrfksXOutP/W0l4Cvobblgykw9CvWpBiWkHwieQByzh4NHfiSQn2T69Ry7NKVga0Pgy03lP8SpzjYTrBRHZpFpPph1JO7Q50YMiqBM2AbwLwwygKZAO0IuCOyXNjhzxy4DHP2w3UJVAwEN8DPNl8sRagMNEJ+H8SFxcHlhZW9Ed3zTLpvn0oL7s6RuIljxgHKQ9vNUs/NCdqcVcnXIXwzCfoiWS/90yKx6TyMalD+boK+X9b7sA9iKmdAKB5Wr2A0OwAOKWFSk2l1UYl7a6xmPp/jEMXe4UFUzrFOWVrZDoOpTf2ZFLj5Wp2p+vJMk35L8YhtOB51lXZ5TY8Oe2CDk+gVf0qVSJgPADsos5PFduT97XIJFfJXYby1/Mti/6WZE3XPPuajAjLWsIXjWMtUJ0kllJGiDdkSykcokx/TTOhYAkz3OFiirBmIs1pFxoM73zLvmS5mKAlqr8u5Fw7Jqlc/XHyvbbNf0EiQneoPsZZP2Y50NYK8cR4n7nRTXloSm7gYFgkR3VJtifkaL2sC3b5gAE4kAczRm7PrJnGlw9br9/oaLdlREJ79d1nBFwAGylEL5O3EwgeXtmQApO4oKBWbpJ8CKy6y4wp/qdn7nVrKJtHHlZskSA27r9HXRPIxvqlC11+0eDiz8rGi67HuFViOx+ECkK/yM21GaO19bxj79nEb6VMbbE8hncTihho86cOPjmu0sHSS+0pjZqd2tb3Wh3M/vw6WrY/n3CX9P3o7u/0GgDLyTsZDoIN2bIW2gTfxn2hqLlR3DI/VWGTMvHJsOEmhdOAo0zMw0msaVktgUjmo2sy0y1Jtn3qWwTPP5Gn1baoeFLkmGUYS3zxxlmJDGa95kKapxcFQynCmJouN99YeSDRAxvNjF0JiCc/wxIuJ0DSNGSY+uT9NsSsUs1rpJaMr/tj0qEWx3IJfqnQPUJ7HeGnq4BrnOn29Co1j8jpLzl+gnRnhYXOE0YuQ2Ge0WvhLPxzF9OQiQjLEqr5n6bKLV75OjocAA=' },
  { c: 'city', n: 'Улица', k: 'v', id: 20077, a: '#e8b56a', t: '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' },
  { c: 'city', n: 'Проспект', k: 'v', id: 49846, a: '#e88a4c', t: 'UklGRgwdAABXRUJQVlA4IAAdAABQaQCdASoAAZAAPrFGm0mnI6IkL5VNuOAWCUAXdlBLk+1XrKlD5To6XIeTF8V33PTPt+Od484/fkt6v/z9qL8pv3vg757Al7TusHvt+eOoXhr/x+3Y2T/kegp4F8FTV9lUcv6gJ5OH+/5eNRAhg18mWi7v8cox39EaLKIyZZY5kSWdsURGYicOcFxR+DT1xW7JKewJ6h7V6RGMvk8eBiTWLCfdvbkWWC06VAD1GkfNybAfSBxL51mfUg5MB2KsmfLkyV+89XVjKJSwzrrtK1fLGjy4srwxR6Bn1i6z36fuU3/RGHUFcrtc47EeJiOpzEW071oRQmC0feVY1yn134XNvD98Q/mFwTk4dknKnrCrHpXz3jKuemIoDknluKGgqCe8fEZXK1Q6BsDFH9mPnX4gGaer75l4seq6ThU07PLBPt2nCHnavMlpfF7C6DIV9KWYPacbk29jWLTNcTROIP4OwLkGE56izgGPYNROAG9+F0ijZHnVaiXIHssn6Gmoy6g1mL4xv+62VE2pI4IUa/xgVSObv0yXUCosxrZvejrFdTvzOihUD6sOE4mlOPHjmoQY3gnprlT9NbsF06kPwjvaDVnMhVH+eKFiWrcswJ3BHOLcbYJkYnbLjRbDt/jCYmmZHHMBuj0tGbUxgs78ufW1JdvRbKCOl2zCe0GX9RpzoK3kMiWacn50+4SKa/OA6CPgEmk1ZB1NmhJe/1FIcqGOOKfaxfcSZusQ7sutFIVm1CaXdVtywmYo25sVAgJtfUdaO7nOLNyLnfjocTxo0ytxm1TqgxDkwNF2vRwSrHqos1aAcKBV0wTR123VDvHZmr/F0QxX16/+ESTUL2ztBEI1fY7plDBKuiA+ar/JjxUpuW7+LhQwmXQc07jjQ/ZFKVVRIKmYjFF7gpKHqxDasa7rdIAH11mfuYEgu7M6E+V9cXU82evowcHYsZhRvMNUi5HksMPogecXx5YS+UEpGRr0RXTp/dZBtxD21ZtXkpvr7C6mc7D2EPvYs7S+0uYS51Fjv37m2Z0js5m29DUr+CmmH1O3lAoKontyeOmIaCgF/f7kUL/UAJ3Rd7LRdoHdy4EULMaFMOYMd6K38HjEgjnlWJP+m++pcPL5AdaVeH23zJChAAD+82b2KlM6Rrp5y4CytXpAPaj3o0BFwjiIREEyoVVTK09Gv//LdbEzeXOIvnu0io0KWOK8hkRHwTYD48GzbVCi2iwjUo/WCf+sZhCkOBHYUPueZ8lkmXHnpK/dXKAJFcSvaG8IvndiCoHdbA2JnFirZcAPt2QtSWI4s7DN+U1Ifmx1r3CmfEX6hZpRlIUp5jCB88VSnI7/3g84kjG+/2Z8IAEpZMsz/4+1mhGXVsSuGwIeJ92IqZXrZ55ho5IJ0afeNvc6rhF+FQ96uFVWIeGw9/frWv3RrGMLjl6CdL/ZDyvoPCYqjZD0udAQ7RNgHjhrmbfRYuZhRlkYPvGP9E2S/6sVlhFmSx3FTEr9+oeKCTVKM6qId+Ao2ao8Sz24WPPVyp+sb3nNPQ1HvEH679O/aYoJQjpHEmksY7wVQi1a9gCdomlEHwktcFCq7GVFFO197GIYVlm7cwjfFJn9pPefDpIr6CzTkkWNVtqGmYt0Qs1ueSxslS5fcWtmXv/79RV6kSUGFKBiL/7WOCBJ16gK5LsUK6g4eymOVF0tbrVOXbClGmAsH2LuXiqcg7rjup4Caz6YrGYRSAn2dqJZw6fFCIVK5FCaC6Hft+1i00GnIl8sReTAAFC0Jejq24qPv43uKh+91+LEWM/iUtcp8KGwBsYqSVwM4l75Ra6ijC6o94+5+hXTPtfYGXyLaBjmvq0gIhyOYzsXj69dfm544YnF54WRJCzhzV5iND8nfxL+NRoaldVGVJRK95EXOx6ERVaAtOnxAf6M4INzKBvRRDdxuWGG8d5Bgsns+3FBfMtP5NFhTRgyJDQWhB8oPimch1l44/Oxv8Z8C8AAgeGqESmuY0OCDztuTb9XlIfpMzP0sOoOvLy6N8FsSPs2Ac3m0OQp+cEKOZSbKOmMLtx6EFHqFiJ3IwE/NYPwivm0RvocniItNVBvAV6LDfXLkGH6sYXvt/VcxL4m/tg6Y6aoVe1AhCYQ4OwH/LnkU9TBAIJXQzMfivJtK2BNC5WLpOtE4/V/cqHuyi4g848d05p2p+R1JSFwwyfxYLByKIMpirySiXv5A1Ck/7GdzDM6rPVMbRB4sKsCO/+RbSU1GoYFKKNMBgDAEwaQ2q7V+ZjtutBprbHKX706+3rmukWvSgbKyAvAVAsyFzr25gQKZgwiAtHu8CdlGaAwCcFpjWsR+o46eH37UorL+f9DZw9KT6YYQwaTrz8tsMEFU/QMYDPgFq6d/oQG9uQnDfPFphXSKVHjnsV2TcrVYjQBU13gDDaOSr7rDg8nuFIHOcZirgFCTx1M2NtPLJYBbkR8iIh5U4TBcGHQwrdxQtHZx6Ow31VUc+PdNJXAow0gPu+MySdIiTefo82XcW3lHQvuP45MGQQZvq8QwFDBJKXSMa91P43egrkZaXlXIYHQRpl/xoNCcFPenEKJAvhFjSAkIBAknRzofEI5Vi2LCIt9vIvy8qeWmiCDhgBTILc+EBCAzHLiS/iEL5XN/KQheIsSqzLS6Ja05uMAQ2IlfVHu1Yz6FeAoR4ngc5t8UOl/ErxTcVo5Pxu4f9P52TG7zMgu7f7IPmlfcrkKvTh7sP8m+dfH4+at10ZDadbSwvOX1lfltreyXsrgo+OnQwqh+OsPU68amWT5i4RZ0mDOJXHuJXD6cP1k3HDJKe5DmHWfxqr1AloAhIhJwm7t0zc2Pc2BkRQoej8wzVvQWrFkCHhsVJMe+kaQAxEFvyI+SP8JY3DUBhZYxfyxPvufO11sYzsoVJZKd7EsQrAuf/ggtAGvfaee3f/suyn2S+kSvN6yxLiSzRAu/MAzIMgZgoVowCgHlgi+I8AfTBceeXLs448584tUdLKk54n2prbck2fdgKBfd2GA/HOurA30Bj3OV8GkVRQU/BIQBQy/sqckaFVOxcsahlYZFZZLWPN85VJNaqnOs0rq+kbHxBUk2ItKFhiEXhJbgnPljRVMwXTchym3a/6WHJERADPdFAU9yJ0nJaqtdctkYSqEmz9Q0zMa7ETV/EbdC8I4hK+Vl7IXN6t63dbkc6pfJ+pqNkXKGGi//ufAfS+QFB7rIprmdirl7S5DtzThwYg3A3MpN7s36U583lfaCBFT64F1+pLqA64MVZUamD8pelLvSdfGqg1aXGuztOh31m2yefoNSqqdqJ3zOlXmRmBM80LBhoT828SmIWLmdItTGhGSkdBHB2I0H91TzM9UtsI+we/03KDAUdMIiClZGnXqPPTOBOfEkGsuOu3jZRNoj6XDO/1lV7+Rtqxg6xwaIIcnmZk4PLt2PhNMJFjmMn81Qgzew/AzKae8JkKCXp7oGqPpr3ePNWXOrYFTFgzY4icYT5nj3znsjp2KCq47BvANEAWho95DVuPXVmzCpVQ+Q9jWGi2cNf2RwAN7UM8db35/v+Bv276QpW/RAwtSr8Cu84LSR4yvHxxZzSbOWflUH/v45XE3cf8TwUp1ICxEi01Md1UDVDiUJhfmqt+pet0WdW/Za/SxHfFqSk4YatM7zzj2q3tZLDr7tuYNr5I/jmuJ7xz6L/yU/X8TU6B9pbV375oEXrB4YLq5BhnjFdBVexL3lYERbCoHF6adyUTxo8e7XuOY0aW/+KYenV/2v2NFXEtmBUm3SK4hlB3xCiCz3d4MxWOVJFREvic5MVuTN36RcJBbgzYNxs/gNaFqc/SuiJB3ThSWAXFn9d2Uhv7gYFkLq9jZYlTjWXwZRRUbmHv/xBDW9OmMAL+JIqGcglx/h0QHFfr5bQej5OcF17OjSBARkH+um2BgAwxX7zA+Ov14Fyo4j4yUowfevEr6NtsG7lY5rtngGah1HLv/t3OWiU00Su8kOsrDHldB34tMKAoE6Nm1H+YPbltGAEvY/qzXf+I56bX8NURimDBgFWp0XvclU8Wbw1P9LlFbWOZNHTo4WriAo+GuskMVWwlPwtOInn6pEH+XK732H+iFw3u7mG9Z0gWw5FrgpYUfZaFkw5md27Jda3M3y6E6OzuzBnwoTZXOOL9yMRI6jtPjNnif3hIjKRwYkcMTo07QPaVSsitQmTxtY37Pwadl5NauQo4/Ov1kH+OzbCr1c9SxoRr/3Cs+3lKRxx+FHbJOjcb9b19ShncB++OuKODOqU3qSAyDyGBQjRSMp7vJkzHSsMfXW65I7czs25nGsXbSeWC7GqtA1zclqs4BbyofCLt5BH6gcpFAxZSSqADjEuYMM3LVhQhvI8YoGd1HVmv2BPFL39FtkdATUubDnozT4W4BlTqIA0pmV3SrnBfkn201Y1fG5luKtU1o8z0VP3gOOvkfHqLpaZtl+7DDRQOzjMjS7VYDRsm6L7t9qBzRxh3My1OFoHVBayzPyQWEDQPtfwLKoCvraOKo25wc5fkxiMkWyEf/3zzuFIeny7hzXyEZEbpanZJKr9I7O0AGqWwlow0FVpHBkHLciR9nR1vdqMzQu7dC3Ia9WwrlcL58bGGc7iL6Qpxtj/mClDG02tfuq0oDiqJCmn0n91Ii7mByd5C2bTFAwtnvrEnlnhU43VUBKAIGaY5WZGSlQd2t/rChn4JwmIUiahFVaB8y2elSLdF2vGNFHTHHcSx0EH6xYv/scGOOUBK0a+ZZHRIu5idDJGltL529Y6jIdDub9RHvgFC5OlJaRXIkWufpagX6Xl/vrqJIYYS8TBFxvW6cyPHWNZkjPAW4Q46j1JMr9OWuxz3TWTrKfLjT/DMK0VKmTFcFWO6QwRhlF2LgViBF1guPU3+cnE8pWETM10yzaZ9kp8oMalD/ccCnm1Twg9jlbI8hxiEVhJoxu6L4bsXhLSXuxjusLZNmCB99N/bDgA7T6hZiSYOE1Oxb6gmMOYWCn3u3XzRzG4tBjRp4EC/1ZbfEgmsv5kBbyUIbO8LIwRIXdHA3ZCsD9XkmuH2prX+EY8vbXJ7unVPbPCYLEpHzuJjowD7q8RdtHdw3fNATwLTrognOx6OLEXu2bq+qcQvlClmr3cl6CjqcE3ySomj7Sid8f1mlTID/54LGs29pcqWzq92aT5PeBq2oD11uSAaC5nVi2TA1cqAOopxhUGyilcVYoACiRRrSIrfGFIbO0+w8SXL1g2ut+A6bgmQLJxyBtnmW4M003OJrq8hNBtp3HDeIXqU71sqQkFZVe6I00iaSKs9ryHppUCiBqEwQT27xUcOhnIRhjEXREJsR/iZD3FaRJNy/vjgbHmLIO3/xrApaRvZS6Yz/XF2/oyora4J8Cg2YoBTgIyfwlCMmfD+0/gUmv0dKnduBYVww64HLzwGtYtPtz6zkQdzu4y343BukvLPJS23+/j0APYMv2StS0yEyXFYR1kaaskaE4KUghlreTjSd61Yo0y6R9IRADsEYr8+EyE5wGBhdCQe/WIlyVHnnf1B5ma0OCMlgFsvkMqiWoZjNJDuObT7EJIU6HCaGRG/jQvrpHw3/4j/Mc3sHUOA47I/ZoJ59m8+8/Rs8CQe59miZHVc29YhZ/kFmlHeWqloIU3jRuvLxbl0BIu0NlICZ3TQZMJuF2dAQv7PFFM9FU2/Lr8qkfFgr46HYtS5ECLqw+nc3zTSVFK/sLTE9ud9UvHXxXISE+mzA6TXK5F4I5BQb9Km6dgQ1uS65I3GjXltjCeUkCO6oUjtyYpOYIL+O9AYTCq14x3ExLWVAQovkRIM5SkTOaqnPd81j/vyINPHDBz2anWc7uFP9Yar/HivydxENmH+hV+/sq8K5cNNk+QJhLINOgmGvh0a/RIC9cAM/2Wz4U3q82Bnrv3rpUZzx3+feoEnrIkMVh2HIgs2s7kJbdUM1XB4urMWrJWx3LRPDQacfL/VEQrROIBKLOP/COJ7HAczOaR0v7unhWjesWxZCwm4hQYpGRCueoXoWUVCTpYbHAMhJ0aNN0GVwcJCgRP58cMdo1RUl0FzeMTE5N2bQ2IR2OVlnY+xz5k8ml9fvmpZ/3j2EgYoQwv1prFVXtYRgUVaZqjq4ddOfTfDyLrup4eA2BJZsUthAP1X2vPerT5qmbJd7W+cpFroepC2FV7/sL6efFOvK3xfoI52ZsFDNK/f3UO7MWa/yDmZhIluRKymp833e0xkRvi108RUSDMkCfAoEA/S6LiQmHFYh2IpyDUX5l33olIGJOQwjdo6LflbFuy3UV4BU+6bW4bZ0vsGbjUcMXCroklMNbcm0ClEUkkVKw9cpi0ezgyLm95c4cJIvRZDpQWHl0vVr4oZvr79ce7bB8mjoDkza5hn8ofMubBPrBIhP2vMyn0LViqxst3FTNJIUOApLYbiCZAtfvIaeM+m/z2sLkya2kQ9GhsO9aMO2j483IzXQyYiRdyzd0DOPakxKdMTNQ/5dVE/qJGv3teeynVYeG9xpNfdgmErT9N+Oa0vZS0iurdXyRqTFmnjdGxFPkgN8VirfrkxrvRZTiCDZKscl+da1YNcPRDHaUybC2G3x4wNUzjoWYrb2sTCDT8bmLgWlb+z73R4hjFL+sK20bSs2ntp/3rlbwf68EHsW0RYdmtrKdfGG/PcIeZZzZPXoJQK2pgDYWP+2BA6s48ratpA2iXhsWohFxq4g5Ho0mcNiA3pFtMojYp5eH6sg1ZTS4Zp0NNTh2jw5D4YeZfCS2AW7tWEVt+5rcJXYynncccRSMnzBMQ8c3eh2h8DgI0JlXGIb1ykaCpDDwynGQwMqnUwu26Md4/w7SE48n8Wuz/nyZW1Z9KAwPAg7b7V5rrpscIQ1Ally/IvdTNpwFLq2k0bIlZ1Dq+TOKUJrn4WBm+OdLdNQKzvghj1M7JR88QWZokYOoxxxN8BTasqZ9Z1wTYsr04sYfTkEwcI28fBqdj5leZTy2b3JNP2PrGQDJTZrFiP6lHlhc97Z6wKq9WhEO6ZwoaZewiIVPDNx2sz0Hu3cIOP0NtErYsleftMsxhrp5NyDV74WSn9ek97yEZh5HSfsWmK3Ub9bgRrCKeAd9f6GQ05ihyLWwR0qNBjp3oSPM/IdtcmyGbIEHFEVtt8djT5zNHowFImzUqHUnX9cELtge95uSTYNF9I23sHOeAsCqrmLW85s1R7qRMDAd+xl4yyEoBHDDHrQEnJvo3jMaal6zGGw8wJdVXuhSK9IG0qu0wcWesDb80A/QrD9dRoDQrJ1Vjxq1S4/vhwqucxO+CyF7JBphBUimJgfuum0H/mbwW5Y8h5xVU1O4LCTVo2uAbyLXHPft2XpHoowz8Zoj8XXrwgtv1X29iIS1nrRo8Xkorb2+C+1slcE+KQcWxEcCDefJPkj7O3VW00j3TY0qzSWSKdUU1kJYueJEiT652oHZpFthiz10o3Y8gLiGpAoOpjUiV5ht5Qj7/n1NzLGJCgc6xMdHeSwGCrebrxt6dqry4H/Jy96lz9FPIveEaOhLDeto08B6HMer2dNX4Y0fJFxiYL6hjUa+kfwfqEWjvg0B7qH/QQHdUcHFcYPciZw2kgeADPxIfRV+O0z9er+OX9kkgJfBUvOcc+9qU9xQ25wyX/sG3u4BT/gYmpV6sbv7IzVVSkLdPkapaRDC1eOW9uB25YuD93i0EHt0/FEI+bpAxImXK2/H29238e7bAyf8FjYbnFOBLdmCUn3CsbO3y2D4ao2aLtEr+trDoZ7IhtBGDXhCSe5Uxgt4qDGnKMihWGqzIYrdTg0NPn+sZU28GK6+aZm0Rwx/HKaMG9YK8ruIMgaWpm0GU/0xrrD7jcSzf0RKilEjFaL3AD6ZGBEvrSqMM9OHdl7HMhnwdBceHwspCnugP3IvfFSlV9QTDCll6RJG+Rm0772NUkQY9Vlajy3BbCyneK+Q9WLeabmglcT5qOdfXcxE5ARFe9v7kWySpga0/orpWicEKQxPxXq0E8vu37IIF/rBZ0nZYWrtE+NgRHBlhDJvrVLiyoqgpoXtzUGGrVl65cEKiRnzgF/Mua2N69JrkkvwKwiye8KwthRj+xGCIjsqphKr5DzXOEvpyW8fxWi5a96/nLU7Iv4HdO6rzMlyNcpLasmyxJSgMy0WWnPNhqQlxB3inanTKcPPPUfJ03QJuONwGVZ4ylI/6G0u9E8/FzK0+dvfvVchLxJ6IqAjT2ykIq3t/1N6NXKfc80UEsYAwnizc11cjFSpODuunoAojJzBO+rwp+wkpH28EXiQdon8GKDqRebteeKDBwZ0PfNptW8hYq2P5yRMsVQlDG5DeeNRwZz+JDdS36oVVXrm8cIuOT8rR8KTHxvhcb07DtMP/T0DSd364L8ZL6uMItHbwHONyIpZ7mXYGlA4HYQA4U88abWVQkk+tyLbE/cj5y5nE1HxJKSTY/QNx4LHxRsWQvLDwmYGK6otgKH//zIaKsv5m/0OWYBwxdDUWwircJbf14iPvaw2x/t7PxBeITmlBtYrqP+vdBo2W8oiyAkhpNfZ0CK6YkKxEY8q3FwTrn/odtKUCtp4MDXoCrOUqdSgeO+8dYEuahqTur0cxTUupVRsLv8m1wVrAKkyNAgbTZHsQtOSS7IrSeXmULWg/uy6P+UY+bx9eQ2EZtzGWSTNSXPOZiFTOpY+P/2WDLmYTNDgm8mczER94M5HT7br5yV7KrtWb6ug95XzQQrXWaHmRV2yAmtjXQu3XwtjefKStar6LNP9HT0sxnP8uyu64PR4n1lIqvZ7CEI8J3F6N4Rf2LR1LyjowfW0soo8tYuZM2x1JCpDwJEFoNFfJH+KEZo7Qqwr4kL1vIFv0Auy0qPRnIdHhNyJkF0s2LneB1LxsPkPH1JnTQpB2aHCvDXAwINGSd/GSOfGPiABoVto7Fy1hJma7XoxhJ4IAvOzMhNz9gLNmQAq1EcHLEfPEzKCa/g8GJih7obeqy49GevZbGstblUjzcMNjBrehlWJekoDDfP3sv06UJbvDFG1FNjifLPIp9BC+sVdnhOksbZcWmsfze2vhb4VSaXO44NS/apY09qLCvvBGrBw0Lv7Ck4CDAt/KWpaOOBpFrjsS9aa3WUj0Fl2XxDKu+VZDY0u5ke3l1+aWGpwQxlqdNwcU/XdJDcNtDtZRSXlO4KKkRh0pKqxF1GEam5mNYKk9YkJwAO67W0GQliXN4YwckUz4v1n3JzpQr34ZulBk1Nxik8i9JWAx6Pa+rh50AnLzPRscICTmy0lCtc4Sdh1x5f+2ZkD7QVAclbjXbIaABvXVPgv70GE3JVc1Z+5Ipso1kIDANqKR/SXhU5v3pk1yltDxW+3iePvgRwdFI6Tj/1aJ4A00itE3Y3MO/v1soHzhYN9olixYou0cvaiYoL+RILOUH6+DL1Sh3LOsZhq9PpbHFCyg9FVSs7lcjfa892TBYAO61XxKJ0w+h9Q5Yb0fTiJDdWsIW9zF9wCYGMBkfY0sSMjEstamR4GD5TkIBMyxCLWON7jH8jLAZ9v/OrkbHxKA6jDs5duh4ZZvXXDKivYk7uz02wTW87o6XYdOO8zu9vsDVNg/ufC2BA6BosWCwHM5CfxtYPz+yMWusao/T7/FlEx6mWdRGj9nFaDqtfLZelfu3c9NANDis3qfMoU+PpaLNBvigWFh5IK9uGWQSv18aVsoHmOc052GI8ag2R656W2gIr2qT+GuTkVu2mHyy9VfNp5Ri93Bu8YCa5BrO48DsdWh4Xh8hchHeTVSGggez8CbUDAU5Nm59jjsgwexCXIT8mXNpy4qI/i2OJaevH+Sl/NJj+b6eaD2WIeViaokuO7St1+YA1eKV28e461Ecgj0bBdDW4cnPovA++t0HFqe2XNpnPr3i+2yO64ihVr5tN6vVrTyNLBS2sAAAAAA==' },
  { c: 'city', n: 'Мост', k: 'v', id: 27724, a: '#9fb4c4', t: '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' },
  { c: 'city', n: 'Залив', k: 'v', id: 4455, a: '#c9bf7a', t: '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' },
  { c: 'city', n: 'Мокрый асфальт', k: 'v', id: 4331, a: '#a58ad6', t: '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' },
  { c: 'city', n: 'Дождь на стекле', k: 'v', id: 2846, a: '#e8a04c', t: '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' },
  { c: 'city', n: 'Вывески', k: 'v', id: 4447, a: '#e86a7a', t: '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' },
  { c: 'city', n: 'Отель', k: 'v', id: 41154, a: '#e8704c', t: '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' },
  { c: 'city', n: 'Фонарь', k: 'v', id: 4109, a: '#e8a04c', t: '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' },
  { c: 'sky', n: 'Сияние', k: 'v', id: 4038, a: '#5cc4ac', t: 'UklGRqIDAABXRUJQVlA4IJYDAAAQIgCdASoAAZAAPrFWo02ttrasJPUaStAWCWcG+OgKFxtcQdJ7aVoryvoF/pK+Me4n76bvcnPn60mXwXO+lZct1SjGQRb6nEYVFx1CgKd8e7ZxgdC9pGkWxF77pIdWW8XYVO3eI66fNAp0LLhHg9+F9zWYoNv4jkhXIhWzaepyjJcwbrc2y+wM49ehxfzkSUqoxEDvT7nzz+SCZKC6+MW9YAsrZrfihIFBWayYasNqwcBm3d7jB5GL919PHB+uY5lZneBPdMSnZYH8+xFeyM5tSrwP5y+4tw3V2paeBp5g86Qc7mFOTdZcTZVghwhWd//zibHNcr0gQcwbjKCUApJri1gkHu/YisycLW2y9bm8xHEMCOVlwDd6gAD+8WCRClTe+McW7Jy4VjhsTy/D5HGXkHQ59zSv1iNeVoKhwV5tZ9gUMypc+svYKeQBXLIrq2FGlJ7lbAp1/ZzJUacKXoItU6KSjPZ1UCTbK3zeAcdvuAEH8246NYz1chVVOxzj62GO5r+Hi4+M/Yy0dBcDwBEu7qxFTPcSuu+nw+VESAOzcV3fdPf8RhHgAViIv0pZLX94kNg8iIIbzS2lozBPXgojuEukkRYlui3v29NnyGZetdP0jgiui10sIbasrEJL9tXL5Xp+mRUAYxtC5L6ev6LcjpYyrQ+ycbQcIOnEIX6F9tQ1R+Z4rupp2jzH/puLdkQwbqtkMkrs91BIv887+8c9jVXHIulfNzum8IO0LN/lYtIGfBaNirETwcb59e349bAAmLYwbKLxdETQW+rjxz8NJsPUPPM3UpCJE5nOT1NzgRO6l/JB4G0g10U1FMrAHB9fS+aL0pVPsZIz33kdZkNA9lVB2x30ZkZIwuyUR9r5grbGopjzyx8axQk4ieswCvkXbiIQ7Uyk70m7dvluKZoeG6RdGnUSDZQ5KImV1hzU47iZUoNUmk5XLD9clhnE3xdqCICtk3rXnPij/NtIS9AdZGl9TVSFcfBFLw2e8ji2gvhONcBqstvYix4q7SJ94wGF54MD8B6wzWn++5xgdVGnR6HixBdc3RCo7nTH7MGHiX40+5LkVFL2o0v5CtQ/yZu1GxtkyFy+gGblC0WqSP42qdHuoqklOE3Y54ImkIg/DwoCngzkIRSWWsSWpnjBZCNPhBLYTgQxO6y4bhnYG4PD05M+nu1WOjysYyKhbjq1tulWl8ufFtWE4SnNbnNIAHQqHPpogAA=' },
  { c: 'sky', n: 'Озеро', k: 'v', id: 4037, a: '#a3c25a', t: 'UklGRjoEAABXRUJQVlA4IC4EAABQJACdASoAAZAAPrFWoU0nMjGrphVackAWCWcHERqxXhG7+5VCoH9dydBPMkxxUqH+Pf9DDl/nH0fJziBneTH0orZ41VHupVcuK1Bksbv+vT9zDRoVvG3f9Dr3Bh314giaMCG0UkXuoSRse5s82RVM/Re8Lbz0AcezZN2pNJJq6/8nDFSQV/aM0fBcHMRm0+6hXfBUomriJFp679SAsa/grz4+hBvOIbMgGY77DLCF47WeyMX6yWFTYHRjnHR9DyeWiL0tAlx//4m3Z0TFJuEUXb35SlMFhJAVCGZgtiBhQ/k6H98mPBKYFe9griJQaBmmaXEoOM/mDOnlgqmhMZV61RCfYdTDKQafkaszc+phY0j2RBi47i0qOPW+3+GfM2MDcuFHyhjU/ouVAAD+8nhZWnUb09kedpNrOHhSaqC/NUSoEaLkvVwsFGRnBuXcNeCrD0B1Zenuo1/cwRGUi7o6YcfqwbkySj955ekR51huCKwAplRlFvZ0+pSKf7u2b7g9JN7rjmBKVhh/5tACJ6QtsUs8dzw4Q0mjKsoRW7CXNJ0HzXvGuRvKlMtX0u3J3zAzmJU4PO2c0xAENh/5w1I/693Rekqpx0ZRTpMwgvEjZdq3XTOCHat1M+M6glNK4XnZv2KJAnz0wRka5IDebyHvQ5TdnE+s7FQuqM7+avGNAgcj5XTmW2AOOGNyZwM+0GpqwvJEcKEtQlaJzzkQ+7ZBNi9gTVQxosthpBhMPP8yS7ExbALvBddd2WdOz1nBImCRsrhoOhTcu8oCt0ToUtZ5H3ZmITwPTuDevIBmlWuRVeSHFGWjz9agC1fNSfNe6sHdrAGMx2tQNyYgwy+yhJF+LiS774401AY+EdK45+qIpRjk0/e00P4Pixk5bJSoZTvletyv9gpZbasL8uK/Zt/7fEYWiSuqrLRCNoGhBUjJoaTgM+33H5WuYL6yDVDeBxl4MjkqV4rxyBxxX8pFTZubGXJ4yF/ZPV5HYTMAbrCCOWh6h/b0H1DsKjNbcILFhZkJr6j/7u+HyTeCoVyMSos2sCOWuQ6MONx40oaYSSCyPVgZHh1j3ewkbYLN5DyPSugWVV+bwahN5tIGfpsFg/vinyVaUdIbkWw6IH3St+J8cAEcVgevo+DnabeVni6k6XDK66EZTrsV80c5y+2I/ACqzzbellBsevAHWTiutGUT8P7mGEVUcvZVvuwbW5xAIsPqFTXOpOJ+atpRQJaBVsYDl5iUQtRtSLxVzqGuF2ojE8u9bBMOHOL/NcyS6k75IJIuhQ+yToHcAQ3AaXMF35JLxxavoXdfQM7kphHneQfv7txA9qvSCLEvErJZxzM69cL8kRX9Ib/2VoE2jZYX75GPOlHVIiPW8tBBG7oOu8Cmtld/R9Ku9nXabSo4tAB8bVGIJC0ZaeWSahJViAAAAA==' },
  { c: 'sky', n: 'Гроза', k: 'v', id: 29354, a: '#7f9fe0', t: 'UklGRuQDAABXRUJQVlA4INgDAADwGwCdASoAAZAAPrFWoU4nJKqsJHM6QYAWCWcG+Og44coyyF6r054MNAIeaEFn5Vv0mcoGUSRegjULxrznIT4u2+ydMt2uhWXefbMKdaTUHZ/E2M1/pwwBlVTpFuUxU/xZQ0CIJayygI2xPMqMHZyg92pv+VV88KwPX3RGxCjQuEyXYMKpT8qUlTqypHBXlvxK8c5kV4pN0Dv2I+H7/DdoYI19A2lWnn17ZnxusUTY7puyDxKdd+Z7MaYGbueSXAXvrlXMKMHNeW3SqTpOm2FnsKbQeUEVe6xVCTSj2ysskUqdkSG4x5WAAP7xZp6A0wm7N3o/uXucU7j3Cx2Xm1jHSce6TpFPgCK0l7wS1fqLE1HGZ1PzOlaSmnLOL19l0PzUraZuq7g6oa4w+t5N2Jsb/cBbDiF8MHjuiWjwSltF0MYRNw81pTaxn/NzoInS+vcCIelxM5afMjVLS7YC/8ebWoEhNqszVqLOe3EoCqvjBycHDdG7GPbIp5Enxr7349ufOjeLneIO19g+geHl2Y4/RCo3/6Cm8+OegpJ+OcoRpC0v7BEnetIj++JmZqGubBTp0t1h3HTrLGAog87XE5zReHDNBuZXrjMc0Q71qnjFeh9WZ6BZ7tqW6pE/eZ9YScCg1lMVG6mboHF5pb2uC2m5+KQDFA3NPVjEpCpSrx7Yd/XcqoqwINWPz9lXFHb9TiXGsCvPzYubcXrUEzyrcTL/CwbNdSjEgoemhYYuLkwMqsIX7vkC5YcO+CQDcq2hSrR6QigQxcWFs6ikTW9gbQPx1r7nzXFCMVtGmcGsjq3jnxVoPRHMUGSSztSkHPfowM7i+CkYVGgw8IYeula2IHh5PqPVpYey0v7EgE5QpFFBWPxL0nxtNelUJNHFJYdeRHesBdZjGd8RN/Xv0HX1Kg3aWpqAv1V1RExOX2Z/qzXaN1M6ODVcfXjlqhm9P3jCLYvwsQk8/MOr5Yu+giFPDWgLZSS9U/kNTKu7kynAGzJbMQdhl5vvkSGUHvLx6KCAjMgGySlKO1LNqNRCzqP861E/oNUU5WH9XPDlurYTiACm3MmtJVdNIKJPeSEHpmUy+XjG1P28VOfoX/hkLddO4w7qHYMUeNn10ns5VITyfwrewpaz2qdHqA/OLm00akPYfvk/rZ80I6JFFaWUi6erBwDyM7RZiW94OACla6jQEVf3Z/CgZ1BRJNc51mcIvUegCqkCBWrvYXsHGDigo49OQdxDO6LevX/64gV2bNYANsMWmoIPSgagtVQc2QIEMzvf/kkNE/tmXU6OOG2dkatMKV2TRCMeFxAAAAA=' },
  { c: 'sky', n: 'Звёздный дождь', k: 'v', id: 14468, a: '#c096d0', t: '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' },
  { c: 'sky', n: 'Галактика', k: 'v', id: 1610, a: '#a9b4d0', t: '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' },
  { c: 'sky', n: 'Горы', k: 'v', id: 4148, a: '#8fa4d8', t: 'UklGRoQDAABXRUJQVlA4IHgDAABQHACdASoAAZAAPrFYoU4nJSqmJLqp8VAWCWluP9BS5ufsQF5YJu7IFvy2whBkX2R5VD4GX2DzlSrHkhXVXiDddzbHEMAv0EXGETBiIozdFKQAyohk46evpvbU83qc/5RI3xKsI4RdFQl5DYJb/yMZOesOzseW5b4h0ZRy1TI2KiO5Qh52XdSB6oAnYf1gLzzml9mHAuaBxHS6uQK+KWwtTmzhqDTmrr62W/3HL9w8lW6Q5wJ3j1GQUYOomLJx5kZYW8WpeAXSZtnsCYoluYP/NEuS8Pnmauvc2AdqbdHRAY6a4gz5jNj4e/TgAP7wjExz4Tdh2pndmJiy2VByA46rGcdzlLpKyf4w9InR7+g2Gz2suL196VELgmwDQyV4nZxcWRXgFyLdbnKPt3u1YQgF8f3pTQJkJb81LbmEUTvEsKGb+339jOtm5QItt8elWqR02UyG+PWtKDmdryIrx1ZbKugqR5mnW2GK/XWj+h1qdo79X4TtXVREAAEe4mgDzZCuY0QAg+sIZ4TWZVHVCYJsb3po+MIEKkHjbESJ6Pxwnws3pVsdyQ3Pz7NBTDO+yC5kMgwnkYwAPfkUv3dk+JsGuDSnGTADTf1A6xQw6vqBGEYNIf6SOxQ5trvtWYiU+JSK/zoojnckRNQ6xXmKqVE0PRPyXXvV7VHrB8EcJPbp0oYkgVxR9gO//NgollpqFkXsySmy28oBNIQ+ea/9czUIkbTECkQvQ8JICcY3Muh4k1aHDWYiS+M6gmeHg1azZ0c0PnIyYoJrgwUIRG7tcam37nlnkt8cL6+pxZT7HGWmVpaCdd9Tf+1l6uoct9pn8F88wKKghW42u0UKYZN1ZWn0/DElrVHCnd2asEIe1a0B0B8YhKlS5xSWFaTmaALwzUTu9N7Ji6TkdColrU4e10U+yaa6A9+rbyt/WPFOucaMvo1QixcpexLb0dtkxVhEGZoOUtInT0uk4lLYOIK4YeIqDtp5bEC3LqwcJGlZqObHKSGq0Cx4fpA3QD2ukbLSBfxgIl/UXH7BsYPQ7XCjYJZDu+WzjJvahLl884utd52eNQc900uiSslh7CJTkcXo48ZdQYCuOLdhUzhWcDsKKPC/WTNjNoLo+u3g6/HvLW+0G03TGP5wI3ctdgc6mx92GN9r9ARc1nLxccCsm9ahMnSymGGYjO4gAAA=' },
  { c: 'sky', n: 'Луна', k: 'v', id: 4433, a: '#c4c0ae', t: 'UklGRuABAABXRUJQVlA4INQBAAAQGACdASoAAZAAPrFWpE4nKSuiJFhpCXAWCWlu3sQOLL3LZC+9hC7f9VXhbZyy9FkmKuDv/4hDFbYTAVHtfLG4T1VcGHQMQxA+WT+qkYd2Z+BKiRu1w5ujH6Z3JXkOspAzIK3Yw86UXux0cYjk/Mfym43kXImCD/AGohuUduLH2vf18hbgOOPHwnDBIiIqppQbc7kcgoiJAjj1JnDSWgNsj9P7Gxv3XooWDTN1uP7UGzsl1SKaCoDyWfDhcZURRagStRjAoDp31QAA/vQSomXt87jxLv5OmnC8wvu0YsskWmk3aaOGtoo+yBij0WsHPcGeZMuNapVeyNpEEeKwnjPIOjspQSO1NZiOwLecGH+zio5a+yCxjRuMY3Xmbjl7ht5fpXz8vcTDlSTDI63NItr+0zLcIeWMzTSMjA9tc+B7Bnl57HLK2dO935nH65IAIEIyCHHUMp05KEGj5LSaAju6u4dGJ65j4g5jK1Uj179ioFaFkt/uSgoq0clZt6AOY931bvGXaHZriWucBANdF4gWXfSdr/Wvb8l77ylQLAcVfqTiXpGp0WeMnZvw2PkKLdkiGZyJ2FP1FKKkQ93a0jCuQk5MIzneM1S1nO/cBDYOG5ibYAA=' },
  { c: 'sky', n: 'Кровавая луна', k: 'v', id: 4080, a: '#e0705c', t: 'UklGRswBAABXRUJQVlA4IMABAABQEQCdASoAAZAAPrFYqU+nJSQiIZtoMOAWCWdu3V3Z49LMABb8vEMZ3VAI3kBdbY349rfUg52GbcgFG8uZq4TK6TZWc+CAxZrGzZwbVnS19a6x769ukkYeDhHPlr/U2B+HngWkFL7cdkQVzuLoOikg+braIt9kPPEaZq2o334WC17NWhG4uVJ46y1Uij6QYl1tdAAA/vRR4qKKP1YzEhZwWdVuflBZqqEoIxG04PG0mh5WFchta+nAeS8UekkBEpEjtQUz9bRFa6lQYB00ZqpsAcg14Reqrq+3vCgSFAHkAUs8KDwzZVThocA5CUbO4EMfeJkpFx7wGMEVIaObrYuaUoDbrL3Gx0kLVezDq8r+RSSK05634xSscE5KR/kF71TE+CojDfWwBIbCdjQKqigvm/mIjgWz+4INQwaY4j7ABN4HAbTRTJCpQIPimGB5jBoYA2x5bQLgpA/cL4kNEcWEP5RW5vB2zB6U1uUUhpvxv5tf+O1GwQWjWCbHmH+QHrBoyKyl98xNua7YX2V0WKVHF3P2OHFzpaUmrxyL6MJHkNU+DuwZRyKGZzLjwL2/M3B0g/gLyMRr/NBwizJthwAA' },
  { c: 'sky', n: 'Закат', k: 'v', id: 4119, a: '#e8944c', t: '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' },
  { c: 'calm', n: 'Дымка', k: 'v', id: 50956, a: '#a9b8c0', t: 'UklGRpACAABXRUJQVlA4IIQCAACwHgCdASoAAZAAPrFWoU0nJKOiJ1i5YOAWCWlu3V8Kd/5IC+gcdJFqrU1Da+v1hGv+kuxHt9Jd5OHKFCo91u1DQuflrgw8i4Fqz03Cs7oJ3i8BskixSuxryNThMAS0GkLRWKesEaie1e6eF3L1Hjbt3OyaY3eD9Db+b/coF24V6FN3xkYhOr0p9YAOVdWvbumgnwn4JtrPzq6y/aazHX3a2/1E5u+HIKSMZjO/MZrzzbjvYEjUf0ImbqCrolseUUq6bB1Se/JXlvGPMBxww0ZKDqFSzeFRuZHflEdUGbYW/rNQZbjNAxfX37mkKkE3T9A4BrMDVW5nXTQK3Q3DgAD+9YRTjs0gxyjcUlLEtt4gbi4JvO5XqRwHB1KklhdGzp1nVFVbcr4MOFKezJZMpdyOieX2ljROKfuy9JGZ+F2vFVmGPiOtdoreZIEC01o9wpbjypokni+Vmv41vFVgZ2MhgJGIX3dMI6CGZwXlAzwjE6fjP8ufpFwRIjhFLjH5qWaa/6QiSzjmndzDyS9U2Dcz72mPCn/yKM6BBAfSZwWJHrBKnWWnpbb4DQwXgdJ205YTnjhnhdsa0IriCD7R9GR1TNleHTLQ3xa2aLySJurQMmhLWmH7o1q0VrIEbpyQsNV4A0M1tjioHkJ5Pmi4SoVKcmJGfD6xhn1oYz+CXuRDRMflPp3Buw35DgWgIkfTeZzTKC6ZUimm+guZbO7s5itMmrTnEvIyDo/MiQY9ozhZld/IESKt9XDUiAxboKdqvcUi+47lmV+ex2/S3yViYS7YcIxw/Ugte2LlykFBwJ7poquX1MMtHFIMsGxRpMhYAzOe5rcSHoYBQUZiTi4GRodPuMMgAA==' },
  { c: 'calm', n: 'Тёмная вода', k: 'v', id: 1965, a: '#8fa8b0', t: 'UklGRkwEAABXRUJQVlA4IEAEAABQIwCdASoAAZAAPrFYpU4nJSOmJBK5yOAWCWltpTA8LOmPsH5whiavDgxvJfAAJFmK/SoEEaomBcwdx8rbx0QA4fcSvACUAZx9IkWjtqTu1E0QtXe2IOtS3/QKBERWCEHDSc5E9M6v4G4W9/bf61qHe2nlJu5JwEElJlSxOp8rCZPhTbbcGHGe0Dcj6AJipkt/1CLY4ZWG6jd6N/RDZnGgBztusYjCRv8Z0OYqW8ViAjU2wqS86+Fg/1LgqQJRtRos3gHoCifLguaAs7uYUqtwC2pFkBefHWPg9rAe0Rb+3oGkHjxrqMsHotd7SNZonlTF199jZIo0Ypo2In+m5OtFuRt7NM0vWcLkV0vachY0T/mWBtD7B5ydpIk55AXVylT+1gAA/vH0NKAktEqoQ1tgaC2Bf2x/wunPkna5+ztDWcMTGrbdTZkFy7MH3QHidN86+hHaFH+k/GPx/pakFVwELsIiuJK8Ca6VvxDk+2JvM/kWMSBwZBmb30nAtH7PswmhFN7dWwM5K7QEEDo8CEQEO8AIVoBZZSPKIyCnBvmo+8UjDLqXs9zqzAaNqAtnB6QZzXEAHgbw3iXoCaPz6MN6PYvr+Ci13hRte3VBwh0XxGvvPII4Ic4jBWmgJdCAYu2i8i/ZbOHE/YzEqUhiakjgAH+u3zWVqOwR4EHEjLrgNYA+9BcgB8fEr1XjAIDeRxBeidbgQDhuVifby7mur8i8zf1ZV3RieLYg2lovCKgRa3+VOdcDKhFNgFhEeI3OMXmOi708Op9JhcKaMsdH4DgAjRFBefcJ7Nov50T4S4E0wBVRwKJ6H6HSSEszEFVNMBBf1G0E2V8e79NpTTRmkGbLV96QeCCeX1Y+kwh/u1XObHc++hy9zWCIXKqGDRksfn/elmakR5Kca5JTKXQO/fcVnwe6K9oNAn1UFGEkb7Xy0CVL8b9XcWDvGm7sKY/dCpfz24mrSuxN2UeY3XC+5hLic3Ub50Xl5J8G2PcJvTse9oPhYHUHCr0vycuzld0Nqf0fv0G4Z+AewcdRkLEG5vDOTa6uVWjMj1S6P2ILDWyfaya+urX6SXKdhvMOx1uJ/X692OLSz1z8yiTCFOH0Zlmwe/VGzMJaFbDtgn5BPwnIGK/TfDKyD2jhEdOo2pZ+fH4RWybRqef2qADSrayqhdj5B9za2Pk/QE7NAyfpEFEkT4JUSPiSo/66IKIpPsGyT3efkOjjvSi3EY/XA7hyl5nWtL/Q+NXj/rLJgqFF2YkvP3C4p5Jzlk4asI+lK8plHRz92qCvPKa9nGCPQ3le5UxyomU4UsLU7Q55eodSnhKhFkE3xwAYYa2W4fTkSmKM6AGUu8LQl5X4BMnU4RGkLkEwloQ9A89DzlQyBz1Ydf1OTfkQa7RwkGiPtBAjMDHQJBVZ8jqWaYkbzqRFq3Sqfq/VwaJLDxpdZWWckSKOuDgAAA==' },
  { c: 'calm', n: 'Золотая вода', k: 'v', id: 27753, a: '#d8a85c', t: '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' },
  { c: 'cars', n: 'BMW M5', k: 'p', id: 17888840, a: '#4cb8b0', t: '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' },
  { c: 'cars', n: 'Mercedes', k: 'p', id: 27517027, a: '#e8944c', t: 'UklGRvQMAABXRUJQVlA4IOgMAADQPgCdASoAAZAAPrFOoU0nJCMxKHPKkiAWCWNtbaWZ3couzX/ieB/iHD2Q4cLP0zfeVrStbjgWGho47Du5WSM6/L/j2UzlD7KOjpfUwDetpv4n9XUA16+i3RD6z3ozmbUFxgJ0aPaQ4wDRC/QBdwB5zey0u1TI7FZTbYjqMk+K61ZVLtP242dyVrWkfgM9Z8Xg01nvjdhWyEl592uXiNWDYbtiQBgdrW0wFVWN8RaOrp3+oduQZV/7yANz1XI0WljQZU78Sx5NzqeFkd0qN+DprBaj7RrLAREXJMpyaDURXdGm/NPyK9vnLkLk3Ts0AeGQtrbIJx4Ypfx0/wodH4dx658sChxg6l9HaK1zIv9ZRMIoL5zRsyprlLj8K3QhKGqnXAj+sf/Y/ySnN0L6iSevJ4Qgw0Az2e+brmPv+Zwd0bpxY4Td9Pzv6+GyTAAL2bRCakiiJl7YQijAhB2mlPCPQPSesaaddV+o1ZWGGMUFEco9F5Bkhd6IbTQGG3+3VaNaClvDfXTliBVoKRweFqI0PkgHlz2heiD0SdHZGYfZUdz1D2TGVCxnbYE8UfxtROO2A38ePEQ2BTbJouwWo2VKBwdE+uGEr8EIbMMxmcMscPE/Q/Ay2AQNIyu1bwRJgDFwm8qv8Zef4wLwam8Dc34YTVTAA7EuroZWgA+azhYAAP750Gh7cgC3RyQ8p64JB+K18nWkcjsmUktz8/CyNeCg22Sn3mKZByqRFSsI0L1uGcRQj07ZhqbEOEwfzhDnUcu06iVaFECQOT3IaNPxsgZQLDFFUgj8jupM1Hqga83Ggl9agdM7AK7EOlfMIYVsdojkGKobsCOBGFgEq5CyTFxnHSW087EUrfQApMuXiCd+qO3Saj93u16lhRS/Ou+vUzldSmI/yaCGd1ORoUq1piDTEaRuPulrr4ojSo7BLAtv/73lfWZvPAi/uNfZ4AW8c+ZfAtB1fmGrSGWMvR/M2j6mZWn8Wn3yt7o4gd7xc8YiLojUVl5zMdY4PXqYr0ef/eoYbWoJfcBe7LB6sBNkkvlx0nGHNShSodlm+VjOz2jP5dEm17mt2AfowCmnt+zOjxv3B+5pbN8IXpzB6aox2MRYvQYn6c2M9MtQXHkVBV/kiKvykc/Dtpk5vHrk/pkdUVd4hqWmQ8fllLfhdTCNCAwwfm7jXGyHd0yDzEIQKNM+m1qoOgbZYL+qL5zACsPqa7t3RSTEh+sk33ZxmxJH/80dwN6nPMXELhifO/5mZmVaFpcIGvkc60O6kfbKSGt4zLF4ImwuSM16l3oc7zXW3AG2GwDJWo2qfwpvdHjQobLYXfeRNH36E9JGusZUJH0AL5zEW5GbTslg4Ck5M2pSlc+QJJdJkHnmv7YhsXrQPWNuGgQl3c9A+EwqL+LAcTPI76SXiqQFEBljujB1oUQb9N5PwfHA8BPi1/Ld0JqmHhl0JIHRvE2teWgXCQJ5sfIa1by8DivbdV2lWXnDrphasYH3qOqdW1bAQlHoig9GL9s+3ehGUoAOQx344EfeGPdmlVHG3VFhASdqpJtcSCYmbbb7QysYEaUaJHZ7Pd5suodGXNzrBufxjJWUzXdzy0wZcN5fRrbWeCh0ft3UJoj1nIfyewCQM0+B352FLNRX66pMBFneqtSZ0N2ySsmx0orVp/UAEjmMhFlE2A/Z6VItf6DNYTXhh5nF4tYIx3LcWAz24DgKu4WHJWqErl06l3tqtBC7aRFhDOFBlbmVkN2Nx1jFY8uNNgWMY0+CnoU7WkZJVrBz3nTNgSqTzxF5YujTIy4lCIKFlgRVjg+SaGzvTQRx9zyxOOQcaYfvs7cm2tGR5ra6oPlxHP3pKfM7ueRfhuzKUArujsVLWVELyOSMKiNnGm/gbh3ZqAlskA56B5ER7F2lsV6C2IYIVqKRzc5ukMfJywl6l2td4k5VjrjIds0g8jvE+jPpDq6b5JTJGuOwlJ6W+dF31QlXWviMiOdbat6Tw75AXAE/Pzb4iWINwzbeEtx+FPAtLqFC1oBaAXI7u1KWL/h2v0wGeasIrx7Cw6Jq1ZOppLA4XSi1GfCY91OXt145OMqDCWBzmk/0XxhcL8LV661mkFqttDjjRAFP+O9vPn2MjSRQol8KqpKP/uzx/7b13vLtncSfk/4ExkCxBXVJnxwxPDh/ivIXGBSD0i4Oxz+Bt/kHw8m5CnTVpxVYEFfXIobWGQVhMkFowRwrc6iFzDKNxDqSUO5hMzOoAPOUTw09cuBoZ6VqJR44POCfu0USXz/3fSxKEtdxt9Bz9x9sGJmLDOZi/UJIbjkwKs4jDiGoZW/i0nFIgRxL9sjNVw3ewJJJZK1wGu4Key9NlXHgCalBZb9ayiKA5vhXfFuZ8ytVu54I/j6wye8t5U9trEJbfUMbGARi1b2JU41KyhQzxJvAaJGXqg6f7yVF1LmFo60QArXvEmWy9v1rg3j7RK5kwIiDMGEOuLU603oWeRG/UCDJsikZhLLaYFyOOB43Fxl6a623cHMjiwwaqaQaW6JMS4SmsTs9OynEem3tldSmYnSSYdQPo8NmW0eZkmCjk8YNCQRAtzPaRILgq6SnmG37Fg5WXW7VfpNJa21NlSLFkfX+V97TtrVxSCUb7qvFkJZBDm9Aq2qJvxeFR9gTFKNUG3s3WUvbeCSSuPQVF7LWSvYKz0IxfLZc/iEuFS5OfCHAbNNybVAdS8tfQL3fFzsLovfbrgzX4hTC9/89ejEbX4R0ZoxICiFlxqI1t9OW/vQRMNATqo4eqtLTb2RWuuTuvhi373dORVfnYzWETpIjjSeoOYf7QD9ZQcOIEh7Pim4n09wDVlT8avJqymijRc3FG4m+qrG0/ikeC1XqW0qfDGgoKujbXIrjJAwRhtgXks8lBaLCi92BF13xm1aD5kX6xL13RXBVOS1pbXzZUybb05Ifv7gZ10VpQ2CzbuFR9ZmC1O4TR/E3tIbuxeuffJIp4a6w3FisprKCVLWikzf23TXgTsX9GnzBM/bJOR2GJxLoa39pSR3xSVnwQRpqMTCeKC7sK3ETOjH29Spn9JOkkDfc55wD9we83fj68LjjJvlj5It/iagJ7ckLRwPkbPOdBfnt5u98sjoxExTcwMM0oeLTHDCT32AXRrQvdBRzMr72+kR2+2W+cPTWFguuRI8p9lJHHuMrH8pTohSC9fdcwcOceGgoISi9NOD6nXtXYEKIpYpju1zPJpoi9mK6B9mp4Pz0ZwybG31gPScffJSjUb1HxmW/NhQ/hkRF+0T8IxEr/4rl51iMnKgEZoEX3gPCFJEwOkziqY+zrXDfur6n3bcBs5Aak0eI5/Ot7dJQUV7eotYm7Ub9YW9Jmqx9WDKXRknz1rgm1gcHJyscUlQ6dQXVUgHSJeNRtIXcrt02N3451ZFhgzPojyDKdreD8ReRfgemoeB7y2w98bM9Ou+CFN83xQOVl83yAvfFA71aH7ok9rzzf/CZpaAkq0JIra/8Jxjq4vuGQrDC0Pzh3+63nbRqgItrY/pb2tvt1btTP8vgJCQy1Qg27TPrd8wIKWF2iSMZEixglarPS6IbUU7/wRJYMhNkEsauHJog/HGxIOQ9FrJqR+eXiclVAHG4ty/7I0g5/u4uu5CtxEENjtrr12RXwAWl4CIzuqXHxcPMgHrBKNd1gq3e1As9ceNCwJGgZBrYH2Teb8dtBq1dHTBODn9lwumac+ZhhnvgodIUOt1WE/BHRlnkqaWF7Hn379ANgFv6jiqUxuGcc8Avm5hM4fWSidQwobXALRCdx9mkR1EIbltN3YgRovhnEq53PiGRCkJqoGYy9Khzdjn1r9imNkcaHqJ+HcgKoutHbYgG68H1ZLRbALgWsd88cy/bmhDd+2vAy7bzj5z6N8WbAxypGHnxqLSj0kpQNYTmS3ifmcDmR2RD/eNTXscUveC27EXJXkd27s0Yx7vTyw9UDmHcf50PmpFpiM3hTiBtXp3zvS8ik5Bf1cOKkEJbZTy29bD7o1UmG6XCF0VAhf4xnqXZ6PnW1yihbQH/piVxQsGLSRbPFYYpK8gPZOvCn3EkQgTdSr63tIBOGWnoQpbjpg4A29xAoaSZONYan3fu0IgUUlrEYzZOWZxcbWyeoQoyaUry6BqDvujoysQH4E+8vZVZTNLAuzITHeX21DBhnEC8zLVYB/Mca5vZT9Srrmh8ewCC84PaGw5o/iPP2COT8PuvuVhg4KEWHI5EVxjp/x73K6+4ARE8N5+d+kMw+IOVSeuiUOWPuetUwTB+v8SaYXGA9XTdD5bYPlVOxq3yQQZIVRMqX6Qe9x70ZWTyYGYW242GI4VfydveZKsekPLILW0zxkPFf+WW4bkAHt8gRDS1izDWLI6sz0mV9zYX+jRKuHpJ6rbHFxxaZt2ynh0E0PmCTJZoCwAA' },
  { c: 'cars', n: 'Nissan 370Z', k: 'p', id: 919073, a: '#e8604c', t: 'UklGRvYEAABXRUJQVlA4IOoEAABwIQCdASoAAZAAPrFUpE6nJCMpo3M52TAWCWlu3V/RYBhcHRgZKL/qskywDrbIExNdbChHPrzjaNJJ0UWcc/uuaIWHOJINO3nG0aPO0UPvQYeFRmNJNp8/GkZ86QjnLWoiSRMk+LyqY6jDYyJ+fWsdtCerePpkLbiwnwQWzck8c8J3VK7099urbqPDqbc/Kqs8sb5cqd0e4hIHPReUq1L7Q0O8Am0cOki6zeBuV34LP1Vid2MPL21Z2uIiglbpsG1W9HGDnm/090G3pW1ntlrHVA53RVAU5GpRzSHZSnFoigXA3zr9jaiv+zNfT4ICsXnGw3LCsMUtl0pRujWeT6qYqxCOjEBqSTopEKU4s/KREoTmFgAA/vjO7AH2X2Adk+hZ/mb0nj83GnEtYwf9rPsq+GxEFv7qj7Q7fUdF4IdWyyZjiT3wji/QYAp/b/KkeqducB8Ry/FZfgAm0TmRN5U2zarcf0fxdcHjjhM/SwWtZjJnOH8Yi0Q2CUUY28cPn28tPLxRPNAGLWf79jGcsqbeVfWJXqURdhfFrzx9V6EYbl0M2ik9SnZQyVf0AXb0deemnfmiYtpzIPM+Vld/55tOhKAH+p+/QapHDD26Tn+pzqMbmn/CIBrMMfeMyWLrQb9ibneWiRWIA3NM8/j6fHDrkHYP/h5McWdmzkt3UNzvHSOecbQ7wgQBsl4caF/HJO0efktIxtds/eVBcALD4/QH80Dg7geVER2lJ9lwCZrsz9OXRZRcSh+6OiMFtm7ku4rT+6W4usqvAust0+roSabrKU/KeHnbUn8LSykhkeWQ9oV5WZVNOs3447+ph2+Ft15pGmJ+N8xqbyAoDSKg57NrRV0dyLMMvHoueyEY44yihiYzfWoEUtqVGjhuMKlt11Ktj+nwSIrQECRO1mgCzOzmqCImU7dcF3Z3pMdh78j4RY3DWGEuXDLhOdMba2r7X1bVExIDf6Zd72IT0VqNEL4F5mCMBbT9TKkVscyo/fuWLChFfYn7tOfI+VdJfxt//CD9RnYnXj1jE/xZUKT2PSTd2lO89HQxQmwWnU3MhLYpb841dZnSxwIv4OdOKTbY5o8eGexHQrevL2dQ9/W2naHgrRfwTnjI9hSDOFNPdrEbmII9aD/nJhfHGWusRnrn8LEgUsw0zpBN+PqzbkEd0sIQT3p2959lvqAOXqeq79z23M5ZJb85nXP1eFEguCcR6K53w5xE+1OspAfuOTzfY/nCseYFs+Rg+/R5PDjQaWEHeAcj3kuAKvgtdfABujF63AjP8gDMv85d6sAZtgNLrOcc63gqHglwR4fx9p+r7F6IgiggSIqgeOmtbKwkaLyQzrrYO7X9qMjr30jI1rTUrQgRh3nwCPVzZVBKaT5ffesM3VXaohbNhm79PIsY/PAlfDVs/7tX9w8pnohd8h7KtTOrnRuCpSvNqOjOLMmDqNV1Q+KTCOCFjORsqJvvC3yhLgyoMAhGd+g61/x6qn34Z0+HI9yun7L36722iE8BCbyZn+NVscA5ywg1vZ2gKlNa2Lre5s8es1Lp0XywFQ0ZFAv6ey7Pd0XQv+hEcJ/2BsRIZCzD1ffJ/cH6upjuWFFjfnJc0gOlsuFPBrmSWwRf1FQXf7mpDsHMexv0rgxASrzeeJMpDUXOQGzobQy0NlOsCkIxdyP3hJoIAAAA' },
  { c: 'cars', n: 'Huracán', k: 'p', id: 27968215, a: '#c0c4cc', t: 'UklGRkAFAABXRUJQVlA4IDQFAADwJQCdASoAAZAAPrFQok6nJCKpozSZ6TAWCWkA2MgRpfL4EsBvrQYCPD/pRCYfBmf5cCkUYHQH5DgcDvsyp3acdhCRl56K8/oIQD1eDv8auflvZPamJyAo/QfyqiOO5DOLnMfEym9kTrhVdATNStyUhUAYKAJTwnQGwIqNSJzgwPXKHArThRyTpx6izGde9aplg7gy2HbYziY1ml7bWVHq7e3iFFnTgwiJCcKcpbYRULa0afQicci6387k1Ml0xqsMMNg2lv+6y3zY7NblysKJCLeOUOBWy9nuYPWuP0Nc4+GZ9KqrcGZh2REzFf3jrs7QwqtQO+MFcCz2I0ywkxBnOW1BHWquFPAae4Wmlir/S3+6W9L/gw2tmyvAhc6pZuhaTY188NpxT2sx/J4sQU9wpUzLB49BkAAA/vlmSufhiYwE/31vsRIdIGquBZJjx4MVox3W8Vw288oLTyeVS97AMlkHwMToiCcb9uH7o6wwd6VmtIyhRVNK6k3i+6+C6WvldHQBGEkEPJvwRn37TPrHRRowL78CLllVCDZs3mPh1UoYUN6wX64X5JnUbNHW9HRCr1efSmAT5mRrTUuHqOu8HUeYH9T+quUlPzZs5yiYKRZcEs4m6xG5HzqxXwOLR7+VHfGJI9oAUXttkZsbvnoG9fSKu+uQw61CIVOWpodlHNQLFC9Qx/usgoCNdLN35jp44eF9cs8zKQBaL9oymQnnmTNxI2Zf1Aqdoc5oTo28xCTOAY5X22tpJ1SE4nvbHLmnUuaEUotXWzXKxG2nWMgpiyNzWri8Dv9VjsCgHodwq2zAFnbano8sBO1SaKlzewC9pMU/EbeXE/Jj54Dv6aG3p1KbtbNAKqv1rJwQsCwKhr/0PwJ0J5UikdXvDK83v6mKLDH5uDkARVGDB5Mj5hsdZY2KWwnofuCIqCUaU3Q+vqZF8Bjn8TECYxi6o0h1aa3yu0VHnzxB6dJb0vrBtcndHkOAyYX0SLamDOcCCdRjDgbDRuXGJYM/NlWlN2m4xh6X2ZjkLGolNQB4137YqGoxydosk8zTk0jsVinmRWZIWGMdlYrtf7egeJOMCwxiICJ5A/EYxwpZFZ+5azUH2b3UwuppzEgH41VIHGJCqzPoOMEkoq7VbzJiAipdI+MZOj7yX4XSLppdEWbXB930p43i33cdfTaH4mMUXPvgdNYiaOCzmnMELVm0lDJTni9VIhEtwB4pea2x61xZWS7UwhHyhTQUzSlyfmrRlxmbAfzs0f5xWs5Lvdy/yxJeMCxbQuUhnevBzWmYLtwscAC0WMPXBQrGPgIFMR+8exuBJNMv/Y66R+7AtlCuLZc9bp31x9gPqwP4hH0Ds9aRC86nfPVEyK15Im1+vaX1bORgu5UD2jci3NvedaIEiDjppZDx5kvhMvjUo/vfzY0Ts3Ck7En+PY4ImF3ifVECvvH4XyIeZkKLijJ0Rnqc+90TgqwmxbMjoWQWhcPFActrFVS6dlqL38G0DejE+6Hq45YQ1vUvlkzQoy3rs+iGMkLVlMYxQC7siVqaGp0i2hLVwFwBVTpe7D2Tu6/jmG5IaOGX4x1V4WKzg+nw6pnHUAbAMO7LVfCe+Z+oFjHrY8/5ecuN/VGAL/hTV4QSY392Ak+IB2A98+iKlUu5Sgu+YP+P+c+imkv8nr4KDkYD5uwk0ur6h2zEAIX3oUtT6opOcsJXWoo2MlAuoNiqha+du5h91xn6yWXC/K26RwDCe3gFwVB8BQDDHkaO0wwRLegIDvQBOJFKq4AAAAA=' },
  { c: 'cars', n: 'Lancer Evolution', k: 'p', id: 12590851, a: '#e85c5c', t: 'UklGRoQMAABXRUJQVlA4IHgMAAAwPwCdASoAAZAAPrFOoU0nI6Mop1D8URAWCWVt6FsTdLhlamzpgG87PbKeNsw3llk88zmN3yFoF/RPMLnYfYjGXwCdoCQsaWZzQh8M4zoZr5fg0twtNnIuh23cP25tjvZsAWsgg7tUwaVp7bWBCAwX4iX4rDmN7dTyPAcpJCX1/NS+3oKNsLHWN67c1wQ3Wo8iPAhXWemF5qsuzmFFmE740Vvlol8y0PlKKbrRdigytj+CVr08nxeK9JfXyiR36rsugJy0JbPI65uSatOw7yq7V0MgJusROCejVcZ5igr0j3UekfrbpI8ZeHFDPZq/zptviSLKTop67zZ+oN3oiUPTS3QrkcB71PIeNHx+8qDkLQOwEkK0z3zOMccDBRryez/7p63d/tbObrM9LYojFGu349IrH4RqmGcpxhhGBECZ3f7s0Ly93b+M10nmElnFmJ7L1IinhotMtm6zs6DgRlfPwKObtK9CvWDSN5vK2OkZwCUKRonkRjnQWTD4FID0cV5pmGuCZfAAT44IDlOvU7e7b1+/bgJDlc84+/uT29R2eu23kYVxZTgedWyg4ZRwtS0RpqhjDQ24YcnNvrwZKE6tqzRq99f9Ve1Avfwlv5zi7/ZSeaOB5L18Sv/b5eF8+XE6ZohP5ouqJthyxo1gE5+QN08mrUoRHUHdQ7IjH15CEBMAAP76W4pGjGE7iloM78+dlldjzytmiYJMdcbJFAuTqkWdK/BlymJ/681RgJ2NTcOZlq0y9rBVE5lFavHk6BrEzy1sK9uP/JyZA2ITzXPHbhpm/19HTfmbbjELDo1HgBvaqve/fMVCSAo1edGRbxsnncUPD3YjjK5YJnc8BLOtGYRbuA12HR8XHc+scB+Lhv0yPILd7p5hK8ICcLAB8XVEsMo9eetw0/mRuEE7vIcOmVtSyEAvnpm+DodvOFXGbO4rfSxT/pUcGZLnomyOZMdAWwmBPHeBLazCyalbGnhdToe3yCnOeuFpFTlvag2tmcVv6NlZ3RfS3L/rYIjlTYRe31T+trQwTRqWqPbwpCp2V6eUHUKisvSvWN1dcLGHkHCICZDLHesPGI3gTPfT06LFFhIOa3He9YPZhwbJQL7TD+4Wc6VvdNDqfq5FUg3LC0X6GLFNDCbRuLeXor5reTfsAXSQJJYKQtgNbQiS0SBWG2wFgJApI4A76MCQl6GGznaG3zajuLdOt91hDy+ORjg3Qz4CLB2hmro9TDJppwL4vr8+a0bRF6eKcfid4/z8Tg8ZkbwV5jcq5cqoWjcqtkL43Lt0AQBui05mMDaxcSVttnpGKGkkpEMNojwmUAPaDBbeIS8Iha7g+kMFEBnvosg4kkjcq6RXxgOa9e/9rijYnEyWWC1kNWjh28ePDx6EiUZT7Vl9mSPthF/ABywGsI/Y4cacmf380Mhs0exFHUMuugNjFU+in/e7ws9WILgqpIWMLr5UBrKQES0fuBZAb3qmW9fllxoaM5ckWlz3a5rOI1k9AkHjYTe4Qj+XX9Aay67uOkQbM1fu3hpandxowWgicFuYT38/FNyqKVVpWQFDl5s2ql7jqBEnnMMZTTWIphQY003McsUxgdfnwUlncfv8AtzdnunhDHfa0++tQXJ1+KHcnCwj74SwEkxcBfpOeOW/boxeFLwVxnve3fVcKtvBtUbwi7bdSAqpZ9zVGnt6WAFBZvjtJ+5oTezReaPW3KfAG2/cW8ni0WwWtYgm5MYFkL2+fUBXlGjdmvoS4F/FCiSosaCQeIXtVef3JkMAWoeYXBF/XmOsysS27ZGEeC8uG0ih/pB+iAxUel3QfK+ujS51kUQkQcmJ/Scdtn9x0yVlKrxBrcz9zwOZQsJ5FfVZHrx7D7+P8v1Frv69pla9fAPwZyToy/wxF129MwsIxP7/Ul9tLEHyP4iY30RmUT2X96D/qrorNjr1K5625sQG1/kAXamRCcJp0vJZrlG4zb3AxUL6Q3w3aejTTdteoE5EL9WlAOUbypmod4z+etoI4CzvIYeA8g3fWk/8+Zeanjq0i4xs9nUEECG3Qm6x0yNrCfN0X9ofzT+K7ITBikIvf5D3tKT9GNOoTtVrfUAFhVi3eNzm8NNP1N85+HOZ+JtXUj8Z2oxtTIibKSp6EoNKRh/H+SjCuM4At3wTbu1L9+q/J188GZ+Do8jV+TDtgtbM5vE1hzMDfjDMg91uu+G0ed9FqnEC6nhNOxQDYrywmV6mOrgTRd1T5Gq8RRI+blf7lwP4iHHjVZq9ciNUq3/UqGC+f5kdYf0vKujF42aBn2imBwRgd6vlhozjdr5YdfokTv3IqX4MgpzBG4n9i/S+Ytq/c+/0+IZV4jAPESzPAg5NbvGVW0/s6WPPQc8jVRyZBf7WLAkXiG7mVjHvprPbNdkU3VUgODSedlF336VEpj3e1VyE7BErcH/HOFVxyLPgY7Qb6L64vfoWI+KRvEKwOYB29UIB8Bpbz7uMmzG3nUYtnqo4OArcb7Y4ppB163qKDLumj1Z+SDvCAjujuePj9Elxi4ams4h6tj9SlzcpGtiun/L1bD2lXxS43jAZ3+yA9XVuueLeJnFArL4Lti1scPtpfppq0BaEXClA/M2lbtlaqYEec/sSpGX/g2TZQnAOvSW7PfihPjMPYqjm3mauKn6Rg2CIcVP/2otu+Eq6fzA3fx5qa5OCBx6F1Ookk79iQUJNGBFGYQw6TGb03nJ+/NILNIpfxt9k5XCHI7zKvxgC28A21RiWMlh43AXiUAhfq/9hghrIKT8QMB86ENkPHIzjdeCUTG3jNEkSxXL+qKfHGOj7U+ONKWPkc+NWGysKVGyfHUF9Qap1fBtdo0wb/bkl6fxK19U1r96FDicFtuw6SNBbfLzJhK/HtRebIRQiUxQ15QXxh7LjerLFezC/Zd4U/plynUr3kxQ5oZcqbqSl8Gqf80aUMZoVT5r0xEySurbM1WAImph4WBGmKrtaYQ7FIDMtHdh7fG76kUJ7AAa0SDdzjHHrB8UrlZ7jbPx6zcmJm2oW8ZGBnbuv0z9nEUqtIHsWwxHQGlx9LlzP/6hzazvh7gkkZfO4en/6PWzn0WiT/oj9jPkjrim4nNcOThkjL7VLX0wD+yqziDEYX73ZtmoezAYRiLRQyx6hbSotbHxe0dub7MBH0MuNShN2ctIcKMGZjcs1MYMgkVyzRzQAalo+1Lo5Iprju/NddCPIJggIdzqO2fHz4m/omB3HQ99Z157ns+QxVhsSlXH6HZaDMT9yiAiRc8gYV7BK2vQCfG032rgbKUay0kE9nDBi9hdmitpmomRMuxNnU60axyy2GXaElctBmP5h9tI+uHpHIszjD0kuFhoVHs0IFwbVEER+9nXSajNUg7yvemZIrki9lnxfyKENl2XVt/0Nsm2smoLxlCnxRtOBXj34PFyLRGhraa160OqXpBPRiQ+aDLEpSNkpkkQPZBzz9jmAL1JtPnaYNioZ/edJ7MddikAzyiSWOdi57uDAlP6LkY4KjJngViemTwBagG8kTKd/rl2cR1Rrb7ToEkSCPiXrjmnAKCsuapa/bf6i6Zx5t4zAP3i7Vcb6Gj1bR/hus7ecP5aJFlfBOkGxOu/aHcgY8La2otvc8sLI2FixG2hsjkhPvXEt5/2tVLNkvsSPflDGE31ge7maB7ENmG/yXC78djsOTefgoQ7p/RYCtPHZPm3hYUBcJYD75Xm2GmqBgjB8JMkBoaSBRTF0BgXM9FAD6Tg3D0ykP+oHDDB6Vx3HKSTJPPXgay/k5e6H76hXU2mpZDZDj2Vv7OMas3cLWQn5vb5+oh0gHNSSSKkjuALZEpvjXgusDi42NOdOx5iKCZ2K/9zqfmA66nwUViE4x48yE6pvxu+OaZHUjUBYSPsrLJJL6wajSGOPbPqbV+Asn6Oew5MFX+a8wD+fjKD8B9sbyGzn7GHrrtjts/Gw19Xtko/213S/bV7dfcNuE8BigrLlSzqGeumz0oLrInxXYWrWYrdRlOFYObReMojAmly2z+H3CEqaWy+nI6HcWXW/Seifnoty5dd9MtLAD+Ek12naEcNpIGUz6izkoHW3HabLZ6E23xvHQBuU1yEsZWGIY7DWGKgzZyO1U2HqyIZTUrrjBaUiGML7bLGpe1BdHHiMCVjoxwZFXFFaA1LWrl2QyPNZ8EIz4+C7fSF0Fr54+Ih+degpPRtJGYGPeiVIwrtzgDryPQKPCIMRXGsejNoUsyIyCtS7GoxE+a+F8HVRdkF7RsoGHADFOXqa/AA=' },
  { c: 'cars', n: 'Заправка', k: 'p', id: 13010595, a: '#8f84e8', t: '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' },
  { c: 'cars', n: 'Сходка', k: 'p', id: 9661473, a: '#e85c6c', t: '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' },
  { c: 'cars', n: 'Aventador', k: 'p', id: 8664298, a: '#b8bcc4', t: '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' },
  { c: 'cars', n: 'Огни трассы', k: 'v', id: 4067, a: '#c08ad0', t: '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' },
  { c: 'cars', n: 'За рулём', k: 'v', id: 42039, a: '#d8a85c', t: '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' },
  { c: 'cars', n: 'Мотоцикл', k: 'v', id: 4136, a: '#e8944c', t: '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' },
];

// ───── снег ─────
// back — за страницей: виден по краям и сквозь блоки, текст не перекрывает; front — поверх всего
const Snow = {
  cv: null, cut: [],
  // Виды снежинок. b — веточки луча: место от середины и длина; hex — шестиугольник в середине; tip — ромб на конце.
  // От простых к сложным: на мелких подробности слились бы в пятно
  kinds: [
    { b: [] },
    { b: [[.58, .34]] },
    { b: [[.42, .3], [.72, .2]] },
    { b: [[.34, .2], [.55, .32], [.78, .18]] },
    { b: [[.52, .26], [.76, .18]], hex: .3 },
    { b: [[.3, .14], [.46, .24], [.62, .25], [.78, .16]] },
    { b: [[.5, .3]], hex: .2, tip: .16 },
  ],
  sizes: [6, 9, 12, 16],
  // какие виды годятся каждому размеру: с какого и сколько
  fit: [[0, 1], [1, 1], [1, 3], [2, 5]],
  // каждый вид рисуем один раз в нужном размере, дальше только двигаем готовую картинку
  flake(n, s, k) {
    const m = this.kinds[n], c = h('canvas'), px = Math.ceil((s + 2) * k), g = c.getContext('2d'), R = s / 2;
    c.width = c.height = px; g.translate(px / 2, px / 2); g.scale(k, k);
    g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = Math.max(.6, s * .055);
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, at = (r, d = 0, l = 0) => [Math.cos(a) * r * R + Math.cos(a + d) * l * R, Math.sin(a) * r * R + Math.sin(a + d) * l * R];
      g.moveTo(0, 0); g.lineTo(...at(m.tip ? 1 - m.tip * 2 : 1));
      for (const [r, l] of m.b) for (const d of [1, -1]) { g.moveTo(...at(r)); g.lineTo(...at(r, d * Math.PI / 3, l)); }
      if (m.hex) { g.moveTo(...at(m.hex)); g.lineTo(Math.cos(a + Math.PI / 3) * m.hex * R, Math.sin(a + Math.PI / 3) * m.hex * R); }
      if (m.tip) { const q = 1 - m.tip; g.moveTo(...at(1)); g.lineTo(...at(q, Math.PI / 2, m.tip * .6)); g.lineTo(...at(q - m.tip)); g.lineTo(...at(q, -Math.PI / 2, m.tip * .6)); g.lineTo(...at(1)); }
    }
    g.stroke();
    return c;
  },
  start() { Cfg.subs.push(() => this.sync()); still.addEventListener('change', () => this.sync()); this.sync(); },
  sync() {
    const on = !!Cfg.v.snow && !still.matches;
    if (this.cv) this.cv.classList.toggle('front', Cfg.v.snow === 'front' || !on && this.cv.classList.contains('front'));
    if (on === !!this.cv) return;
    if (!on) { const c = this.cv; this.cv = null; move(c, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => { c.remove(); }); return; }
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.sync(), { once: true }); return; }
    const c = this.cv = h('canvas', { class: 'vks-snow' + (Cfg.v.snow === 'front' ? ' front' : ''), 'aria-hidden': 'true' }), g = c.getContext('2d');
    let w = 0, y = 0, k = 1, wind = 0, pic = [];
    const size = () => { const was = k; k = Math.min(2, W.devicePixelRatio || 1); if (was !== k || !pic.length) pic = this.sizes.map(s => this.kinds.map((_, n) => this.flake(n, s, k))); w = innerWidth; y = innerHeight; c.width = w * k; c.height = y * k; };
    size(); D.body.append(c);
    // дальние мельче, бледнее и медленнее: самые дальние — точки, ближние — резные, их немного
    const fl = Array.from({ length: Math.min(90, Math.round(w / 17)) }, (_, i, z = Math.random() ** 1.5) => {
      const s = z < .22 ? -1 : z < .45 ? 0 : z < .68 ? 1 : z < .88 ? 2 : 3;
      return { x: Math.random() * w, y: Math.random() * y, z, s, n: s < 0 ? 0 : this.fit[s][0] + Math.floor(Math.random() * this.fit[s][1]), a: Math.random() * 6.28, r: Math.random() * 6.28, v: (Math.random() - .5) * .9, t: Math.random() * 6.28 };
    });
    const step = (t, d) => {
      if (!c.isConnected) return Beat.drop(step);
      if (w !== innerWidth || y !== innerHeight) size();
      wind = Math.sin(t / 9000) * 9;
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, y); g.fillStyle = '#fff';
      for (const f of fl) {
        f.a += d * .7; f.r += d * f.v; f.t += d * .6; f.y += d * (14 + f.z * 34); f.x += (Math.sin(f.a) * 9 + wind * (.4 + f.z)) * d;
        if (f.y > y + 15) { f.y = -15; f.x = Math.random() * w; }
        if (f.x < -16) f.x = w + 15; else if (f.x > w + 16) f.x = -15;
        g.globalAlpha = .35 + f.z * .55;
        if (f.s < 0) { g.setTransform(k, 0, 0, k, 0, 0); g.beginPath(); g.arc(f.x, f.y, .7 + f.z * 1.5, 0, 6.29); g.fill(); continue; }
        // кружится и чуть покачивается, будто поворачивается к нам боком
        const p = pic[f.s][f.n], q = .88 + Math.cos(f.t) * .12, co = Math.cos(f.r), si = Math.sin(f.r);
        g.setTransform(co * q, si * q, -si, co, f.x * k, f.y * k); g.drawImage(p, -p.width / 2, -p.height / 2);
      }
      if (this.cut.length) { g.setTransform(k, 0, 0, k, 0, 0); for (const [x, t, a, b] of this.cut) g.clearRect(x, t, a, b); }
    };
    Beat.add(step);
    move(c, [{ opacity: 0 }, { opacity: 1 }], 900);
  },
};

// ───── виджеты под меню ─────
// Стоят в левой колонке ВК, в порядке из Cfg.v.wid. Что не влезло по высоте, прокручивается колёсиком
const Wid = {
  kinds: [['clock', 'Часы'], ['cal', 'Календарь'], ['ny', 'Отсчёт'], ['wait', 'Ждут ответа'], ['last', 'Недавние чаты'], ['todo', 'Дела'], ['timer', 'Таймер'], ['day', 'Журнал за сегодня'], ['note', 'Заметка']],
  box: null, live: new Map(),
  start() {
    Cfg.subs.push(() => this.sync());
    const go = () => { this.sync(); setInterval(() => { if (!D.hidden) this.sync(); }, 1000); };
    D.body && D.readyState !== 'loading' ? go() : D.addEventListener('DOMContentLoaded', go, { once: true });
    this.ring(); Cfg.subs.push(() => this.ring());
    W.addEventListener('resize', () => this.fit());
    D.addEventListener('visibilitychange', () => { if (!D.hidden) this.sync(); });
  },
  sync() {
    const on = Cfg.v.wid, home = on.length && (D.querySelector('#layout_sidebar') || D.querySelector('#side_bar, .side_bar'));
    if (!home) { if (this.box) { this.box.remove(); this.box = null; this.live.clear(); } return; }
    if (!this.box) this.box = h('aside', { class: 'vks-wid' });
    // ВК иногда собирает колонку заново
    if (this.box.parentNode !== home) home.append(this.box);
    for (const [k, w] of this.live) if (!on.includes(k)) { w.el.remove(); this.live.delete(k); }
    on.forEach((k, i) => {
      let w = this.live.get(k);
      if (!w) { w = this[k](); w.el.classList.add('vks-w'); this.live.set(k, w); }
      if (this.box.children[i] !== w.el) { this.box.insertBefore(w.el, this.box.children[i] || null); move(w.el, [{ opacity: 0 }, { opacity: 1 }], 250); }
      w.tick();
    });
    this.fit();
  },
  fit() {
    if (!this.box) return;
    const els = [...this.box.children], st = this.box.style;
    for (const e of els) { const d = e._off ? 'none' : ''; if (e.style.display !== d) e.style.display = d; }
    const room = Math.floor(innerHeight - 48 - this.box.getBoundingClientRect().top), mh = Math.max(0, room) + 'px', vis = room > 40 && els.some(e => !e._off) ? '' : 'hidden';
    if (st.maxHeight !== mh) st.maxHeight = mh;
    if (st.visibility !== vis) st.visibility = vis;
    Look.fit();
  },
  put(el, s) { if (el.textContent !== s) el.textContent = s; },
  // Заголовок сворачивает виджет
  head(k, name, body) {
    const b = h('button', { type: 'button', class: 'vks-wh', onclick: () => { const f = Cfg.v.wFold; Cfg.set({ wFold: f.includes(k) ? f.filter(x => x !== k) : [...f, k] }); if (!body.hidden) move(body, [{ opacity: 0 }, { opacity: 1 }], 200); } }, name);
    const set = () => { const off = Cfg.v.wFold.includes(k); if (body.hidden !== off) body.hidden = off; if (b.getAttribute('aria-expanded') !== String(!off)) b.setAttribute('aria-expanded', String(!off)); };
    set();
    return [b, set];
  },
  // набор в виджете не должен срабатывать горячими клавишами ВК
  mute(i) { for (const e of ['keydown', 'keyup', 'keypress', 'paste']) i.addEventListener(e, x => { if (x.key === 'Escape') i.blur(); x.stopPropagation(); }); return i; },
  clock() {
    const t = h('b', {}), d = h('span', {}), el = h('div', { class: 'vks-clk' }, t, d);
    return { el, tick: () => { const n = new Date(); this.put(t, hm(n)); this.put(d, n.toLocaleDateString('ru', { weekday: 'long', day: 'numeric', month: 'long' })); } };
  },
  cal() {
    const el = h('div', { class: 'vks-cal' });
    let was = '';
    return { el, tick: () => {
      const n = new Date(), y = n.getFullYear(), m = n.getMonth();
      if (was === n.toDateString()) return;
      was = n.toDateString();
      const skip = (new Date(y, m, 1).getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
      el.replaceChildren(...['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(x => h('i', {}, x)), ...Array.from({ length: skip }, () => h('span', {})),
        ...Array.from({ length: days }, (_, i) => h('span', { class: (i + 1 === n.getDate() ? 'now' : '') + ((i + skip) % 7 > 4 ? ' off' : '') }, i + 1)));
    } };
  },
  // Без своей даты считает до Нового года
  ny() {
    const a = h('span', {}), b = h('b', {}), el = h('div', { class: 'vks-clk vks-cnt' }, a, b);
    return { el, tick: () => {
      const c = Cfg.v, n = new Date(), own = /^\d{4}-\d\d-\d\d$/.test(c.wDate), to = own ? new Date(c.wDate + 'T00:00') : new Date(n.getFullYear() + 1, 0, 1);
      const ms = to - n, party = !own && n.getMonth() === 0 && n.getDate() === 1, dd = Math.floor(ms / 864e5), hh = Math.floor(ms / 36e5), mm = Math.floor(ms / 6e4) % 60;
      this.put(a, c.wName || (own ? 'До ' + to.toLocaleDateString('ru', { day: 'numeric', month: 'long' }) : party ? '' : 'До Нового года'));
      this.put(b, party ? 'С Новым годом!' : ms <= 0 ? (ms > -864e5 ? 'Сегодня' : 'Уже прошло') : dd ? `${dd} ${plural(dd, 'день', 'дня', 'дней')}` : hh ? `${hh} ч ${mm} мин` : `${mm + 1} мин`);
    } };
  },
  wait() {
    const list = h('div', {}), [top, fold] = this.head('wait', 'Ждут ответа', list), el = h('div', {}, top, list);
    let was = '', t = 0;
    return { el, tick: () => {
      fold();
      if (Date.now() - t < 2500) return;
      t = Date.now();
      const s = List.state(), r = s && s.convos ? List.rows(s).filter(x => x.wait && x.k === 'user').sort((a, b) => num(b.m.sentAt) - num(a.m.sentAt)).slice(0, 4) : [];
      el._off = !r.length;
      const sig = r.map(x => x.id + x.n + x.m.sentAt).join() + new Date().getDate();
      if (sig === was) return;
      was = sig;
      list.replaceChildren(...r.map(x => h('button', { type: 'button', class: 'vks-wr', onclick: () => List.open(x.id) }, h('span', { class: 'vks-who' }, x.n), h('time', {}, sameDay(x.m.sentAt, Date.now()) ? hm(x.m.sentAt) : dm(x.m.sentAt)))));
    } };
  },
  // Чаты, которые открывали в этой вкладке, без открытого сейчас
  last() {
    const list = h('div', {}), [top, fold] = this.head('last', 'Недавние', list), el = h('div', {}, top, list);
    let was = '', ids = [], who = 0;
    return { el, tick: () => {
      fold();
      if (who !== Store.uid) { who = Store.uid; try { const s = JSON.parse(sessionStorage.getItem('vks-last') || 'null'); ids = s && s.u === who && Array.isArray(s.ids) ? s.ids : []; } catch { ids = []; } }
      const now = peerNow(), s = List.state();
      if (now && ids[0] !== now) { ids = [now, ...ids.filter(x => x !== now)].slice(0, 8); try { sessionStorage.setItem('vks-last', JSON.stringify({ u: who, ids })); } catch {} }
      const r = s && s.convos ? ids.filter(x => x !== now && s.convos.has(x)).slice(0, 4).map(x => [x, List.title(x)]) : [], sig = r.join();
      el._off = !r.length;
      if (sig === was) return;
      was = sig;
      list.replaceChildren(...r.map(([x, n]) => h('button', { type: 'button', class: 'vks-wr', onclick: () => List.open(x) }, h('span', { class: 'vks-who' }, n))));
    } };
  },
  todo() {
    const list = h('div', {}), i = this.mute(h('input', { type: 'text', maxlength: 120, placeholder: 'Добавить', 'aria-label': 'Новое дело', autocomplete: 'off' })), body = h('div', {}, list, i), [top, fold] = this.head('todo', 'Дела', body);
    const save = v => { Cfg.set({ wTodo: v }); };
    i.addEventListener('keydown', e => { const t = i.value.trim(); if (e.key !== 'Enter' || e.isComposing || !t) return; i.value = ''; save([...Cfg.v.wTodo, { t }]); });
    let was = null;
    return { el: h('div', {}, top, body), tick: () => {
      fold();
      const v = Cfg.v.wTodo, sig = JSON.stringify(v);
      if (sig === was) return;
      was = sig;
      list.replaceChildren(...v.map((x, n) => h('div', { class: 'vks-do' },
        h('button', { type: 'button', role: 'checkbox', 'aria-checked': String(!!x.d), class: 'vks-wr', title: x.t, onclick: () => save(Cfg.v.wTodo.map((y, m) => (m === n ? { t: y.t, d: !y.d } : y))) }, h('span', {}, x.t)),
        h('button', { type: 'button', class: 'vks-no', title: 'Удалить', 'aria-label': 'Удалить: ' + x.t, onclick: () => save(Cfg.v.wTodo.filter((y, m) => m !== n)) }, icon('x', 12)))));
    } };
  },
  timer() {
    const b = h('b', {}), t = h('span', {}), stop = h('button', { type: 'button', class: 'vks-tb', onclick: () => Cfg.set({ wEnd: 0 }) }, 'Сбросить'), run = h('div', { class: 'vks-clk vks-cnt' }, b, t, stop);
    const pick = h('div', { class: 'vks-mins' }, [5, 15, 25, 45].map(m => h('button', { type: 'button', class: 'vks-tb', 'aria-label': m + ' минут', onclick: () => Cfg.set({ wEnd: Date.now() + m * 6e4 }) }, String(m)))), name = h('span', { class: 'vks-wt' }, 'Таймер, минут');
    return { el: h('div', {}, name, pick, run), tick: () => {
      const end = Cfg.v.wEnd, s = Math.ceil((end - Date.now()) / 1000);
      name.hidden = pick.hidden = !!end; run.hidden = !end;
      if (!end) return;
      this.put(b, s > 0 ? `${two(Math.floor(s / 60))}:${two(s % 60)}` : 'Время вышло'); this.put(t, (s > 0 ? 'до ' : 'в ') + hm(end)); this.put(stop, s > 0 ? 'Сбросить' : 'Убрать');
    } };
  },
  // Звонок таймера: считает и в скрытой вкладке, звенит одна вкладка из всех
  bell: 0, bellAt: 0,
  ring() {
    const end = Cfg.v.wid.includes('timer') ? Cfg.v.wEnd : 0;
    if (end === this.bellAt) return;
    this.bellAt = end; clearTimeout(this.bell);
    if (end <= Date.now()) return;
    this.bell = setTimeout(() => {
      Panel.toast('Время вышло');
      try {
        if (localStorage.getItem('vks.rang') === String(end)) return;
        localStorage.setItem('vks.rang', String(end));
        const a = new AudioContext(), t = a.currentTime;
        for (const n of [0, .35, .7]) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 740; g.gain.setValueAtTime(.0001, t + n); g.gain.exponentialRampToValueAtTime(.12, t + n + .02); g.gain.exponentialRampToValueAtTime(.0001, t + n + .28); o.connect(g).connect(a.destination); o.start(t + n); o.stop(t + n + .3); }
        setTimeout(() => a.close(), 1500);
      } catch {}
    }, end - Date.now());
  },
  day() {
    const line = (n, k) => { const v = h('time', {}, '0'); return [v, h('button', { type: 'button', class: 'vks-wr', onclick: () => Panel.show('log', k) }, h('span', {}, n), v)]; };
    const [d, a] = line('Удалили', 'd'), [e, b] = line('Изменили', 'e'), body = h('div', {}, a, b), [top, fold] = this.head('day', 'Сегодня', body), el = h('div', {}, top, body);
    let t = 0;
    return { el, tick: async () => {
      fold();
      if (Date.now() - t < 5000 || !Store.db) return;
      t = Date.now();
      const from = IDBKeyRange.lowerBound(new Date().setHours(0, 0, 0, 0)), st = Store.db.transaction('msgs').objectStore('msgs');
      const [x, y] = await Promise.all(['d', 'e'].map(k => rq(st.index(k).getAll(from)))).catch(() => [[], []]);
      this.put(d, String(x.filter(m => Store.shown(m)).length)); this.put(e, String(y.length));
    } };
  },
  note() {
    let t = 0;
    const grow = () => { i.style.height = 'auto'; i.style.height = i.scrollHeight + 'px'; };
    const save = () => { clearTimeout(t); if (Cfg.v.wNote !== i.value) Cfg.set({ wNote: i.value }); };
    const i = h('textarea', { rows: 1, maxlength: 600, placeholder: 'Заметка', 'aria-label': 'Заметка', spellcheck: false, oninput: () => { grow(); this.fit(); clearTimeout(t); t = setTimeout(save, 600); }, onblur: save });
    this.mute(i);
    i.value = Cfg.v.wNote;
    return { el: h('div', {}, i), tick: () => { if (D.activeElement !== i && i.value !== Cfg.v.wNote) { i.value = Cfg.v.wNote; } if (!i._ok || i._w !== i.clientWidth) { i._ok = true; i._w = i.clientWidth; grow(); } } };
  },
};
const WID_CSS = `
.vks-wid { visibility: visible; position: relative; box-sizing: border-box; width: 164px; max-width: calc(100% + 6px); margin: 12px 0 0 -6px; display: flex; flex-direction: column; gap: 16px; overflow: hidden auto; scrollbar-width: none; overscroll-behavior: contain; font: 13px/18px var(--vkui--font_family_base, sans-serif); color: var(--vkui--color_text_primary, #e1e3e6); }
.vks-wid:empty { display: none; }
.vks-wid::-webkit-scrollbar { display: none; } .vks-wid [hidden] { display: none; }
.vks-w { flex: none; min-width: 0; padding: 0 6px; } .vks-w:not(:first-child) { padding-top: 14px; box-shadow: 0 -1px 0 var(--vkui--color_separator_primary, rgba(128,128,128,.25)); }
.vks-w span, .vks-w time, .vks-w i { color: var(--vkui--color_text_secondary, #9a9ca1); font-style: normal; }
.vks-clk { display: flex; flex-direction: column; } .vks-clk b { font-weight: 400; font-size: 30px; line-height: 36px; font-variant-numeric: tabular-nums; } .vks-cnt b { font-size: 20px; line-height: 26px; }
.vks-cal { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; font-size: 11px; line-height: 19px; font-variant-numeric: tabular-nums; padding-left: 2px; padding-right: 2px; }
.vks-cal span { color: inherit; } .vks-cal i, .vks-cal .off { color: var(--vkui--color_text_secondary, #9a9ca1); } .vks-cal .now { color: inherit; border-radius: 4px; box-shadow: inset 0 0 0 1px currentColor; font-weight: 600; }
.vks-wt { display: block; margin-bottom: 3px; }
.vks-wh { display: flex; align-items: center; justify-content: space-between; width: 100%; margin: 0 0 3px; padding: 0; border: 0; background: none; font: inherit; color: var(--vkui--color_text_secondary, #9a9ca1); text-align: left; cursor: pointer; transition: color .15s; } .vks-wh[aria-expanded="false"] { margin: 0; }
.vks-wh::after { content: ''; flex: none; width: 5px; height: 5px; margin: 0 3px 3px; border: solid currentColor; border-width: 0 1.5px 1.5px 0; transform: rotate(45deg); opacity: 0; transition: opacity .15s, transform .2s; } .vks-wh[aria-expanded="false"]::after { transform: translateY(1px) rotate(-45deg); }
.vks-wh:hover { color: var(--vkui--color_text_primary, #e1e3e6); } .vks-wh:hover::after, .vks-wh:focus-visible::after, .vks-wh[aria-expanded="false"]::after { opacity: 1; }
.vks-do { position: relative; } .vks-do .vks-wr { justify-content: flex-start; } .vks-do .vks-wr::before { content: ''; flex: none; box-sizing: border-box; width: 10px; height: 10px; margin-top: 4px; border: 1.5px solid currentColor; border-radius: 50%; }
.vks-do .vks-wr[aria-checked="true"] { color: var(--vkui--color_text_secondary, #9a9ca1); } .vks-do .vks-wr[aria-checked="true"]::before { border-width: 5px; } .vks-do .vks-wr[aria-checked="true"] span { text-decoration: line-through; }
.vks-no { position: absolute; right: -4px; top: 2px; display: grid; place-items: center; width: 20px; height: 20px; padding: 0; border: 0; background: none; color: var(--vkui--color_text_secondary, #9a9ca1); cursor: pointer; opacity: 0; transition: opacity .15s, color .15s; } .vks-no:hover { color: var(--vkui--color_text_primary, #e1e3e6); } .vks-do:hover .vks-no, .vks-no:focus-visible { opacity: 1; } .vks-do:hover .vks-wr { padding-right: 24px; }
.vks-w input { display: block; box-sizing: border-box; width: 100%; padding: 3px 0; margin: 0; border: 0; outline: 0; background: transparent !important; font: inherit; color: inherit; }
.vks-mins { display: flex; justify-content: space-between; } .vks-tb { align-self: flex-start; padding: 2px 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; opacity: .85; transition: opacity .15s; } .vks-tb:hover { opacity: 1; text-decoration: underline; text-underline-offset: 3px; } .vks-mins .vks-tb { min-width: 28px; font-size: 16px; text-align: left; font-variant-numeric: tabular-nums; }
.vks-wid button:focus-visible { outline: 2px solid var(--vkui--color_stroke_accent, #529ef4); outline-offset: -1px; border-radius: 4px; }
.vks-wr { display: flex; justify-content: space-between; gap: 8px; box-sizing: border-box; width: calc(100% + 12px); margin: 0 -6px; padding: 3px 6px; border: 0; border-radius: 4px; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; transition: background .15s; }
.vks-wr:hover { background: var(--vkui--color_transparent--hover, rgba(128,128,128,.12)); } .vks-wr span { color: inherit; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .vks-wr time { flex: none; font-variant-numeric: tabular-nums; }
.vks-w textarea { display: block; box-sizing: border-box; width: 100%; padding: 0; margin: 0; border: 0; outline: 0; resize: none; overflow: hidden; background: transparent !important; font: inherit; color: inherit; }
.vks-w :is(textarea, input)::placeholder { color: var(--vkui--color_text_secondary, #9a9ca1); opacity: 1; }
`;

// ───── оформление ─────
// Тема: фон страницы, блоки, поля, текст, второй текст, акцент
const THEMES = [
  { id: '', n: 'Как в ВК' },
  { id: 'black', n: 'Чёрная', c: ['#000000', '#0c0c0c', '#1c1c1c', '#e6e6e6', '#949494', '#cfcfcf'] },
  { id: 'coal', n: 'Графит', c: ['#141414', '#1c1c1c', '#2a2a2a', '#e4e4e4', '#9b9b9b', '#8fa9c4'] },
  { id: 'night', n: 'Синяя', c: ['#10141b', '#171c25', '#242b37', '#e2e6ec', '#949dab', '#7f9fd0'] },
  { id: 'sea', n: 'Морская', c: ['#0f1719', '#152023', '#223035', '#e0e8ea', '#8fa0a4', '#6fb0b8'] },
  { id: 'pine', n: 'Зелёная', c: ['#111613', '#18201b', '#26302a', '#e2e8e3', '#94a198', '#85b08f'] },
  { id: 'ember', n: 'Тёплая', c: ['#181412', '#211c19', '#322a26', '#ebe4df', '#a89b92', '#cf9a72'] },
  { id: 'plum', n: 'Сливовая', c: ['#161318', '#1f1b22', '#2e2833', '#e8e3ea', '#a097a6', '#b094c4'] },
];
const WALL_CATS = [['winter', 'Зима'], ['city', 'Город'], ['sky', 'Небо'], ['cars', 'Машины'], ['calm', 'Спокойные']];
const PHOTOS = 'https://cdn.jsdelivr.net/gh/Jeredpoi/VkScript@386455e01a0544aba798c253c8635b135dd4a24f/walls/';
const wallOf = b => b.k === 'wall' && WALLS.find(w => w.id === b.id) || null;
const wallSrc = w => (w.k === 'p' ? `${PHOTOS}${w.id}.mp4` : `https://assets.mixkit.co/videos/${w.id}/${w.id}-720.mp4`);
const wallThumb = w => 'data:image/webp;base64,' + w.t;
const FONTS = ['', 'Segoe UI', 'Bahnschrift', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Candara', 'Georgia', 'Constantia', 'Consolas', 'Comic Sans MS', 'Segoe Print', 'Ink Free'];
const isHex = c => /^#[0-9a-f]{6}$/i.test(c || '');
function ink(hex) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
  return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] > .22 ? '#0d0e10' : '#ffffff';
}
// Цвет, который читается на панели: тёмный осветляем, на светлой — наоборот
function readable(hex, light) {
  let v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const lum = () => { const l = v.map(c => c / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
  for (let i = 0; i < 20 && (light ? lum() > .17 : lum() < .26); i++) v = v.map(c => (light ? c * .92 : c + (255 - c) * .1));
  return '#' + v.map(c => Math.round(c).toString(16).padStart(2, '0')).join('');
}
const mix = (a, b, p) => `color-mix(in srgb, ${a} ${p}%, ${b})`;
const imp = o => Object.entries(o).map(([k, v]) => `${k}:${v} !important`).join(';');
function peerNow() {
  const m = /\/convo\/(-?\d+)/.exec(location.pathname) || /[?&]sel=(-?\d+)/.exec(location.search);
  return m ? num(m[1]) : 0;
}

const Look = {
  sh: null, layer: null, noGar: null, garT: 0, tint: '', key: '', url: '', path: '',
  start() {
    this.sh = sheet(D, '');
    this.apply();
    Cfg.subs.push(() => this.apply());
    // ВК меняет адрес без перезагрузки, а блок переписки появляется позже
    let was = peerNow();
    setInterval(() => {
      const p = peerNow();
      if (p !== was) { Log.add(p ? was ? 'другой чат' : 'открыт чат' : 'чат закрыт', Keys.why()); was = p; }
      if (D.hidden) return;
      this.foot();
      if (this.path !== location.href) { this.path = location.href; this.apply(); } else this.fit();
    }, 400);
    D.addEventListener('visibilitychange', () => { this.fx(); this.fit(); });
    Rest.subs.push(() => this.fx());
    W.addEventListener('resize', () => { this.fit(); this.bake(); });
    still.addEventListener('change', () => this.fx());
  },
  bg() { const c = Cfg.v, own = c.chatBg[peerNow()]; return own && own.k ? own : c.bg; },
  // фон отдельной беседы — только в самой переписке
  where() { const own = Cfg.v.chatBg[peerNow()]; return own && own.k ? 'chat' : Cfg.v.bgWhere; },
  apply() {
    // гирлянда сначала гаснет, место освобождает потом: display плавно меняют не все браузеры
    if (Cfg.v.garland) { clearTimeout(this.garT); this.garT = 0; this.noGar = false; }
    else if (this.noGar === null) this.noGar = true;
    else if (!this.noGar && !this.garT) this.garT = setTimeout(() => { this.garT = 0; this.noGar = true; this.apply(); }, still.matches ? 0 : 700);
    const css = this.css();
    if (css !== this.had) this.sh.replaceSync(this.had = css);
    this.paint();
    Panel.skin();
  },
  css() {
    const c = Cfg.v, t = THEMES.find(x => x.id === c.theme && x.c), wall = wallOf(c.bg), out = [];
    const ROOT = 'html, body, [scheme], [class*="vkui--vk"], .MEConfig, .MEAppConfig, .FCAppConfig';
    const acc = isHex(c.accent) ? c.accent : wall ? wall.a : t ? t.c[5] : '', on = !!this.bg().k, chat = this.where() === 'chat';
    const V = {}, K = '--vkui--color_';
    if (t) {
      const [page, block, field, tx, tx2] = t.c;
      Object.assign(V, {
        [K + 'background']: page, [K + 'background_page']: page, [K + 'background_content']: block, [K + 'background_modal']: mix(field, block, 45), [K + 'header_background']: block,
        [K + 'background_secondary']: field, [K + 'background_tertiary']: field, [K + 'field_background']: field, [K + 'search_field_background']: field,
        [K + 'background_secondary--hover']: mix(tx, field, 6), [K + 'background_secondary--active']: mix(tx, field, 10),
        [K + 'background_secondary_alpha']: mix(tx, 'transparent', 9), [K + 'transparent--hover']: mix(tx, 'transparent', 6), [K + 'transparent--active']: mix(tx, 'transparent', 10),
        [K + 'text_primary']: tx, [K + 'text_secondary']: tx2, [K + 'text_subhead']: tx2, [K + 'text_tertiary']: tx2,
        [K + 'icon_primary']: tx, [K + 'icon_medium']: tx2, [K + 'icon_secondary']: tx2, [K + 'icon_tertiary']: tx2,
        [K + 'separator_primary']: mix(tx, 'transparent', 12), [K + 'separator_secondary']: mix(tx, 'transparent', 9), [K + 'separator_primary_alpha']: mix(tx, 'transparent', 12),
        '--vkui--vkontakte_color_im_bubble_incoming_alternate': field, '--vkui--vkontakte_color_im_bubble_incoming': field,
        '--vkui--vkontakte_color_im_bubble_outgoing': mix(acc, field, 30),
      });
    }
    if (acc) {
      const i = ink(acc);
      for (const k of ['background_accent', 'background_accent_themed']) Object.assign(V, { [K + k]: acc, [K + k + '--hover']: mix(acc, '#fff', 90), [K + k + '--active']: mix(acc, '#000', 88) });
      for (const k of ['text_accent', 'text_accent_themed', 'text_link', 'text_link_themed', 'icon_accent', 'icon_accent_themed', 'stroke_accent', 'stroke_accent_themed']) V[K + k] = acc;
      Object.assign(V, { [K + 'text_contrast_themed']: i, [K + 'icon_contrast_themed']: i, [K + 'background_accent_alpha']: mix(acc, 'transparent', 60) });
    }
    if (c.font) {
      const f = `"${c.font.replace(/["\\;{}]/g, '')}", system-ui, sans-serif`;
      Object.assign(V, { '--vkui--font_family_base': f, '--vkui--font_family_accent': f, '--font': f });
      out.push(`body, input, textarea, button { font-family: ${f} !important; }`);
    }
    if (Object.keys(V).length) out.push(`${ROOT} { ${imp(V)} }`);
    // на светлом ВК акцент в тексте и значках темнее, иначе его не прочесть
    if (acc && !t) {
      const P = ['vkcom_light', 'bright_light'].map(x => `body[scheme="${x}"]`).join(', '), r = readable(acc, true);
      out.push(`${P}, :is(${P}) :is([scheme], [class*="vkui--vk"], .MEConfig, .MEAppConfig, .FCAppConfig) { ${imp(Object.fromEntries(['text_accent', 'text_accent_themed', 'text_link', 'text_link_themed', 'icon_accent', 'icon_accent_themed', 'stroke_accent', 'stroke_accent_themed'].map(k => [K + k, r])))} }`);
    }
    const M = {};
    if (c.size) Object.assign(M, { '--messageFontSize': c.size + 'px', '--messageLineHeight': Math.round(c.size * 1.4) + 'px' });
    if (c.radius >= 0) M['--messageBorderRadius'] = c.radius + 'px';
    if (Object.keys(M).length) out.push(`.MEAppConfig, .FCAppConfig { ${imp(M)} }`);
    for (const [col, side] of [[c.bubIn, 'in'], [c.bubOut, 'out']]) if (isHex(col)) {
      const b = `.ConvoMessage--${side}:not(.ConvoMessage--noBackground)`;
      out.push(`${b} .ConvoMessage__background { background: ${col} !important; } ${b} { --vkui--color_text_primary: ${ink(col)}; color: ${ink(col)} !important; }`);
    }
    if (c.ava) {
      // круг у ВК задан трижды: маской, рамкой и самой картинкой
      const q = c.ava === 'square' ? '0' : '28%';
      out.push(`.MEAvatar, .MEAvatar__imgWrapper, .MEAvatar__imgWrapper::after, .BasicAvatar, .BasicAvatar *, .AvatarStoriesButton, .AvatarStoriesButton::after, .vks-av { border-radius: ${q} !important; }
        .MEAvatar__imgWrapper { clip-path: none !important; } .MEAvatar__svg, .MEAvatar__storiesRing { visibility: hidden !important; }
        .MEAvatar:has(> .MEAvatar__storiesRing--unseen) { outline: 2px solid var(--vkui--color_accent_azure, #3f8ae0); outline-offset: 2px; }
        .MEAvatar__online { box-shadow: 0 0 0 2px var(--vkui--color_background_content); }`);
    }
    if (c.width) {
      const w = c.width >= 100 ? '100vw' : `max(960px, ${c.width}vw)`;
      // у новой вёрстки ВК ширину колонок считает он сам из своей переменной, старой задаём обе
      out.push(`body.body_im #page_layout, body.body_im #page_header { width: ${w} !important; max-width: 100% !important; box-sizing: border-box; }
        body.body_im #layout_wrapper_root { --spa-layout-width: min(${w}, 100vw) !important; }
        body.body_im .side_bar ~ #page_body { width: calc(min(${w}, 100vw) - 30px - 149px - 32px) !important; }`);
    }
    // ВК держит сообщения узким столбиком посреди чата
    if (c.wide) {
      out.push(`.ConvoMain { --convoMainMaxWidth: 100% !important; --messageMaxContentWidth: 100% !important; } .MEAppConfig:not(.MEAppConfig__withoutBubbles) .ConvoMain { --messageMaxWidth: 760px !important; }
        .ConvoMain .ConvoHistory__messageBlock--withoutBubbles { max-width: 100% !important; justify-content: flex-start !important; } .ConvoMain :is(.vks-ghost, .vks-vers) { max-width: 100%; }`);
    }
    const G = '.ny-garland, #ny-garland, #ny_garland, [class*="GarlandParts__"]';
    out.push(`${G} { transition: opacity .7s, transform .7s; } @starting-style { ${G} { opacity: 0; transform: translateY(-24px); } }`);
    if (!c.garland) out.push(`:is(${G}) { opacity: 0 !important; transform: translateY(-24px); pointer-events: none !important; ${this.noGar ? 'display: none !important;' : ''} }`);
    out.push(`.FCPanel { transition: opacity .3s, translate .3s; }${c.fc ? '' : ' .FCPanel { opacity: 0 !important; translate: 0 40px; pointer-events: none !important; }'}`);
    out.push(Veil.css());
    if (c.stk < 100) out.push(`.AttachSticker, .AttachGraffiti { zoom: ${Math.max(30, c.stk) / 100}; }`);
    out.push('::view-transition-group(root) { animation-duration: .22s; }');
    if (on) {
      const a = c.solid, block = `var(--vks-block)`;
      out.push(`:root { --vks-base: ${t ? t.c[1] : '#19191a'}; } :root:has(body[scheme="vkcom_light"]), :root:has(body[scheme="bright_light"]) { --vks-base: ${t ? t.c[1] : '#ffffff'}; }
        :root { --vks-block: ${mix('var(--vks-base)', 'transparent', a)}; }
        #page_wrap, #page_layout, #page_body { background: transparent !important; }
        ${chat ? '' : `html { background: ${this.floor()} !important; } body { background: transparent !important; }
        #page_header_cont, #page_header { background-color: transparent !important; } #page_header_cont { background-color: var(--vks-block) !important; }
        body, .MEAppConfig, .VKCOMMessenger__integrationRoot { --vkui--color_background_content: ${block} !important; --vkui--color_background: transparent !important; --vkui--color_background_page: transparent !important; }
        .VKCOMMessenger__reforgedRoot { background: ${block} !important; }
        body .FCApp, body .FCApp .MEAppConfig, body .FCPanel, body .FCWindow { --vkui--color_background_content: var(--vks-base) !important; }
        .MEApp, .MEApp__aside, .ConvoList, .ConvoList__headerContent, .ConvoList__top, .ConvoList__item, .ConvoList__footer, .ConvoHeader { background-color: transparent !important; }`}
        ${chat ? `.VKCOMMessenger__reforgedRoot, .MEApp { background: transparent !important; } .MEApp__mainPanel { background: var(--vks-base) !important; }
        .ConvoMain { background-color: ${mix('var(--vks-base)', 'transparent', Math.max(0, a - 25))} !important; } .ConvoHeader { background-color: ${block} !important; }` : '.ConvoMain { background-color: transparent !important; }'}
        .MEAppConfig, .MEConfig { --vkui--color_text_tertiary: var(--vkui--color_text_secondary) !important; }
        .MEAppConfig { --convoHistoryBackgroundColor: ${mix('var(--vks-base)', 'transparent', 80)} !important; --composerBackgroundColor: ${mix('var(--vks-base)', 'transparent', Math.max(a, 80))} !important; }`);
    }
    // снег за страницей: без фона её сплошная заливка его бы закрыла
    if (c.snow === 'back' && !(on && !chat)) out.push(`html { background: var(--vkui--color_background_page, #0a0a0a) !important; } body, #page_wrap, #page_layout, #page_body { background: transparent !important; }`);
    if (c.css) out.push(c.css);
    return out.join('\n');
  },
  floor() { return '#101010'; },
  async paint() {
    const b = this.bg(), key = JSON.stringify(b);
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.paint(), { once: true }); return; }
    if (!b.k) { this.drop(true); this.key = ''; this.tint = ''; return; }
    if (this.key !== key || !this.layer || !this.layer.isConnected) {
      this.drop(true);
      this.key = key;
      const l = this.layer = h('div', { class: 'vks-bg', 'aria-hidden': 'true' }, h('div', { class: 'vks-bgi' }), h('div', { class: 'vks-soft' }, h('canvas')), h('div', { class: 'vks-dim' }), h('div', { class: 'vks-shade' }), h('div', { class: 'vks-bare' }));
      this.lum = 0;
      const box = l.firstChild;
      const w = wallOf(b);
      if (w) {
        // пока видео грузится, под ним его первый кадр с прошлого раза, а в самый первый раз — размытое превью
        const low = h('img', { class: 'vks-low', alt: '', onload: () => this.soft(low) });
        low.src = wallThumb(w);
        box.append(low, this.video(wallSrc(w), w.k === 'p', 'first' + w.id));
        Files.get('first' + w.id).then(f => f && createImageBitmap(f)).then(bm => { if (!bm || !low.isConnected) return; const c = h('canvas', { class: 'vks-low vks-1st', width: bm.width, height: bm.height }); c.getContext('2d').drawImage(bm, 0, 0); low.replaceWith(c); }).catch(() => {});
      } else if (b.k === 'url' && safeUrl(b.u)) {
        box.append(/\.(mp4|webm)(\?|$)/i.test(b.u) ? this.video(b.u) : h('img', { src: b.u, alt: '', referrerpolicy: 'no-referrer', onload: e => this.soft(e.target), onerror: () => Panel.toast('Картинка по ссылке не открылась — загрузи её файлом') }));
      } else if (b.k === 'file') {
        const f = await Files.get(b.f).catch(() => null);
        if (this.key !== key || this.layer !== l) return;
        if (f && f.type.startsWith('video/')) box.append(this.video(this.url = URL.createObjectURL(f)));
        else if (f) {
          // на холст: так картинку не заденут ограничения страницы на источники
          const bm = await createImageBitmap(f).catch(() => null);
          if (this.key !== key || this.layer !== l) return;
          if (bm) { const cv = h('canvas', { class: 'vks-pict' }); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0); box.append(cv); this.soft(cv, l); this.tint = this.avg(bm); Panel.skin(); }
        }
      }
      if (this.layer !== l) return;
      D.body.prepend(l);
      move(l, [{ opacity: 0 }, { opacity: 1 }], 500);
    }
    this.layer.style.setProperty('--dim', Cfg.v.dim / 100);
    const vd = this.layer.querySelector('video');
    // кадры на холсте уже размыты; ползунок двигают — перерисовываем тот, что на виду, даже если видео стоит
    const F = vd && vd._fade;
    if (F && F.n && F.blur !== Cfg.v.blur) { F.blur = Cfg.v.blur; for (const c of F.cv) this.draw(vd, c); F.p = 0; F.draw(performance.now()); }
    if (!(vd && this.cf() && (vd._cv || F && F.n))) this.layer.style.setProperty('--blur', Cfg.v.blur ? `blur(${Cfg.v.blur}px)` : 'none');
    this.layer.style.setProperty('--out', -Cfg.v.blur * 2 + 'px');
    this.fit(); this.fx(); this.bake(); this.shade();
  },
  // Фото стоит на месте: кладём его на холст уже размытым. Иначе браузер размывает его заново на каждый кадр прокрутки
  bake() {
    const l = this.layer, v = l && l.querySelector('video'), box = l && l.firstChild;
    if (!v || !v._still || v.readyState < 2 || !box.clientWidth) return;
    const cv = v._cv || (v._cv = h('canvas')), g = cv.getContext('2d'), k = Math.min(1, 1920 / v.videoWidth), b = Cfg.v.blur;
    if (!('filter' in g)) return;
    cv.width = Math.round(v.videoWidth * k); cv.height = Math.round(v.videoHeight * k);
    if (b) g.filter = `blur(${b / Math.max(box.clientWidth / cv.width, box.clientHeight / cv.height)}px)`;
    g.drawImage(v, 0, 0, cv.width, cv.height);
    l.style.setProperty('--blur', 'none');
    v.after(cv); v.style.display = 'none';
    const low = box.querySelector('.vks-low'); if (low) low.remove();
  },
  // still — один кадр: крутить нечего
  video(src, still, keep) {
    const v = h('video', { ...(keep ? { crossorigin: 'anonymous' } : {}), src, loop: !still, playsInline: true, preload: 'auto', onerror: () => { v.remove(); Panel.toast('Фон не загрузился'); } });
    v.muted = true;
    // превью под видео больше не нужно: его размытие считалось бы на каждый кадр
    v.addEventListener('playing', () => setTimeout(() => { const l = v.parentNode && v.parentNode.querySelector('.vks-low'); if (l) l.remove(); }, 300), { once: true });
    if (keep) v.addEventListener('loadeddata', async () => {
      if (await Files.get(keep).catch(() => 1)) return;
      const c = h('canvas', { width: Math.min(1280, v.videoWidth), height: Math.round(Math.min(1280, v.videoWidth) * v.videoHeight / v.videoWidth) });
      try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(b => { if (b) Files.put(keep, b).catch(() => {}); }, 'image/webp', .85); } catch {}
    }, { once: true });
    v.addEventListener('loadeddata', () => this.soft(v), { once: true });
    // мягкий фон под текстом: новый кадр подмешиваем в тот же холст, переходы на весь экран тут не нужны
    if (!still) { const t = setInterval(() => {
      const l = this.layer;
      if (!l || !l.contains(v)) { if (v._was) clearInterval(t); return; }
      v._was = 1;
      if (Cfg.v.clear && !D.hidden && !v.paused && v.readyState > 1) this.small(v, l.children[1].firstChild, .3);
    }, 250); v.addEventListener('error', () => clearInterval(t)); }
    v._still = still;
    if (still) v.addEventListener('loadeddata', () => this.bake(), { once: true });
    return v;
  },
  avg(bm) { const g = h('canvas', { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join(''); },
  // Медленное видео — это 6–8 кадров в секунду. Между прежним и новым кадром рисуем промежуточные, всё на одном холсте.
  // Прозрачность нескольких холстов на весь экран выходила втрое дороже
  smooth(v) {
    if (v._fade || !v.requestVideoFrameCallback) return;
    const F = v._fade = { n: 0, cv: [h('canvas'), h('canvas')], out: h('canvas'), tail: h('canvas'), p: 0 };
    F.box = h('div', { class: 'vks-fr' }, F.out);
    const g = F.out.getContext('2d', { alpha: false });
    let at = 0, seam = 0, gap = 1000 / 25 / (v.playbackRate || 1), pos = 0;
    F.draw = now => {
      const [a, b] = F.cv, p = F.n < 2 ? 1 : Math.min(1, (now - at) / gap), tail = seam ? 1 - (now - seam) / 1600 : 0;
      if (p === 1 && F.p === 1 && !seam) return; // картинка не изменилась
      F.p = p;
      if (F.out.width !== b.width || F.out.height !== b.height) { F.out.width = b.width; F.out.height = b.height; }
      if (p < 1) { g.globalAlpha = 1; g.drawImage(a, 0, 0); }
      g.globalAlpha = p; g.drawImage(b, 0, 0);
      if (tail > 0) { g.globalAlpha = tail; g.drawImage(F.tail, 0, 0, b.width, b.height); } else seam = 0;
    };
    const frame = (now, meta) => {
      if (!v.isConnected || v._fade !== F) return;
      v.requestVideoFrameCallback(frame);
      if (!v.videoWidth) return; // первый кадр бывает ещё без размера
      now = performance.now();
      const t = meta.mediaTime, d = now - at;
      // видео пошло сначала: последний кадр тает поверх, и стыка не видно
      if (F.n && t < pos - .5) { F.tail.width = F.out.width; F.tail.height = F.out.height; F.tail.getContext('2d').drawImage(F.out, 0, 0); seam = now; }
      pos = t; at = now;
      if (F.n && d < 1500) gap += (d - gap) * .25;
      F.cv.reverse(); this.draw(v, F.cv[1]); F.p = 0;
      if (++F.n === 1) { F.draw(now); v.after(F.box); this.layer && this.layer.style.setProperty('--blur', this.cf() ? 'none' : `blur(${Cfg.v.blur}px)`); Beat.add(F.draw); }
    };
    v.requestVideoFrameCallback(frame);
  },
  plainV(v) { if (!v || !v._fade) return; const f = v._fade; v._fade = null; Beat.drop(f.draw); f.box.remove(); },
  // Чёткий текст: под блоками ВК лежит тот же фон, но мягкий — мелкие детали не спорят с буквами.
  // Холст маленький, поэтому это почти ничего не стоит, в отличие от backdrop-filter
  small(src, c, mix = 1) {
    const w = src.videoWidth || src.naturalWidth || src.width, y = src.videoHeight || src.naturalHeight || src.height, g = c.getContext('2d');
    if (!w || !y) return;
    const W1 = 320, H1 = Math.max(1, Math.round(W1 * y / w));
    if (c.width !== W1 || c.height !== H1) { c.width = W1; c.height = H1; }
    if (this.cf()) g.filter = `blur(${Math.max(2, W1 * 16 / innerWidth)}px)`;
    g.globalAlpha = mix;
    // с запасом по краям, иначе размытие уводит их в прозрачность
    g.drawImage(src, -12, -12 * H1 / W1, W1 + 24, H1 + 24 * H1 / W1);
  },
  soft(src, l = this.layer) {
    if (!l || l !== this.layer) return;
    const c = l.children[1].firstChild;
    this.small(src, c);
    // яркость самых светлых мест: по ней решаем, насколько притемнить под текстом
    try {
      const g = h('canvas', { width: 32, height: 18 }).getContext('2d', { willReadFrequently: true });
      g.drawImage(src, 0, 0, 32, 18);
      const d = g.getImageData(0, 0, 32, 18).data, a = [];
      for (let i = 0; i < d.length; i += 4) a.push(d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11);
      a.sort((x, y) => x - y); this.lum = [a[Math.floor(a.length * .08)], a[Math.floor(a.length * .93)]];
    } catch { this.lum = [30, 200]; }
    this.shade();
  },
  // Сколько добавить тени, чтобы под текстом было не светлее (на светлом ВК — не темнее) нужного
  shade() {
    const l = this.layer;
    if (!l) return;
    const c = Cfg.v, light = /light/.test(D.body.getAttribute('scheme') || '') && !THEMES.find(x => x.id === c.theme && x.c), a = Math.max(0, c.solid - (this.where() === 'chat' ? 25 : 0)) / 100, dim = 1 - c.dim / 100, [lo, hi] = this.lum || [30, 200];
    let x = 0;
    if (c.clear && a < 1) x = light ? ((222 - 255 * a) / (1 - a) - lo * dim) / (255 - lo * dim) : 1 - (50 - 25 * a) / (1 - a) / Math.max(1, hi * dim);
    l.style.setProperty('--sh', light ? `rgba(255,255,255,${Math.max(0, Math.min(.92, x)).toFixed(3)})` : `rgba(0,0,0,${Math.max(0, Math.min(.85, x)).toFixed(3)})`);
    l.classList.toggle('clear', !!c.clear);
  },
  // Служебные ссылки ВК под меню: «Блог», «Разработчикам», «Информация о контенте»
  foot() {
    const side = D.querySelector('#layout_sidebar, .side_bar_inner');
    if (!side) return;
    for (const a of side.querySelectorAll('#l_content_disclaimer, .left_menu_nav_wrap, a[href*="/blog"], a[href*="/dev"], a[href*="/about"]')) {
      if (a.closest('.LeftMenu__item, .vks-wid') || !side.querySelector('.LeftMenu__item')) continue;
      let n = a;
      while (n.parentElement !== side && !n.parentElement.querySelector('.LeftMenu__item')) n = n.parentElement;
      if (n.classList.contains('vks-foot') === !!Cfg.v.foot) n.classList.toggle('vks-foot', !Cfg.v.foot);
    }
  },
  // Где лежат блоки ВК. Левое меню своей подложки не имеет — кладём её в слое фона, вёрстку ВК не трогаем
  areas() {
    const box = s => { const e = D.querySelector(s), b = e && e.getBoundingClientRect(); return b && b.width && b.height ? b : null; };
    const out = [], add = (b, r) => b && out.push([b.left, b.top, b.width, b.height, r]);
    add(box('#page_header_cont'), 0);
    add(box('.VKCOMMessenger__reforgedRoot') || box('#page_body'), 12);
    const side = D.querySelector('#layout_sidebar') || D.querySelector('.side_bar_inner'), b = side && side.getBoundingClientRect(), wid = box('.vks-wid');
    let bare = null;
    if (b && b.width && b.height) {
      const end = Math.max(side.id ? (side.firstElementChild || side).getBoundingClientRect().bottom - 6 : b.bottom, wid && Wid.box.style.visibility !== 'hidden' ? wid.bottom + 10 : 0);
      const x = Math.max(2, b.left - 18); // подписи внизу меню ВК начинает левее пунктов
      bare = [x, b.top + 8, b.left + Math.min(b.width, 170) - 4 - x, end - b.top - 8, 10]; out.push(bare);
    }
    return { out, bare };
  },
  cf: () => 'filter' in CanvasRenderingContext2D.prototype,
  // Кадр сразу кладём размытым: размывать весь экран на каждый кадр страницы дорого
  draw(v, c) {
    const b = Cfg.v.blur, k = Math.min(1, 1280 / v.videoWidth) * (b > 6 ? .4 : 1), w = Math.round(v.videoWidth * k), y = Math.round(v.videoHeight * k), box = this.layer && this.layer.firstChild, g = c.getContext('2d');
    if (c.width !== w || c.height !== y) { c.width = w; c.height = y; }
    if (this.cf()) g.filter = b && box ? `blur(${b / Math.max(box.clientWidth / w, box.clientHeight / y)}px)` : 'none';
    g.drawImage(v, 0, 0, w, y);
  },
  // soft — старый фон остаётся снизу, пока новый проявляется
  drop(soft) {
    const l = this.layer, url = this.url;
    if (l) { const v = l.querySelector('video'); if (v) { v.pause(); if (v._fade) Beat.drop(v._fade.draw); } if (soft && !D.hidden) { move(l, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => l.remove()); } else l.remove(); }
    this.layer = null;
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1500);
    this.url = '';
  },
  fit() {
    const l = this.layer, st = (e, k, v) => { if (e && e.style[k] !== v && e['_' + k] !== v) { e['_' + k] = v; e.style[k] = v; } };
    if (!l) { Snow.cut = []; return; }
    const [, soft, , shade, bare] = l.children;
    if (this.where() === 'chat') {
      const m = D.querySelector('.VKCOMMessenger__reforgedRoot .ConvoMain, .MEApp .ConvoMain'), r = m && m.getBoundingClientRect();
      for (const e of [soft, shade]) st(e, 'clipPath', 'none');
      st(bare, 'display', 'none'); Snow.cut = [];
      if (!r || !r.width) { l.style.display = 'none'; return; }
      Object.assign(l.style, { display: '', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      return;
    }
    if (l.style.width) Object.assign(l.style, { left: '', top: '', width: '', height: '' });
    if (l.style.display) l.style.display = '';
    const { out, bare: q } = this.areas();
    const path = out.map(([x, y, w, t, r]) => { r = Math.min(r, w / 2, t / 2); const f = n => Math.round(n * 10) / 10; return `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${r} ${r} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + t - r)}A${r} ${r} 0 0 1 ${f(x + w - r)} ${f(y + t)}H${f(x + r)}A${r} ${r} 0 0 1 ${f(x)} ${f(y + t - r)}V${f(y + r)}A${r} ${r} 0 0 1 ${f(x + r)} ${f(y)}Z`; }).join('');
    for (const e of [soft, shade]) st(e, 'clipPath', path ? `path("${path}")` : 'inset(100%)');
    st(bare, 'display', q ? 'block' : 'none');
    if (q) { st(bare, 'left', Math.round(q[0]) + 'px'); st(bare, 'top', Math.round(q[1]) + 'px'); st(bare, 'width', Math.round(q[2]) + 'px'); st(bare, 'height', Math.round(q[3]) + 'px'); }
    // снег за страницей не должен мелькать между строк. clip-path на весь экран стоил треть процессора, поэтому стираем на самом холсте
    Snow.cut = Cfg.v.snow === 'back' ? out : [];
  },
  fx() {
    const v = this.layer && this.layer.querySelector('video');
    if (!v || v._still) return;
    const s = Cfg.v.speed / 100;
    // скорость меняем, только когда она другая: лишняя запись сбивает воспроизведение
    const r = Math.max(.0625, s);
    if (s && v.playbackRate !== r) { clearTimeout(this.rt); const set = () => { v.playbackRate = v.defaultPlaybackRate = r; }; v.paused ? set() : (this.rt = setTimeout(set, 120)); }
    if (s && (s < 1 || Cfg.v.blur)) this.smooth(v); else if (s) this.plainV(v);
    s && !still.matches && !D.hidden && !Rest.on ? v.play().catch(() => {}) : v.pause();
  },
};
const BG_CSS = `
.vks-foot { display: none !important; }
.vks-bg { position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: -1; overflow: hidden; pointer-events: none; }
.vks-bgi { position: absolute; inset: var(--out, 0px); filter: var(--blur, none); }
.vks-snow { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; } .vks-snow.front { z-index: 2147482000; }
.vks-soft, .vks-shade { position: absolute; inset: 0; clip-path: inset(100%); visibility: hidden; } .clear > .vks-soft, .clear > .vks-shade { visibility: visible; }
.vks-soft > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; } .vks-shade { background: var(--sh, transparent); transition: background .3s; }
.vks-bare { position: absolute; display: none; border-radius: 10px; background: var(--vks-block); }
.vks-dim { position: absolute; inset: 0; background: rgba(0,0,0,var(--dim, 0)); }
.vks-bgi > img, .vks-bgi > video, .vks-bgi > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.vks-bgi > .vks-low { inset: -40px; width: calc(100% + 80px); height: calc(100% + 80px); filter: blur(24px); }
.vks-bgi > .vks-1st { inset: 0; width: 100%; height: 100%; filter: none; }
.vks-fr { position: absolute; inset: 0; isolation: isolate; } .vks-fr canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
`;

// ───── панель ─────
const Panel = {
  host: null, root: null, sh: null, box: null, btn: null, tab: 'log', kind: 'd', here: true, q: '', rows: [], more: false, seq: 0, fresh: 0, shown: false,
  start() {
    this.host = h('div', { id: 'vks-panel' });
    this.root = this.host.attachShadow({ mode: 'open' });
    sheet(this.root, CHAT_CSS + PANEL_CSS + TOGGLE_CSS);
    this.vsh = sheet(this.root, '');
    this.btn = h('button', { type: 'button', class: 'fab', title: 'VERDICT ВК (Alt+V)', 'aria-label': 'VERDICT ВК', onclick: () => this.toggle() }, icon('trash', 19), h('span', { class: 'cnt', hidden: true }));
    this.box = h('section', { class: 'box', role: 'dialog', 'aria-label': 'VERDICT ВК', tabindex: '-1', hidden: true });
    this.tst = h('div', { class: 'toast', role: 'status' });
    this.root.append(this.btn, this.box, this.tst);
    D.body.append(this.host);
    this.skin();
    // набор в полях панели не должен срабатывать горячими клавишами ВК
    for (const e of ['keydown', 'keyup', 'keypress', 'paste']) this.root.addEventListener(e, x => {
      if (x.key === 'Escape' && e === 'keydown') {
        const t = x.target;
        if (t.type === 'search' && t.value) { x.preventDefault(); t.value = ''; t.dispatchEvent(new Event('input')); } else this.toggle(false);
      }
      x.stopPropagation();
    });
    // Esc закрывает окно или меню, где бы ни был фокус; пустой выбор чатов — тоже
    D.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const own = Tags.box || List.sel && !List.sel.size && !List.run && !e.composedPath().includes(this.host) && !(e.target.closest && e.target.closest('input, textarea, [contenteditable="true"]'));
      if (!own) return;
      e.preventDefault(); e.stopImmediatePropagation();
      Tags.box ? Tags.close() : List.unchoose();
    }, true);
    // настройки поменяли в другой вкладке
    W.addEventListener('storage', e => { if (e.key === 'vks.cfg' && this.shown && this.tab !== 'log') this.redo(); });
    D.addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyV') { e.preventDefault(); this.toggle(); } }, true);
    let t = 0;
    Store.subs.push((_, del) => {
      if (del && !(this.shown && this.tab === 'log')) { this.fresh += del; this.count(); }
      if (this.shown && this.tab === 'log') { clearTimeout(t); t = setTimeout(() => this.load(), 250); }
    });
  },
  count() { const c = this.btn.lastChild; c.hidden = !this.fresh; c.textContent = this.fresh > 99 ? '99+' : this.fresh; },
  toast(s) {
    if (!this.tst) return;
    this.tst.textContent = s; this.tst.classList.add('on');
    clearTimeout(this.tt); this.tt = setTimeout(() => this.tst.classList.remove('on'), 4000);
  },
  toggle(on = !this.shown) {
    if (on === this.shown) return;
    this.shown = on;
    // гаснет, потом прячется; если успели открыть снова — остаётся
    this.box.inert = !on;
    if (on) this.box.hidden = false;
    else move(this.box, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px) scale(.97)' }], 160).then(() => { if (!this.shown) this.box.hidden = true; });
    this.btn.classList.toggle('on', on); this.btn.tabIndex = on ? -1 : 0;
    if (on) { this.skin(); this.here = !!peerNow(); this.render(); this.box.focus({ preventScroll: true }); }
    else this.btn.focus({ preventScroll: true });
  },
  // Открыть на нужной вкладке
  show(tab, kind) { if (kind) { this.kind = kind; this.here = false; } if (!this.shown) { this.tab = tab; this.toggle(true); if (kind) { this.here = false; this.render(); } } else { this.tab = tab; this.render(); } },
  // Шапка с вкладками одна на всё время: черта под вкладкой переезжает, а не появляется заново
  render() {
    const T = [['log', 'Журнал'], ['wall', 'Фон'], ['look', 'Вид'], ['wid', 'Виджеты'], ['set', 'Настройки']];
    if (!this.nav) {
      const step = e => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, i = T.findIndex(x => x[0] === this.tab);
        if (d) this.go(T[(i + d + T.length) % T.length][0]);
      };
      this.nav = h('nav', { role: 'tablist', onkeydown: step }, T.map(([k, n]) => h('button', { type: 'button', role: 'tab', 'data-k': k, onclick: () => this.go(k) }, n)), h('i'));
      this.body = h('div', { class: 'body' });
      this.box.append(h('header', {}, h('button', { type: 'button', class: 'ic', 'aria-label': 'Закрыть', onclick: () => this.toggle(false) }, icon('x')), this.nav), this.body);
    }
    const old = this.body;
    old.replaceWith(this.body = h('div', { class: 'body' }));
    this.box.classList.toggle('tall', this.tab === 'log');
    for (const b of this.nav.querySelectorAll('button')) { const y = b.dataset.k === this.tab; b.setAttribute('aria-selected', String(y)); b.tabIndex = y ? 0 : -1; }
    this[this.tab]();
    this.line();
  },
  line() {
    const on = this.nav.querySelector('[aria-selected="true"]'), line = this.nav.lastChild.style;
    line.width = on.offsetWidth + 'px'; line.transform = `translateX(${on.offsetLeft}px)`;
  },
  go(k) {
    if (k !== this.tab) this.grow(() => { this.tab = k; this.render(); move(this.body, [{ opacity: 0 }, { opacity: 1 }], 200); });
    this.nav.querySelector('[aria-selected="true"]').focus({ preventScroll: true });
  },
  // Высота по содержимому и меняется плавно; низ с вкладками стоит на месте
  grow(f) {
    const a = this.box.offsetHeight; f();
    const b = this.box.offsetHeight;
    if (a && Math.abs(a - b) > 2) move(this.box, [{ height: a + 'px' }, { height: b + 'px' }], 220);
  },

  // ── журнал
  log() {
    this.fresh = 0; this.count();
    const p = peerNow();
    if (!p) this.here = false;
    let t = 0;
    this.listEl = h('div', { class: 'list' });
    const type = h('label', { class: 'ic knd' + (this.type ? ' on' : ''), title: 'Вложения' }, icon('kind', 18), h('select', { 'aria-label': 'Вложения', onchange: e => { this.type = e.target.value; type.classList.toggle('on', !!this.type); this.load(true); } },
      [['', 'Любые сообщения'], ['photo', 'С фото'], ['video', 'С видео'], ['voice', 'Голосовые'], ['doc', 'С файлами'], ['link', 'Со ссылками']].map(([k, n]) => h('option', { value: k, selected: (this.type || '') === k }, n))));
    this.body.append(h('div', { class: 'bar' },
      h('div', { class: 'line' }, this.seg([['d', 'Удалённые'], ['e', 'Изменённые'], ['m', 'Мне']], this.kind, v => { this.kind = v; this.load(true); }), type),
      h('div', { class: 'line' }, h('input', { type: 'search', class: 'inp', placeholder: 'Текст, автор или чат', 'aria-label': 'Поиск по журналу', value: this.q, oninput: e => { this.q = e.target.value; clearTimeout(t); t = setTimeout(() => this.load(true), 200); } }),
      p ? this.seg([[true, 'Этот чат'], [false, 'Все']], this.here, v => { this.here = v; this.load(true); }) : null)),
      this.listEl);
    this.load(true);
  },
  async load(reset, next) {
    const seq = ++this.seq, el = this.listEl, kind = this.kind, step = 50;
    if (reset) this.want = step;
    if (next) this.want += step;
    if (kind === 'm' && !Store.me) { el._sig = ''; el.replaceChildren(h('p', { class: 'empty' }, 'Ищу…')); }
    const rows = await Store.list(kind, { peer: this.here ? peerNow() : 0, q: this.q, type: this.type, limit: this.want });
    if (seq !== this.seq || !el.isConnected) return;
    // чужое сообщение журнал не меняет: прежние строки не трогаем, иначе закроется раскрытое и слетит выделение
    const sg = m => [kind, this.here, m.p, m.c, m.d, m.e, m.q, (m.v || []).length, Store.name(m.a), Store.photo(m.a), Store.name(m.p)].join('|');
    const sig = [new Date().toDateString(), rows.length >= this.want, this.q, this.type, ...rows.map(sg)].join('\n');
    if (el._sig === sig) { if (reset) this.body.scrollTop = 0; return; }
    const had = el._rows || new Map(), now = new Map();
    el._sig = sig; el._rows = now;
    const top = this.body.scrollTop, out = [];
    let day = '';
    for (const m of rows) {
      const d = dayName(kind === 'm' ? m.t : m[kind]);
      if (d !== day) out.push(h('h3', {}, day = d));
      const k = sg(m), r = had.get(k) || this.row(m, kind);
      now.set(k, r); out.push(r);
    }
    if (!rows.length) out.push(h('p', { class: 'empty' }, this.q || this.type ? 'Ничего не нашлось' : kind === 'm' ? 'Тебя пока не упоминали и не отвечали тебе' : (kind === 'd' ? 'Удалённых' : 'Изменённых') + (this.here && peerNow() ? ' в этом чате' : '') + ' пока нет'));
    else if (rows.length >= this.want) out.push(h('button', { type: 'button', class: 'lnk wide', onclick: () => this.load(false, true) }, 'Показать ещё'));
    el.replaceChildren(...out);
    this.body.scrollTop = reset ? 0 : top;
  },
  row(m, kind) {
    const ph = Store.photo(m.a), nm = Store.name(m.a);
    const letter = () => h('span', { class: 'ava' }, (Array.from(nm)[0] || '').toUpperCase());
    return h('article', { class: 'row' },
      ph ? h('img', { class: 'ava', src: ph, alt: '', loading: 'lazy', onerror() { this.replaceWith(letter()); } }) : letter(),
      h('div', { class: 'in' },
        h('div', { class: 'vks-top' }, h('b', {}, nm), h('time', {}, when(m.t)), kind === 'e' ? h('span', { class: 'vks-sub' }, 'изменено ' + when(m.e)) : m.d ? View.deleted(m) : null),
        !this.here ? h('button', { type: 'button', class: 'lnk chat', title: 'Перейти к сообщению', onclick: () => this.jump(m) }, List.title(m.p)) : null,
        kind === 'e' ? View.versions(m) : View.body(m),
        kind === 'd' && m.v && m.v.length ? h('details', {}, h('summary', {}, 'До удаления меняли'), View.versions(m)) : null),
      h('button', { type: 'button', class: 'ic go', title: 'К месту в переписке', 'aria-label': 'К месту в переписке', onclick: () => this.jump(m) }, icon('go')));
  },
  // Удалённого в ВК уже нет — открываем ближайшее живое перед ним
  async jump(m) {
    let c = m.c;
    if (m.d) {
      const all = await rq(Store.db.transaction('msgs').objectStore('msgs').getAll(IDBKeyRange.bound([m.p, Math.max(0, m.c - 400)], [m.p, m.c + 400])));
      const live = all.filter(x => !x.d).map(x => x.c);
      c = live.filter(x => x < m.c).pop() || live[0] || 0;
    }
    const el = c && [...D.querySelectorAll('article.ConvoHistory__messageBlock')].find(a => { const i = Chat.who(a); return i && i.p === m.p && i.c === c; });
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' });
      move(el, [{ background: 'transparent' }, { background: 'color-mix(in srgb, var(--vkui--color_background_accent_themed) 22%, transparent)', offset: .3 }, { background: 'transparent' }], 1600);
      return;
    }
    List.open(m.p, c);
  },

  // Перерисовать вкладку на месте: прокрутка и фокус остаются
  redo() {
    const S = 'button, input, select', top = this.body.scrollTop, n = [...this.body.querySelectorAll(S)].indexOf(this.root.activeElement);
    this.grow(() => { this.body.replaceChildren(); this[this.tab](); }); this.body.scrollTop = top; this.line();
    const el = n >= 0 && this.body.querySelectorAll(S)[n];
    if (el) el.focus({ preventScroll: true });
  },
  save(p) { this.soft(() => { Cfg.set(p); this.redo(); }); },
  // Плавная смена вида: старая картинка перетекает в новую
  soft(f) { if (!D.startViewTransition || still.matches || D.hidden || this.busy) return f(); this.busy = true; const t = D.startViewTransition(f); t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {}); t.finished.catch(() => {}).then(() => { this.busy = false; }); },
  // Панель берёт оттенок фона, а акцент на ней всегда читается
  skin() {
    if (!this.host) return;
    const b = Look.bg(), w = wallOf(b), t = w ? w.a : Look.tint, light = /light/.test(D.body.getAttribute('scheme') || ''), st = this.host.style;
    this.host.classList.toggle('light', light);
    const vc = Veil.css(); if (vc !== this.vcss) this.vsh.replaceSync(this.vcss = vc);
    this.host.classList.toggle('over', !!b.k);
    this.host.classList.toggle('dr', D.documentElement.matches('[data-darkreader-mode], [data-darkreader-scheme]'));
    if (b.k && t) st.setProperty('--bg', mix(t, light ? '#ffffff' : '#17181a', light ? 8 : 9)); else st.removeProperty('--bg');
    const c = Cfg.v, th = ((THEMES.find(x => x.id === c.theme) || {}).c || [])[5], bw = wallOf(c.bg), a = isHex(c.accent) ? c.accent : bw ? bw.a : th;
    if (a) { const r = readable(a, light); st.setProperty('--ac', r); st.setProperty('--on', ink(r)); } else { st.removeProperty('--ac'); st.removeProperty('--on'); }
  },

  // ── фон
  wall() {
    const c = Cfg.v, peer = peerNow(), own = peer && c.chatBg[peer] || null;
    if (!peer) this.one = false;
    const cur = this.one ? own || { k: '' } : c.bg;
    const setBg = b => {
      const old = cur.f;
      if (this.one) { const m = { ...c.chatBg }; b.k ? (m[peer] = b) : delete m[peer]; this.save({ chatBg: m }); } else this.save({ bg: b });
      if (old && old !== b.f) Files.del(old).catch(() => {});
    };
    const w = wallOf(cur);
    if (!this.cat) this.cat = w ? w.c : [11, 0, 1].includes(new Date().getMonth()) ? 'winter' : 'city';
    const file = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm', hidden: true, onchange: async () => {
      const f = file.files[0];
      file.value = '';
      if (!f) return;
      const id = 'bg' + Date.now();
      try { await Files.put(id, await this.shrink(f)); setBg({ k: 'file', f: id, n: f.name }); } catch { this.toast('Не получилось сохранить файл'); }
    } });
    const url = h('input', { type: 'url', class: 'inp', placeholder: 'Ссылка https://…', 'aria-label': 'Ссылка на фон', value: cur.k === 'url' ? cur.u : '' });
    this.body.append(...[
      h('div', { class: 'line two' }, this.seg(WALL_CATS, this.cat, v => { this.cat = v; this.redo(); })),
      h('div', { class: 'walls' }, WALLS.filter(x => x.c === this.cat).map(x => h('button', { type: 'button', title: x.n, 'aria-label': x.n, 'aria-pressed': String(w === x), onclick: () => setBg({ k: 'wall', id: x.id }) }, h('img', { src: wallThumb(x), alt: '', decoding: 'sync' })))),
      this.cat === 'winter' && !still.matches ? this.snow() : null,
      h('div', { class: 'line acts' }, h('button', { type: 'button', class: 'lnk', onclick: () => file.click() }, cur.k === 'file' ? 'Другой файл' : 'Свой файл'),
        h('button', { type: 'button', class: 'lnk', onclick: () => { this.link = !this.link; this.redo(); if (this.link) this.body.querySelector('input[type="url"]').focus(); } }, 'По ссылке'),
        cur.k ? h('button', { type: 'button', class: 'lnk', onclick: () => setBg({ k: '' }) }, this.one ? 'Как везде' : 'Убрать') : null, file),
      this.link || cur.k === 'url' ? h('form', { class: 'line', onsubmit: e => { e.preventDefault(); const u = url.value.trim(); if (safeUrl(u)) setBg({ k: 'url', u }); else this.toast('Нужна ссылка, начинается с https://'); } }, url, h('button', { class: 'btn' }, 'Поставить')) : null,
      peer ? h('div', { class: 'opt' }, h('span', {}, 'Для чего'), this.seg([[false, 'Все чаты'], [true, 'Этот чат']], !!this.one, v => { this.one = v; this.redo(); })) : null,
      ...(c.bg.k || own ? [
        this.one ? null : this.pick('Где', 'bgWhere', [['page', 'Весь ВК'], ['chat', 'Переписка']]),
        this.flag('Чёткий текст', 'clear'), this.range('Затемнение', 'dim', 0, 90, '%'), this.range('Размытие', 'blur', 0, 40, ' px'), this.range('Плотность', 'solid', 0, 100, '%'), still.matches ? null : this.range('Скорость', 'speed', 0, 100, '%')] : [])].filter(Boolean));
  },

  // ── вид
  look() {
    const c = Cfg.v, bw = wallOf(c.bg), std = bw ? bw.a : ((THEMES.find(t => t.id === c.theme) || {}).c || [])[5] || '#529ef4';
    const flat = !!D.querySelector('.ConvoHistory__messageBlock--withoutBubbles');
    this.body.append(...[
      h('div', { class: 'themes' }, THEMES.map(t => h('button', { type: 'button', 'aria-pressed': String(c.theme === t.id), onclick: () => this.save({ theme: t.id }) },
        h('i', { css: t.c ? { background: t.c[1], '--a': t.c[2] } : { ...(this.host.classList.contains('light') ? { '--a': '#e6e8eb', background: '#ffffff' } : { '--a': '#2f2f31', background: '#1b1b1c' }) } }, h('b', { css: { color: t.c ? t.c[5] : '#529ef4' } })), t.n))),
      this.color('Акцент', 'accent', std),
      h('label', { class: 'opt' }, h('span', {}, 'Шрифт'), h('select', { class: 'inp', css: c.font ? { fontFamily: `"${c.font}"` } : {}, onchange: e => this.save({ font: e.target.value }) }, FONTS.map(f => h('option', { value: f, selected: c.font === f, css: f ? { fontFamily: `"${f}"` } : {} }, f || 'Как в ВК')))),
      this.range('Текст', 'size', 11, 22, ' px', 13),
      ...(flat ? [] : [this.range('Скругление', 'radius', 0, 24, ' px', 14), this.color('Чужие пузыри', 'bubIn', '#26282c'), this.color('Мои пузыри', 'bubOut', '#2b5278')]),
      this.pick('Аватарки', 'ava', [['', 'Круг'], ['soft', 'Мягкие'], ['square', 'Квадрат']]),
      this.pick('Ширина', 'width', [[0, 'Как в ВК'], [85, '85%'], [100, 'Вся']]), this.flag('Сообщения на всю ширину чата', 'wide'),
      D.querySelector('.ny-garland, #ny-garland, #ny_garland, [class*="GarlandParts__"]') || !c.garland ? this.flag('Гирлянда', 'garland') : null,
      still.matches ? null : this.snow(),
      this.range('Стикеры', 'stk', 30, 100, '%'),
      this.flag('Быстрые чаты в углу', 'fc'), this.flag('Ссылки ВК под меню', 'foot'), this.flag('Звезда у админов бесед', 'adm'),
      this.fold('Свой CSS', 'css', () => h('textarea', { class: 'inp code', rows: 4, spellcheck: false, 'aria-label': 'Свой CSS', onchange: e => Cfg.set({ css: e.target.value }) }, c.css)),
      this.sure('Сбросить фон и вид', () => {
        const d = structuredClone(Cfg.def);
        for (const k of ['del', 'mine', 'edits', 'keep', 'noRead', 'noType', 'readOf', 'typeOf', 'fast', 'tpl', 'tplOn', 'askCall', 'noPlayed', 'noStat', 'tags', 'tagOf', 'sort', 'veil', 'vName', 'vAva', 'vText', 'vList', 'vAtt', 'vPow', 'vHover', 'vKey', 'wid', 'wFold', 'wTodo', 'wEnd', 'wNote', 'wName', 'wDate']) d[k] = c[k];
        for (const b of [c.bg, ...Object.values(c.chatBg)]) if (b.f) Files.del(b.f).catch(() => {});
        this.save(d);
      })].filter(Boolean));
  },
  snow() { return this.pick('Снег', 'snow', [['', 'Нет'], ['back', 'За страницей'], ['front', 'Поверх']]); },
  // ── виджеты
  wid() {
    const c = Cfg.v, all = [...c.wid, ...Wid.kinds.map(x => x[0]).filter(k => !c.wid.includes(k))], name = Object.fromEntries(Wid.kinds);
    const set = w => { Cfg.set({ wid: w }); this.redo(); };
    this.body.append(...all.flatMap(k => {
      const i = c.wid.indexOf(k), id = 'w-' + k;
      return [h('div', { class: 'opt' }, h('label', { for: id, class: 'grow' }, name[k]),
        i > 0 ? h('button', { type: 'button', class: 'ic sm', title: 'Выше', 'aria-label': name[k] + ': выше', onclick: () => { const w = [...c.wid]; w.splice(i, 1); w.splice(i - 1, 0, k); set(w); } }, icon('lift', 14)) : null,
        h('input', { type: 'checkbox', role: 'switch', class: 'sws', id, checked: i >= 0, onchange: e => set(e.target.checked ? [...c.wid, k] : c.wid.filter(x => x !== k)) })),
      k === 'ny' && i >= 0 ? h('div', { class: 'line' }, h('input', { type: 'text', class: 'inp', maxlength: 40, placeholder: 'До Нового года', 'aria-label': 'Название отсчёта', value: c.wName, onchange: e => Cfg.set({ wName: e.target.value.trim() }) }),
        h('input', { type: 'date', class: 'inp', 'aria-label': 'Дата отсчёта', value: c.wDate, onchange: e => Cfg.set({ wDate: e.target.value }) })) : null].filter(Boolean);
    }));
  },
  // Большие картинки ужимаем до размеров экрана
  async shrink(f) {
    if (!f.type.startsWith('image/')) return f;
    const bm = await createImageBitmap(f), k = Math.min(1, 2560 / Math.max(bm.width, bm.height));
    if (k === 1 && f.size < 3e6) return f;
    const cv = h('canvas'); cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k);
    cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height);
    return new Promise((ok, no) => cv.toBlob(b => (b ? ok(b) : no()), 'image/webp', .9));
  },

  // ── настройки
  set() {
    this.body.append(
      this.flag('Нечиталка во всех чатах', 'noRead'), this.flag('Неписалка во всех чатах', 'noType'), this.flag('Слушать голосовые незаметно', 'noPlayed'), ...this.veil(), h('hr'),
      this.flag('Удалённые в переписке', 'del'), this.flag('И мои удалённые', 'mine'),
      this.pick('Правки', 'edits', [['chip', 'Кнопкой'], ['open', 'Сразу'], ['off', 'Скрыть']]), h('hr'),
      this.flag('Быстрое открытие чатов', 'fast'), still.matches ? null : this.flag('Пауза фона, когда ВК не активен', 'rest'), this.flag('Без аналитики ВК', 'noStat'), this.flag('Шаблоны у поля ввода', 'tplOn'), this.flag('Спрашивать перед звонком', 'askCall'),
      this.pick('Хранить, дней', 'keep', [[7, '7'], [30, '30'], [90, '90'], [0, 'Всегда']]),
      h('div', { class: 'opt' }, this.sure('Очистить историю', async () => { await Store.wipe(); this.toast('История очищена'); }), h('span', { class: 'ver' }, 'Версия 0.9.14')));
  },

  veil() {
    const row = this.flag('Размыть личное', 'veil');
    // без for подпись нажимала бы первую кнопку внутри, а не тумблер
    row.htmlFor = row.lastChild.id = 'veil';
    row.lastChild.before(h('button', { type: 'button', class: 'lnk set', 'aria-expanded': String(!!this.f_veil), onclick: e => { e.preventDefault(); this.f_veil = !this.f_veil; this.redo(); } }, this.f_veil ? 'Свернуть' : 'Настроить'));
    if (!this.f_veil) return [row];
    return [row, h('div', { class: 'sub' }, this.flag('Имена', 'vName'), this.flag('Фото профилей', 'vAva'), this.flag('Текст сообщений', 'vText'), this.flag('Последнее сообщение в списке', 'vList'), this.flag('Картинки и файлы', 'vAtt'),
      this.range('Сила', 'vPow', 3, 20, ' px'), this.flag('Показывать под курсором', 'vHover'), this.hotkey('Клавиши', 'vKey'))];
  },
  hotkey(n, k) {
    const say = () => { b.textContent = Cfg.v[k] || 'Задать'; x.style.visibility = Cfg.v[k] ? '' : 'hidden'; };
    const x = h('button', { type: 'button', class: 'ic sm', title: 'Убрать', 'aria-label': n + ': убрать', onclick: () => { Cfg.set({ [k]: '' }); say(); } }, icon('x', 12));
    const done = v => { if (Veil.rec !== done) return; Veil.rec = null; if (v) Cfg.set({ [k]: v }); say(); };
    const b = h('button', { type: 'button', class: 'lnk', onblur: () => done(), onclick: () => { if (Veil.rec === done) return done(); b.focus(); Veil.rec = done; b.textContent = 'Нажми сочетание'; } });
    say();
    return h('div', { class: 'opt' }, h('span', {}, n), h('span', { class: 'line' }, x, b));
  },

  // ── детали
  fold(n, id, body) {
    const d = h('details', { class: 'fold', open: this['f_' + id], ontoggle: () => { this['f_' + id] = d.open; } }, h('summary', {}, n), body());
    return d;
  },
  seg(opts, cur, cb) {
    const el = h('div', { class: 'seg' }, opts.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: e => { for (const b of el.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); cb(v); } }, n)));
    return el;
  },
  pick(n, k, opts) { return h('div', { class: 'opt' }, h('span', {}, n), this.seg(opts, Cfg.v[k], v => this.soft(() => Cfg.set({ [k]: v })))); },
  flag(n, k) { return h('label', { class: 'opt' }, h('span', {}, n), h('input', { type: 'checkbox', role: 'switch', class: 'sws', checked: Cfg.v[k], onchange: e => Cfg.set({ [k]: e.target.checked }) })); },
  // std — показать, пока своё значение не задано
  range(n, k, a, b, u, std) {
    const raw = Cfg.v[k], none = std != null && raw === Cfg.def[k], say = h('output', {}, none ? 'как в ВК' : raw + u);
    const x = std != null ? h('button', { type: 'button', class: 'ic sm', title: 'Как в ВК', 'aria-label': n + ': как в ВК', css: { visibility: none ? 'hidden' : '' }, onclick: () => { Cfg.set({ [k]: Cfg.def[k] }); inp.value = std; say.textContent = 'как в ВК'; x.style.visibility = 'hidden'; } }, icon('x', 12)) : null;
    let raf = 0;
    const inp = h('input', { type: 'range', min: String(a), max: String(b), 'aria-label': n, oninput: () => { say.textContent = inp.value + u; if (x) x.style.visibility = ''; if (!raf) raf = requestAnimationFrame(() => { raf = 0; Cfg.set({ [k]: Number(inp.value) }); }); } });
    inp.value = none ? std : raw;
    return h('div', { class: 'opt sl' }, h('span', {}, n), inp, x, say);
  },
  color(n, k, std) {
    const x = h('button', { type: 'button', class: 'ic sm', title: 'Сбросить', 'aria-label': n + ': сбросить', css: { visibility: Cfg.v[k] ? '' : 'hidden' }, onclick: () => { Cfg.set({ [k]: '' }); inp.value = std; x.style.visibility = 'hidden'; } }, icon('x', 12));
    const inp = h('input', { type: 'color', 'aria-label': n, oninput: () => { x.style.visibility = ''; Cfg.set({ [k]: inp.value }); } });
    inp.value = Cfg.v[k] || std;
    return h('div', { class: 'opt' }, h('span', {}, n), h('span', { class: 'line' }, x, inp));
  },
  sure(n, cb) {
    let on = 0;
    const b = h('button', { type: 'button', class: 'lnk wide', onclick: () => {
      if (on) { clearTimeout(on); on = 0; b.classList.remove('bad'); b.textContent = n; cb(); return; }
      b.textContent = 'Точно? Нажми ещё раз'; b.classList.add('bad');
      on = setTimeout(() => { on = 0; b.textContent = n; b.classList.remove('bad'); }, 3000);
    } }, n);
    return b;
  },
};
const PANEL_CSS = `
:host { all: initial; --bg: var(--vkui--color_background_modal, #222224); --tx: var(--vkui--color_text_primary, #e1e3e6); --tx2: var(--vkui--color_text_secondary, #9a9ca1); --ac: var(--vkui--color_background_accent, #529ef4);
  --ln: color-mix(in srgb, var(--tx) 12%, transparent); --fl: color-mix(in srgb, var(--tx) 8%, transparent); color: var(--tx); font: 13px/18px var(--vkui--font_family_base, system-ui, sans-serif); }
* { box-sizing: border-box; } [hidden] { display: none !important; }
button, input, select, textarea { font: inherit; color: inherit; }
button { border: 0; background: none; padding: 0; cursor: pointer; text-align: left; }
:focus-visible { outline: 2px solid var(--ac); outline-offset: 2px; } .box:focus { outline: none; }
.fab { position: fixed; left: 8px; bottom: 8px; z-index: 2147483000; display: flex; align-items: center; gap: 4px; min-width: 32px; height: 32px; padding: 0 7px; border-radius: 6px; color: var(--tx2); }
.fab:hover { color: var(--tx); background: var(--fl); } .fab.on { opacity: 0; pointer-events: none; }
.cnt { font-variant-numeric: tabular-nums; color: var(--tx); }
.fab { transition: background .15s, color .15s, opacity .15s; } .over .fab { background: var(--bg); color: var(--tx); box-shadow: 0 0 0 1px var(--ln); }
.box { transform-origin: 0 100%; transition: opacity .16s, transform .2s cubic-bezier(.2,.7,.3,1); }
@starting-style { .box:not([hidden]) { opacity: 0; transform: translateY(12px) scale(.97); } }
.pop { animation: pop .14s cubic-bezier(.2,.7,.3,1); } @keyframes pop { from { opacity: 0; transform: translateY(-4px) scale(.98); } }
.seg button, .lnk, nav button, .ic, .btn, .walls img, .themes i { transition: color .15s, background .15s, box-shadow .15s, filter .15s; } .dot { transition: box-shadow .12s, transform .12s; } .dot:hover { transform: scale(1.12); }
.over .box, .over .pop, .over .toast { box-shadow: 0 0 0 1px var(--ln), 0 8px 28px rgba(0,0,0,.45); }
@media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
.chat { display: block; padding: 0; font-size: 12px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.box { position: fixed; left: 8px; bottom: 8px; z-index: 2147483000; width: min(332px, calc(100vw - 16px)); max-height: min(500px, calc(100vh - 16px)); display: flex; flex-direction: column-reverse; overflow: hidden; border-radius: 8px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 4px 16px rgba(0,0,0,.25); }
.box.tall { height: 500px; }
header { display: flex; align-items: center; padding: 0 14px 0 4px; height: 40px; flex: none; box-shadow: inset 0 1px 0 var(--ln); }
nav { position: relative; display: flex; justify-content: space-between; flex: 1; margin-left: 10px; font-weight: 500; }
nav i { position: absolute; left: 0; top: 0; height: 2px; color: var(--ac); background: currentColor; transition: transform .22s cubic-bezier(.2,.7,.3,1), width .22s cubic-bezier(.2,.7,.3,1); }
nav button { height: 40px; color: var(--tx2); white-space: nowrap; } nav button:focus-visible { outline: none; text-decoration: underline; text-underline-offset: 4px; } nav button:hover, nav button[aria-selected="true"] { color: var(--tx); }
.ic { flex: none; width: 32px; height: 32px; border-radius: 6px; display: grid; place-items: center; color: var(--tx2); } .ic:hover { background: var(--fl); color: var(--tx); } .ic.sm { width: 24px; height: 24px; }
.body { flex: 1; min-height: 0; overflow: auto; padding: 8px 14px; scrollbar-width: thin; scrollbar-color: var(--ln) transparent; overscroll-behavior: contain; }
.line { display: flex; align-items: center; gap: 8px; }
.bar { position: sticky; top: 0; z-index: 2; padding-bottom: 8px; background: var(--bg); } .bar .line { justify-content: space-between; } .bar .line + .line { margin-top: 6px; }
.seg { display: flex; flex-wrap: wrap; gap: 0 14px; } .seg button { padding: 5px 0; color: var(--tx2); white-space: nowrap; } .seg button:hover, .seg button[aria-pressed="true"] { color: var(--tx); } .seg button[aria-pressed="true"] { box-shadow: inset 0 -2px 0 currentColor; }
.inp { width: 100%; height: 30px; padding: 0 10px; border: 0; border-radius: 6px; background: var(--fl); outline: none; transition: box-shadow .15s; } .inp:focus { box-shadow: 0 0 0 1px var(--ac); } .inp::placeholder { color: var(--tx2); }
textarea.inp { display: block; height: auto; padding: 8px 10px; resize: vertical; } .code { font: 12px/17px Consolas, monospace; }
hr { height: 1px; margin: 6px 0; border: 0; background: var(--ln); }
.list h3 { margin: 12px 0 2px; font-size: 13px; font-weight: 400; color: var(--tx2); } .list h3:first-child { margin-top: 6px; }
.row { position: relative; display: flex; gap: 8px; padding: 6px 0; }
:host(.light) .vks-tag, :host(.light) .vks-red, :host(.light) .vks-ver del { color: #b32d36; } :host(.light) .vks-ver ins { color: #1f7a33; }
.row .go { position: absolute; right: 0; top: 4px; background: var(--bg); opacity: 0; transition: opacity .15s; } .row:hover .go, .go:focus-visible { opacity: 1; }
.in { flex: 1; min-width: 0; overflow-wrap: anywhere; } .in b { font-weight: 500; }
.ava { flex: none; width: 28px; height: 28px; border-radius: 50%; object-fit: cover; display: grid; place-items: center; background: var(--fl); color: var(--tx2); }
details { margin-top: 6px; } summary { cursor: pointer; color: var(--tx2); }
.empty { margin: 34px 0; text-align: center; color: var(--tx2); } .ver { color: var(--tx2); }
.sub { margin: 0 0 4px 1px; padding-left: 12px; box-shadow: inset 1px 0 0 var(--ln); } .set { margin-left: auto; } .grow { flex: 1; cursor: pointer; } input[type="date"] { flex: 0 0 138px; min-width: 0; padding-right: 4px; }
.fold { margin: 0; } .fold summary { padding: 7px 0; } .fold summary:hover { color: var(--tx); }
.walls { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin: 4px 0; }
.walls button { position: relative; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 4px; } .walls img { display: block; width: 100%; height: 100%; object-fit: cover; }
.walls button:hover img { filter: brightness(1.18); } .walls button[aria-pressed="true"]::after { content: ''; position: absolute; inset: 0; color: var(--tx); border: 2px solid currentColor; border-radius: 4px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.5); }
.acts { gap: 20px; } .lnk { padding: 6px 0; color: var(--ac); } .lnk:hover { text-decoration: underline; } .lnk.bad { color: #e5736b; } :host(.light) .lnk.bad { color: #b32d36; }
.themes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 4px 0; }
.themes button { color: var(--tx2); font-size: 12px; } .themes button:hover, .themes button[aria-pressed="true"] { color: var(--tx); }
.themes i { position: relative; display: block; height: 32px; margin-bottom: 2px; border-radius: 4px; box-shadow: inset 0 0 0 1px var(--ln); } .themes button[aria-pressed="true"] i { box-shadow: 0 0 0 2px currentColor; }
.themes i::before, .themes b { content: ''; position: absolute; height: 6px; border-radius: 3px; } .themes i::before { left: 6px; top: 7px; width: 55%; background: var(--a); } .themes b { right: 6px; bottom: 7px; width: 36%; background: currentColor; }
select.inp { width: 170px; height: 28px; padding: 0 6px; } option { color: #111; background: #fff; }
.opt { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 30px; } label.opt { cursor: pointer; } .sl { gap: 8px; } .sl > span { flex: 0 0 84px; } .sl input { flex: 1; min-width: 0; }
output { flex: 0 0 auto; min-width: 56px; white-space: nowrap; text-align: right; color: var(--tx2); font-variant-numeric: tabular-nums; }
input[type="range"] { display: block; width: 100%; height: 20px; margin: 0; appearance: none; background: none; cursor: pointer; }
input[type="range"]::-webkit-slider-runnable-track { height: 2px; color: color-mix(in srgb, var(--tx2) 60%, transparent); background: currentColor; } input[type="range"]::-webkit-slider-thumb { appearance: none; width: 14px; height: 14px; margin-top: -6px; border-radius: 50%; color: var(--tx); background: currentColor; }
input[type="range"]::-moz-range-track { height: 2px; color: color-mix(in srgb, var(--tx2) 60%, transparent); background: currentColor; } input[type="range"]::-moz-range-thumb { width: 14px; height: 14px; border: 0; border-radius: 50%; color: var(--tx); background: currentColor; }
input[type="color"] { box-shadow: 0 0 0 1px var(--ln); width: 20px; height: 20px; padding: 0; border: 0; border-radius: 50%; overflow: hidden; background: none; cursor: pointer; } input[type="color"]::-webkit-color-swatch-wrapper { padding: 0; } input[type="color"]::-webkit-color-swatch { border: 0; } input[type="color"]::-moz-color-swatch { border: 0; }
.sws { appearance: none; position: relative; flex: none; width: 34px; height: 20px; margin: 0; border-radius: 10px; box-shadow: inset 0 0 0 1.5px var(--tx2); cursor: pointer; transition: background .15s, box-shadow .15s; } .sws::after { content: ''; position: absolute; left: 3px; top: 3px; width: 14px; height: 14px; box-sizing: border-box; border: 2px solid transparent; border-radius: 50%; background: var(--tx2) content-box; transition: transform .15s, border-width .15s; } .sws:checked { color: var(--ac); background: currentColor; box-shadow: none; } .sws:checked::after { transform: translateX(14px); border-width: 0; background-color: #fff; }
.btn { flex: none; height: 30px; padding: 0 14px; border-radius: 6px; background: var(--fl); } .btn:hover { background: var(--ln); } .btn.main { background: var(--ac); color: var(--on, var(--vkui--color_text_contrast_themed, #fff)); }
:host(.dr) .inp:not(:focus), :host(.dr) .btn:not(.main, .red) { box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 22%, transparent); }
.pop { position: fixed; z-index: 2147483001; display: flex; flex-direction: column; gap: 10px; width: 264px; padding: 14px; border-radius: 8px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 6px 20px rgba(0,0,0,.35); } .pop b { font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pop p { margin: 0; color: var(--tx2); } .names { max-height: 144px; overflow: auto; scrollbar-width: thin; } .names div { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .btn.red { background: #b8443d; color: #fff; }
.menu { width: auto; min-width: 180px; gap: 0; padding: 4px; } .menu button { display: flex; align-items: center; gap: 10px; padding: 6px 12px 6px 8px; border-radius: 5px; } .menu button { transition: background .12s; } .menu button:hover { background: var(--fl); } .menu button:focus-visible { background: var(--ln); outline: none; } .menu svg { color: var(--tx2); }
.dots { display: flex; justify-content: space-between; align-items: center; } .dot { width: 20px; height: 20px; border-radius: 50%; } .dot[aria-pressed="true"] { color: var(--tx); box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px currentColor; } .dots input { width: 20px; height: 20px; } .dots .none { border: 1px dashed var(--tx2); } .dots .none::-webkit-color-swatch { background: none !important; } .dots .none::-moz-color-swatch { background: none !important; }
.words { display: flex; flex-wrap: wrap; gap: 4px 14px; } .words button:hover { text-decoration: underline; }
.toast { position: fixed; left: 50%; bottom: 28px; z-index: 2147483001; transform: translateX(-50%); max-width: min(420px, 90vw); padding: 9px 14px; border-radius: 6px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln); opacity: 0; translate: 0 6px; pointer-events: none; transition: opacity .2s, translate .2s cubic-bezier(.2,.7,.3,1); } .toast.on { opacity: 1; translate: 0 0; }
.inp::-webkit-search-cancel-button { display: none; } .bar .seg { flex: none; flex-wrap: nowrap; } .bar .inp { flex: 1; min-width: 0; width: 0; } .knd { position: relative; width: 28px; height: 28px; cursor: pointer; } .knd.on { color: var(--ac); } .knd:focus-within { outline: 2px solid var(--ac); } .knd select { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; }
.tpls button:focus-visible { outline-offset: -2px; } .tpls { max-height: 208px; margin: -6px -8px 0; overflow: auto; scrollbar-width: thin; } .tpls > div { display: flex; align-items: center; border-radius: 5px; } .tpls > div:hover { background: var(--fl); } .tpls button:first-child { flex: 1; min-width: 0; padding: 6px 8px; border-radius: 5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .tpls .ic { opacity: 0; } .tpls > div:hover .ic, .tpls .ic:focus-visible { opacity: 1; }
`;

// ───── запуск ─────
Log.start();
Rest.start();
Net.hook();
sheet(D, CHAT_CSS + BG_CSS + LIST_CSS + WID_CSS + TOGGLE_CSS);
Look.start();
Chat.start();
Tags.start();
Call.start();
Veil.start();
Keys.start();
Snow.start();
Wid.start();
List.start();
(function who(n) {
  const id = num(W.vk && W.vk.id);
  if (id > 0) Store.start(id);
  else if (!Store.uid && n < 600) setTimeout(who, 200, n + 1);
})(0);
const ready = () => Panel.start();
D.body && D.readyState !== 'loading' ? ready() : D.addEventListener('DOMContentLoaded', ready, { once: true });

})();
