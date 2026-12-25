// ==UserScript==
// @name         VERDICT ВК
// @namespace    verdict.vk
// @version      0.9.5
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
    font: '', size: 0, radius: -1, bubIn: '', bubOut: '', ava: '', width: 0, garland: true, css: '',
    del: true, mine: false, edits: 'chip', keep: 30, noRead: false, noType: false, readOf: {}, typeOf: {}, fast: true, tags: {}, tagOf: {}, sort: '',
    tpl: [], tplOn: true, askCall: true, noPlayed: false, noStat: true, adm: true, snow: '', wid: [], wNote: '', wName: '', wDate: '', fc: true, veil: false, stk: 100,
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
    v.wid = Array.isArray(v.wid) ? [...new Set(v.wid)].filter(k => ['clock', 'cal', 'ny', 'wait', 'day', 'note'].includes(k)) : [];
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
  clean: s => String(s).replace(/https?:\S+/g, 'адрес').replace(/["'«`][^"'»`]*["'»`]/g, '«…»').replace(/\d+/g, '#').slice(0, 160),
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
      версия: '0.9.5', браузер: navigator.userAgent, окно: [innerWidth, innerHeight, devicePixelRatio], ядер: navigator.hardwareConcurrency,
      чатов: s && s.convos.size, людей: s && s.peers && s.peers.size, ещё: a && a.hasMore, сбросов: s && s.meta && s.meta.resyncCount,
      выбрано: List.sel && List.sel.size, удаляется: List.run && { i: List.run.i, n: List.run.n }, загрузка: !!List.loading,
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

// ───── список фонов ─────
// Файл собирает tools/walls.py: раздел, название, вид (v — видео Mixkit, p — фото из walls/), id, акцент, превью
const WALLS = [
  { c: 'winter', n: 'Снегопад', k: 'v', id: 8412, a: '#a9c4dc', t: 'UklGRkYNAABXRUJQVlA4IDoNAABwKgCdASoAAZAAPrFQok2nJCMiJdFK+OAWCWllaI+gtv7D/W2tOkAcQTQHoBNRY+fpuXec7dmctvhhx4d/1hdqGFKxm7pu7kvBNWzXqhdT+06kAElnwo1xW55E+XaSIufWQjbkWlq1diO9yboVBRS9j5eIJ20+FB+hE+ht8D4q8PUoXi8wfBmo5xH8DrXUM+dl13G7Z8MLXGyGyOhsT42uGMByNg6WhkKmS+Ch1s2wBrvytQjrTRsgtzCaOe5Mbo5gt3YORz2euw1vz3zdD3RfPOvLMYqC7d10rogi8WERQtLJohNwDmZhsh4Z+S0/aELNAaC1gdo/1EjpF8voCFcnlxzcqKwXWC11T5v5ka4XbcJME6ErQmwEFL/Rcftoc+FSqIUoor2nek79YefI0yOMgRAArSRnGj1S6CBiPQCCYpM2kEHd2gljoPPIgT9iBBousFdNC3xzGqZl2AAA/vgNpgSQ/dgr+jXPVOSAvV+F8Z3cJ7qcRfTWLuoPGQC1mlCWRo8s3+GxPrdAto/jHqYaLLf1OxxBE3jhYxKeURgCWkh1lDFxcIXoMCgPGOx8vpmignBZJEWjfPcyHGkqTyBWJ+FKclRJUgMCcj6My1IqqVUl3hUdLPmCbSBGIuwly3i4i1xqD/3UTbw9lhApFXxfcqBXKPQC8RLo/uWvpLHph5uct0dVOiTLUTu9dGSBmCe5/uHGk/08QzxwEBpNImlvpmoxu0qpcnK2HB96Mb8dp8jhg/U5eIiWXepff2tAhZS4xHT2uDDk3ZQxZolGW52Vo5aQ46hIskuxhazof+M7/murrtn0g4Vz/DAJkdvCgmtOt8VWQ1KShqxm3u4vmgCosfuY2P0WfqFUpLaKwla823HreyHmTblI4wz93BVQUpm5NYmb3Go0oyoPB1WxICEj2QhGrjtFMeWIQQvLZmEigLQotyDJ0s3Cx4mTM2i+bZSFo3TTgW8xdFT1UTz0OGpeq80C3Pfkp91S1BXxHUNpbMe43DbIWmFrB762o6H1/bnnVpr/v1hF0/Ne0g/X0RnAJ8YgpjwAZPFXw0QfmGuG9ukUAQByy8SPy1orSCktcroWNzqjgpwWTKNXrYMW8lLE6AyiWz7gHDeRZhn0JKD/yMnHryPFpnwi7QOBc3r2IJmXQhIE2NqsHC20KBko5xoxsTu4qOAWKyLqqxgkL+AIH5VTwAv+S2Wg+O+dYQqm+a8nyBnDqV4L0nytEtKz+s2nX2YbZibAIuIcFzrzU0jthnQvzXdNdDZbgNOiadK5Ek2MRIHDo8Ab0k5gFn8aF4QLMO7Ic6LzRsVhYJTPpggqr5Sx+Zjrx4cVYK4qgYnz8rhMgDul1fPgYwRlT5dATJMEjwI9dp/hnjR+TgHiyfRve3yI/l3U+qcSyaZivz50wBQh1IqDlMEdw24ksZrQteBMogoE3acAA7RsRLRc58hlT4cuSJaJJ4T6toEybu2TtId7uToLp3t+zIaQgqi0+0htXsTjsTOZWv7GpkbhQ6deWAN/L8HnlBrXpRFqg4tjg86Q8kXONBEtrcByG0neslgcHOwYBoIZo8Dg1h2cu6jYiKSackYjm8N9eAKlTDcVhvpGnyXTHNO92CrVrGjQqT+ijYdsJtxVY/b3ngzQIfrVdeojIIRHlYJhia2j1zI9eAQPXHjJ9BB8EmcLoeeNZbsPI4sJHn4ejU89CHDjCNjtkU9sXDgx4Kx4oy7FoDoe4CxcNp60dpqrhStzEV09d2JyBkOdVGdGNvBhjMKuvJfRl4I3dm8kc9pV+enPBTSvA9Fdiu5CZ+On1mywI1C02LO3x/Bcx5azgHUYpww+4WGOJZYmyMxhpi3KT3azcPrap+iwIdH8ovSyDCoIkizCD2+t8mnwUFdFw5ETVDcbA72Nr0M2ECslFNuAI1ZBuWZzFvsOfsnraPJ3mty2JTiV81HP3zoCAGIDpzdG7S+N9R+sg1EYYz/XWMsGBu0x/NhBfO2yuBqjxhQFj1w9I6wUHQ/EQFU9QtBjOf4PXixCM3a7dhrioeOrHS/tjh5OHmmgysjHc6KCabfxTWlBll8Uu+10ylNuR+/MV51dFg4eH2+Ma7bTrF7Fabx56zg2xgjqfQDoAv21HScGgEhzSgFm5Tcg0B2B4ZuvuCguBP78mXPw9xwd2oBrhw35W+3etbDJKIx3EAKgfpvmfnO3cawUMHKwhxXibqJ+7VEUN6w4zWwLp4rPE2TJUbiR8ZZx8+CO/XJnRrcgKZxaQF3UnVVvpCDLA3J3/sROtkYOloL8B/Vtt0aVm5HYM4gkY95jzV++7Uls9I5F2vU+KlPsYndmkfpOgCCIyfzW8yk9/UHyVKHe/KXr/GhPwOiP1+ubUp6B9N4/hRSHGvXFWmbMzej/FNZOFbibv3QOUl1mrsg3IyPVN+k7VH8IU6LBj+9LR+h7M6g+u/1/66RDFBQ43i9T5uaVlFekSkP6nEs8+I/vS/sQwQ5GIKiUmm8qnbi+sPzvvd6rfoA9umqbp4M74yq0XzS03s57LBkLqzd8/KueZ0k5IOvRs5VhgX09c7Pp5+gIdTg7dGYAf+78YMi9RFMJ4Tol1eg1bVjUJWyq67SB+q6tGc+zwCyyXvxPcVUeLuyYlhA/3mjj22kR3qdYqv3gmzmsME8g85jAFoGuzsbQX/iZVDiRCaP071MEyy0jDRoTsrTxRPWAn5AXtPMu2OFLPWAU5z5VpHaVtLr1bxgFtOllb+emEioDb2hUK9CNPRMkfcUelHO8uUMsJw/C1t40xYbQi+Ol/zuceHy0y+rESnsSOnc3qTwBQN3PRhIZDPaa809gMkKhd6aflLoiZfXlHngNfI9bTM21C5zmJNodlubM5T+QoS7axvLfp5LP6XNQ5/mu6yrmJyKyiPRm+rSeo6Sqw5Gz5eeGTl+d5GGJX98ZMUrC/VpmPSzCiWraaL28NqIVVE+HolPjQXGexmzRp4pza/Hi/GRRZ8lCUMaAkBTzWccqwOXFUFKaa4nZ6hGmzDhxsqlFzNMSBFVROXP+IbW5z7BdUJJI4mvjvzAWS1WMsJf0+xGrgNR04i1lqk0QvTBLoQedW5OTp/EO+cSen0zT7sHOCDGO9b02V8QXjYox0nUIGLxA0WyptVOfKCBtrQuVamtOGAc7gziLXr7Xw4kNl014MFOOfyfHNbWcfizRJKvWkhGDVZe0/k47rxSn5TDdcAgOrvyKKMijgYdsdVorTXyy57ns9gUsf/+44m37l8F602X/KpwiaG+D62qt0kKCknpbwdapsQU0TqYBnd2oRW2yhlsiM3GGvoEGdPJU/jJ+CEhlupIIDsrp7Vjb8djCQES+OYTalsPjkFYhIZDQjRF9E3vXYhZY3iRtrPGs+auMqLfsMcm/+X02JPeCHGvxtU51tK4uiZt1NVWoMRGFYdmUkgFdTLAlR8Ir9DeXsWSCeoVzsFkuclJnWO3sCgrgLXMqcwVD9rwR5VNrpK/6PCBuXR07iANGBJydsEUvDX5xD/aOoM8E8Bhf6eP65lZ/DAlQyNoHBqsCO5K10097tYCafHPMTyr5p57fmRGExOC3iUElmAgkQ11UoM9RcZyOfFAcasYJSxQrbVlhPBRetgE0ZYCVZzyuv37NWOvNAHuMVd0krZuynelbVJUcJqX03YrrkDEwKaFzUbL97UYTANpdEwtN4DBIEzuBK/GQj7i/RfO66sjtSQEQD+WZ57hDfigvJy0Qde3limw44NctJXsfam5Yj9s6P9wsefZqUZzXxwsDMPulOlB9BVAO6PLmwiydnlEn9LuTN+l1wQNUYnGzgqxvdQttCfALfcNC1hnCGSGMPoahcqr0LJViwaC4uqiKxpWN2ppIIEafUM1JXGr14n/5NGHtXnSECFprVvEaweqdSWeyL0DOtkOLQ9Vf8WWjh7jmNKoiF4cGeA/zqCq3dsgyRmynU4YVPz/d1Sde3nZqdxjLHPomAbEUl5SSo6sH11670UZj2P8KZeBNkXJrg1LeW7GI0IyR68qRjeLEtY2jC+cY0cR1FWr1cGI3HtL2gcl353N9k6sX+P7/Nce0psOnTsvrdXutpyq7obPrV5YHZt9SzS7sQs5TuxiIIThP7HRwTnxaiOhB9sApdUdVOI+6jwQAhJjv2yBOgt5hgPxmR0QeXgfQ15DqU0A4Lt+OLXlW5jWZ969wYt+3B8UI85lJB6sJ1mJuTVY8/wNt3zA/+UMGCpqbz6/UigJbk5PhxkCOc5Yksn3r8f1R7HvLBl5cpeYgnM4hZKviP+PVL87dlseAU02iKO7UWYCV9m+Bxu1zdJ1oyCgLHd5x47Y2+ALn01A2r6hGrZPfeMcRzqGkcM7k/SlCdJkjWMTbTfU6LlQcpJk4h6dTS1NnEmjsFuy7pjelXkkGTro8BEDIg6LYSMPAC+BAYQYVBgGXRP1y9qRmkYWOePoSFEnCIleomaJPJfO10szb/dclPPXnZoUMaNEPoTIJAEtVw7kMZJoGYDVcq9VOPGwLAOA6BAKBSOP+S7oAAA==' },
  { c: 'winter', n: 'Ельник', k: 'v', id: 9933, a: '#9fb8c4', t: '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' },
  { c: 'winter', n: 'Камин', k: 'v', id: 2707, a: '#e8864c', t: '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' },
  { c: 'winter', n: 'Огоньки', k: 'v', id: 12547, a: '#7f9fe0', t: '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' },
  { c: 'winter', n: 'Проспект в снегу', k: 'p', id: 21674832, a: '#d8b484', t: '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' },
  { c: 'winter', n: 'Тихая улица', k: 'p', id: 21838613, a: '#e8a45c', t: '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' },
  { c: 'winter', n: 'Звёздная ночь', k: 'p', id: 18823659, a: '#a08ad6', t: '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' },
  { c: 'winter', n: 'Метель', k: 'p', id: 754147, a: '#a9c0d0', t: 'UklGRoYHAABXRUJQVlA4IHoHAACQMQCdASoAAZAAPrFQoUwnJKMiqFZ6+OAWCWcA0axVdhrcKf8C+NvJmaUpAFEiVB4x6dfDcaskB7U/TKnuSeaP5LydsDx04pp31Kkcjd+YcRTTmQkWoGM7vfuoONGO48iUaNyh60QfAda+PgxHLgOhpW4JM9JxS343QvqYfIkdPqMWYPFQ7fUMl+2wHdadGTkBTDhnv3v4ZGA0pyKz13Pq9Iv/ZsdLCrHRC9Ex0Le9bk+nkEgN06j1U3U7gffRBCEb8U0pS0po7xmqCsAfwbHM8HiaPbrMjTv/z8zrQrlWxRN4KfXI7DXnGKi6CrmSafzgx3oghpRe7etKMfv+v5ntUYyZpSfD07wGtnPSqTdi0G4ymWrb2m/6yxhbjQ41+pmk7ZffFpzxOBIHCVW74ILPtaqY0b/W8kS9GEA8NyUSqvtjiDq5OG+AQ4I2lasSOOXEJKynRvdMPkZl1oAfnk0jFw63Zy14v1kLhB8hHyU5jVAKbanw8su7VEIKdJmkaq1ZGhqsxcn9XN9TUYQEoRsEfj7ZiKAA/vm7m3+FWi2ElVz8JizW6Kd/P/O6GYzYKS03PMa/IiIAH93kA7BEisYeVFMvwKUCOGZuRCkaEnR8iXbNYRXmNXJZii7eps9l8YVIvsgG1xH6fuaCIdPL84NSk09uMKhlG1GswD4FrXlWtNWtKgia/5k0gjWY8HCdrTB9gF1ocWmypPKlCpw0gkfmRcsEsR3rrxSW3UoRUzIRtNOdXug3x3thn1NtchYoJogfGXrN1EZqPLTxYh0tfNw+TC1HzGvsTzq93hAH2JhFrzdmPhKoI79aTL92NYC+Ox2Rr8VNOdLzRdEbYU7LVXNoMOr42ugu+zqA60IdKXYcSjXvsswoXYj28l+llzQR/JUBSGXr8eQCvgUtYIwts4fBZdHh0ayA+xdGcuZzfzS7VD09EneWdQ8YS2bVLrJ2v5zWgrsRe+SaFGsZWMPESPdvMXzoblBMEDoHGucZJjvhNRubgGUm3Cv9YhsRafzNDM0UyTWfcSPkpi7aHvAIneOt2gn0kp0464Mcm/AsygDN3SlXcvBREohvHeK1K0uaKjogNnTkJ8tXSLDnIiQeF7TjtY+D649sstkun124z8TvZQ6L6uBoGvYpeixfdpX9uwX2N66HihUXG14OTfztsGi5mE/3aIYNpnW3CjQ0IN6l6twH2pWmu38q1GMOi+dNG89NUT/ggQvfi5daB73t1JDor2v7LIV1Sos6XHSgUr3+pUhGMZiwbL/ZxFs2SDRbA0GAXjHzr1vbAeVxG7MuCU9KtHpOvjDpIs5HbYi0S4W3ufHyYv2A/zb6G7UX/uKx79y8W6BgSHCbj99bz+lo5kbIMWq6deJXxhuD+WD39SUmmsf190zZ5F1v8Z0tD448kilXzmutNnEE6k7QwxgkTsDGP7si2qxkJkxf7E7t492Ma/PnFSDKT0SH3cq1z1Cc08c+i7uE9zcXXh/W+5IUmAwEjamcuM95g0Cc8h+AOg4zOFJRANqSg9Fsx0bpdOiKtvYQQykYOIEZU0UhFCXooydyeMRkfSM9tJInzidTX2QRrqoLlOu4u5CyIctqgAQPE77ya8tFZng6l0D5z6DOpdAGIQHrcZllfAC2OMkQ6Xl1ISMWhXUWFvUG9vGetP/hlTlz1ZofXFiNty4Dfs9+yQhl7EQii6KKhqhbTqthTPqRl6+i8q9JTQc8pwJ6P+3/tbwl1z1DvnTYzAXCkA0sjscMXmcn84IUgxBOmXcqWbJfGFd0nsavYA7HuFBWIl1FIn9AO6FCMWTDAScitOSbXxj6sUEDy9fsJD92b5XfldvGycSNps/0aBE+jJbOBltPhDiB6aphkSiwjXI9mj1UDIgN6bQmIl9vMLNMAqY80esGZ+gOdaCzhvWYTelZF358zebYbUCCwU5n88/EOi+P2P+15shVfDeGx3qlfPp7csGrVkt1IF1xcEwvVOlW173+j0q4VyMp4f9ZkO1HwggnUadFkNkD4UzHX1/2/i5vBImHOnbCO/WJmt1vQqd3tc6DDHkKJJ/yi747vb2uvoX01anEhyZYq+ZzTtpZInSRuQB+mzxGGTWTovpKQ4/NXCE9edtgYV29pq0wvKJv8yhdPkTb+iYvaz93mROedJpVwuQ1OF3GXA+x4yYBW7urgbMLegyOz12i2tE7Xa1MHZ4gd2xgwHggb/Rxrt3cBqDTDYMjv3m1aQytkwpbtQLd383MC4hDNGGVhD9rfHMYQsLEQ9trwQl77PmDgBTK2N9xPNxMCc0m1i69el+Sl+zVPxr5GFYOWbSgmkfupgQXc03urAjOrvF2Q6Fw++VsW0GEVpPVOnSnH94zQXdoviOMEMi+ataLzVHixtixV9Yo55xrR8THFzHr3svSblYbUNRxxz8aQ2zDnbS0uGdWvhOZ+KcM9KiXT9iiTYIriZjWE+L5zr1n7ch04LwbjE51gzCe5OaqDFgvwpV1UKOG0X58W6mP08F0RMB/432xlEDab+3hWObDuoZgWNxnYF22SpgHZqp8pmqwh2kdAAAAAAA=' },
  { c: 'city', n: 'Ночной Токио', k: 'v', id: 28687, a: '#f0705c', t: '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' },
  { c: 'city', n: 'Токийская башня', k: 'v', id: 20061, a: '#ff8a4c', t: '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' },
  { c: 'city', n: 'Улица', k: 'v', id: 20077, a: '#e8b56a', t: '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' },
  { c: 'city', n: 'Проспект', k: 'v', id: 49846, a: '#e88a4c', t: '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' },
  { c: 'city', n: 'Мост', k: 'v', id: 27724, a: '#9fb4c4', t: 'UklGRkQJAABXRUJQVlA4IDgJAADQMACdASoAAZAAPrFOok0nJCMlpZmaiOAWCWcA0jyoH677YY7ji8F/kZTCV+OEDCY5yHok3L6Qn6zgFwgH23S93hnVqzCDPRfDsKJC2X2TXiO33HCod2tCkwCD6084OcuS2G0qdkCSK1IzrpiW6gkSgLsuhzBDneT+afeD9nb84LwzxjOrN2DLMialu3CgsJajZ1E0PNkWTZjZyiXh+tMG6yA9IhghZexT6WsKoxCnXok/5y8mpWlEdvn0UvL257QM3tmtwgyK89aUQVM5VYckP4yfxO2l8IJwdIz+Fas9jpVwSjnqYJPi5rfSVavMNFM9f5Jh06f1Zz/Yb+mwfH7QSANj4i32cEDZHUJMgTm+rUh6eybPbJxlrWaMUGu7F6f+GsZVtw1al2m0I/2X6jSXXLW6ZqkD4rG0eb4bihAvurWv3IGAqZcsHBHJREr9hFUO1PDgxjRTfjDS6T58mBeClRWVvKDpKurEnNqPLw8fgSVdEi5zvm8LKssMXBe76ZTPoQGCyjJ4WHQ0UfFCBAAA/vdY2yWEDNHqvLQDfZQD/GVwPbFnG0b7o35AAAAFZJieBUEfG5vDwkACe53E3RX26IqaUXp/f3KVmEAcJZecdJDzIRyzcoidh5ZNlH5QVFWw/JefGx9/daWHacBfENvd34unsWgn9QdHAU7voH4k9CvBkgPLIJ1g8JmMSj+9FfrQf9IHXtC2yqD+lftWoUOY+Q1Q5ACuFy3doVYLKjOi8Nytlg/Po940MaF+68Lat4JyyxaphztdAmFV3eIja3Wje3wDkI7RE8o1XqomhBFt1StQTGkUnyi7r3g34SV7sXQ5vrnnbEZqDpXRUBwgLuqPefuVtss1wjiZzSlMaFsIS5ict/PMOJJ5y9tbQcTiu4yENWMqNwGOZcTs3B7EAzMZ525G5sG2ZIdM6q3f6PGCHp8ukmDmPbJ/6U9PyDjjvTEJDyZvGjpReEPnmbv+N4SxP4PlRqWHwMhDyGsbiKF+V2SHR9KmxPRiyFjDf1ZG2oKR8xAamL+E1PYTFBoKfp2F3YhbzumbwL2qvwiNIIyOytTr5c/GCvvFXVYI/BrGO9MYAJrFJ98lshBOH8UU/UTyYqHyJM/XxDyUm3Hxor7mpWguVzwRa1nVGfSUSTqAw+xzYGGrxZNNKo32+8uIoc2tLAjGvXw7I3yGgbjevEwG78cyBZ59zG3Bs6XdY1zKSBW7XdPHIAyObAFJTlEUutPCNgt+L7+ZhOyo04MqXQrNz/6uvamsSP0f3yp8EHUDDifdPe+K2nvKdMYlsPpR8qHg65tbaewLAJg/W0fV4xUlPAoUZBrYBwlr4miXOHsBl7yxX7uKwSLILYcqhdjKcWAP9UBZEx/83AVujluLZaVaxMcmebb723IJhHS77x7MLljfkJpk1HxQ2kOqwsHJpHOVXg3raRx1BEFciAeGmSr8Lb0H9mfrWPyCYGv5CNzRplg2UP2SDkTeUCaCaJPSi4AZ0zjz3AtTxPC+gltCTiZD8dVmqepcENlZlfjwXJaB3nK7stzhGHicIkAUFOuT93QXSOFAuSAPWdly+inPAOm8y+SXN2dUp1H38R/iXAZIcFkrH51+Wau4zVEoZtbYGA72nZmLh7BdZf4oku9HZt3zXb8rgwXPH6CdkJzUjuixTGl72m3Ycm2gPt55p6VIINaZfyxqpkPVW3McFvmhwz/zdb0Sp0+GU9ypxzRIvtuA7BjJMoCYB5kjoZheK3A6NcrWa2pv5gv9d6avYfNvrm3uJNT5JD0uXHVL41IEo715sVqMN2chAuR11ep7i9qdE2NlABlrkKSXGoMnorv55LLD839W9INsiObLUUTvjEEMnFd6koU+nm+OUzWPwKAs7NilrG+5dZk3fv8JtTpEq+76f+lEnBL4Zo40tBW92I3z00OB+jfZH4BhjqR/6HslBD6xsJh1my7LDcxuEFNujFbf1NaOHeGnS2L+GFuvpYnCjb0Z88kBf7qYGza9tkyC6ya7uLShcuHFFQeBcNVag8IEvpcEBzl43TSLrv9E5Yo33nuWvkkfZT3QR/lDVsCZD9vUjPSxu5zJolrDtW6gzD2saqnA84bnX5+vaBp3h1BHkjwlTHe0pG0JCnUnCHmwj/AunDda4ceIR2fqKuPIJJXGLseMHyBxU5BkS9QjlMzAGNpca8496hmhgYti/jZ7K+wlvib9bGjVkYNZep+iI8p2ZzRLKfaTU+HK9XZKpLaoNq4jDq/RbbsTtQ6a4DGkoMdORVTozGHphTdH/wLCfTneaeFcWHLY06edJxno7daRdbviP02ovP++ud7sip68IzMlnLArtYal5+F3DHEE7kkvKJ0oRGDoqWDMFXYjjGxtlRGtayL5qqdGF0E/7HGLL8G9r7RXCLU3Bi5ibulhGQ3gHn/KV1VlchZUmNZr8KDfrl7aJeWSTi3vD1Ft543R4oleNXLrgCVf6TyGsIBqvKJ4OE3GljbdnjgXAjv8TYUdqZ+E0DBvnnFkEt5MsZY0Oqcbi5QGKAmPs7qkmWecIF1BNZH+2xnlxI1SGEL0CLiPpOTVfZ/gdrwN5kwBcn056788ba54FBKcpaQ0uZahPC90prorrX4AnI50+xh+WAlkQmdgyLjrQ3iuqIRobopyF/zIWDFw4sezWvW43RbT2oduQGg4nb8age5FCs14npf8bVkCrt57ShVuwTsI7q8wDZcL2q9L8NpDfioKncfdi6X0NpyKDVXvpJ95gSDqJGROY9CWPHHiYL65CwAkwJKwPYDkinSBXMiQxFmt59vestrQSMYCarZYWeBIQQu0gUcqet358oOnh+QviQkZvlcotsEasGqnfUhDBcqSZOUbaW/GZbYA7YsLdCyFJuiaZHjN0e7dyiSntJCFc1boaxGLl3NsIwUufK3IjMdgszHvfD+N6ruR4hLTaz43weTkeCc8x6pvm2jlAjbgRC7vCLumNCErW5fM2yWyvUyLxIEohfx0zcu97IbN+x3QsM4EDQJfbfYaKY9t+A8Gt1t7t1+ilXFWSVz6AaR2E/zRlNQorF18CmuOq2p/7c1/3Yjj4wNYj9VIBfxcuPH6RUulXbVmXK5lM11ZBkIJiaW/PP0TrwEkWQDNje3iHelVeB+s7ufhUGewwThWTEAAAA==' },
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
  { c: 'cars', n: 'Mercedes', k: 'p', id: 27517027, a: '#e8944c', t: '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' },
  { c: 'cars', n: 'Nissan 370Z', k: 'p', id: 919073, a: '#e8604c', t: 'UklGRvYEAABXRUJQVlA4IOoEAABwIQCdASoAAZAAPrFUpE6nJCMpo3M52TAWCWlu3V/RYBhcHRgZKL/qskywDrbIExNdbChHPrzjaNJJ0UWcc/uuaIWHOJINO3nG0aPO0UPvQYeFRmNJNp8/GkZ86QjnLWoiSRMk+LyqY6jDYyJ+fWsdtCerePpkLbiwnwQWzck8c8J3VK7099urbqPDqbc/Kqs8sb5cqd0e4hIHPReUq1L7Q0O8Am0cOki6zeBuV34LP1Vid2MPL21Z2uIiglbpsG1W9HGDnm/090G3pW1ntlrHVA53RVAU5GpRzSHZSnFoigXA3zr9jaiv+zNfT4ICsXnGw3LCsMUtl0pRujWeT6qYqxCOjEBqSTopEKU4s/KREoTmFgAA/vjO7AH2X2Adk+hZ/mb0nj83GnEtYwf9rPsq+GxEFv7qj7Q7fUdF4IdWyyZjiT3wji/QYAp/b/KkeqducB8Ry/FZfgAm0TmRN5U2zarcf0fxdcHjjhM/SwWtZjJnOH8Yi0Q2CUUY28cPn28tPLxRPNAGLWf79jGcsqbeVfWJXqURdhfFrzx9V6EYbl0M2ik9SnZQyVf0AXb0deemnfmiYtpzIPM+Vld/55tOhKAH+p+/QapHDD26Tn+pzqMbmn/CIBrMMfeMyWLrQb9ibneWiRWIA3NM8/j6fHDrkHYP/h5McWdmzkt3UNzvHSOecbQ7wgQBsl4caF/HJO0efktIxtds/eVBcALD4/QH80Dg7geVER2lJ9lwCZrsz9OXRZRcSh+6OiMFtm7ku4rT+6W4usqvAust0+roSabrKU/KeHnbUn8LSykhkeWQ9oV5WZVNOs3447+ph2+Ft15pGmJ+N8xqbyAoDSKg57NrRV0dyLMMvHoueyEY44yihiYzfWoEUtqVGjhuMKlt11Ktj+nwSIrQECRO1mgCzOzmqCImU7dcF3Z3pMdh78j4RY3DWGEuXDLhOdMba2r7X1bVExIDf6Zd72IT0VqNEL4F5mCMBbT9TKkVscyo/fuWLChFfYn7tOfI+VdJfxt//CD9RnYnXj1jE/xZUKT2PSTd2lO89HQxQmwWnU3MhLYpb841dZnSxwIv4OdOKTbY5o8eGexHQrevL2dQ9/W2naHgrRfwTnjI9hSDOFNPdrEbmII9aD/nJhfHGWusRnrn8LEgUsw0zpBN+PqzbkEd0sIQT3p2959lvqAOXqeq79z23M5ZJb85nXP1eFEguCcR6K53w5xE+1OspAfuOTzfY/nCseYFs+Rg+/R5PDjQaWEHeAcj3kuAKvgtdfABujF63AjP8gDMv85d6sAZtgNLrOcc63gqHglwR4fx9p+r7F6IgiggSIqgeOmtbKwkaLyQzrrYO7X9qMjr30jI1rTUrQgRh3nwCPVzZVBKaT5ffesM3VXaohbNhm79PIsY/PAlfDVs/7tX9w8pnohd8h7KtTOrnRuCpSvNqOjOLMmDqNV1Q+KTCOCFjORsqJvvC3yhLgyoMAhGd+g61/x6qn34Z0+HI9yun7L36722iE8BCbyZn+NVscA5ywg1vZ2gKlNa2Lre5s8es1Lp0XywFQ0ZFAv6ey7Pd0XQv+hEcJ/2BsRIZCzD1ffJ/cH6upjuWFFjfnJc0gOlsuFPBrmSWwRf1FQXf7mpDsHMexv0rgxASrzeeJMpDUXOQGzobQy0NlOsCkIxdyP3hJoIAAAA' },
  { c: 'cars', n: 'Huracán', k: 'p', id: 27968215, a: '#c0c4cc', t: 'UklGRkAFAABXRUJQVlA4IDQFAADwJQCdASoAAZAAPrFQok6nJCKpozSZ6TAWCWkA2MgRpfL4EsBvrQYCPD/pRCYfBmf5cCkUYHQH5DgcDvsyp3acdhCRl56K8/oIQD1eDv8auflvZPamJyAo/QfyqiOO5DOLnMfEym9kTrhVdATNStyUhUAYKAJTwnQGwIqNSJzgwPXKHArThRyTpx6izGde9aplg7gy2HbYziY1ml7bWVHq7e3iFFnTgwiJCcKcpbYRULa0afQicci6387k1Ml0xqsMMNg2lv+6y3zY7NblysKJCLeOUOBWy9nuYPWuP0Nc4+GZ9KqrcGZh2REzFf3jrs7QwqtQO+MFcCz2I0ywkxBnOW1BHWquFPAae4Wmlir/S3+6W9L/gw2tmyvAhc6pZuhaTY188NpxT2sx/J4sQU9wpUzLB49BkAAA/vlmSufhiYwE/31vsRIdIGquBZJjx4MVox3W8Vw288oLTyeVS97AMlkHwMToiCcb9uH7o6wwd6VmtIyhRVNK6k3i+6+C6WvldHQBGEkEPJvwRn37TPrHRRowL78CLllVCDZs3mPh1UoYUN6wX64X5JnUbNHW9HRCr1efSmAT5mRrTUuHqOu8HUeYH9T+quUlPzZs5yiYKRZcEs4m6xG5HzqxXwOLR7+VHfGJI9oAUXttkZsbvnoG9fSKu+uQw61CIVOWpodlHNQLFC9Qx/usgoCNdLN35jp44eF9cs8zKQBaL9oymQnnmTNxI2Zf1Aqdoc5oTo28xCTOAY5X22tpJ1SE4nvbHLmnUuaEUotXWzXKxG2nWMgpiyNzWri8Dv9VjsCgHodwq2zAFnbano8sBO1SaKlzewC9pMU/EbeXE/Jj54Dv6aG3p1KbtbNAKqv1rJwQsCwKhr/0PwJ0J5UikdXvDK83v6mKLDH5uDkARVGDB5Mj5hsdZY2KWwnofuCIqCUaU3Q+vqZF8Bjn8TECYxi6o0h1aa3yu0VHnzxB6dJb0vrBtcndHkOAyYX0SLamDOcCCdRjDgbDRuXGJYM/NlWlN2m4xh6X2ZjkLGolNQB4137YqGoxydosk8zTk0jsVinmRWZIWGMdlYrtf7egeJOMCwxiICJ5A/EYxwpZFZ+5azUH2b3UwuppzEgH41VIHGJCqzPoOMEkoq7VbzJiAipdI+MZOj7yX4XSLppdEWbXB930p43i33cdfTaH4mMUXPvgdNYiaOCzmnMELVm0lDJTni9VIhEtwB4pea2x61xZWS7UwhHyhTQUzSlyfmrRlxmbAfzs0f5xWs5Lvdy/yxJeMCxbQuUhnevBzWmYLtwscAC0WMPXBQrGPgIFMR+8exuBJNMv/Y66R+7AtlCuLZc9bp31x9gPqwP4hH0Ds9aRC86nfPVEyK15Im1+vaX1bORgu5UD2jci3NvedaIEiDjppZDx5kvhMvjUo/vfzY0Ts3Ck7En+PY4ImF3ifVECvvH4XyIeZkKLijJ0Rnqc+90TgqwmxbMjoWQWhcPFActrFVS6dlqL38G0DejE+6Hq45YQ1vUvlkzQoy3rs+iGMkLVlMYxQC7siVqaGp0i2hLVwFwBVTpe7D2Tu6/jmG5IaOGX4x1V4WKzg+nw6pnHUAbAMO7LVfCe+Z+oFjHrY8/5ecuN/VGAL/hTV4QSY392Ak+IB2A98+iKlUu5Sgu+YP+P+c+imkv8nr4KDkYD5uwk0ur6h2zEAIX3oUtT6opOcsJXWoo2MlAuoNiqha+du5h91xn6yWXC/K26RwDCe3gFwVB8BQDDHkaO0wwRLegIDvQBOJFKq4AAAAA=' },
  { c: 'cars', n: 'Lancer Evolution', k: 'p', id: 12590851, a: '#e85c5c', t: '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' },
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
  cv: null,
  start() { Cfg.subs.push(() => this.sync()); still.addEventListener('change', () => this.sync()); this.sync(); },
  sync() {
    const on = !!Cfg.v.snow && !still.matches;
    if (this.cv) this.cv.classList.toggle('front', Cfg.v.snow === 'front' || !on && this.cv.classList.contains('front'));
    if (on === !!this.cv) return;
    if (!on) { const c = this.cv; this.cv = null; move(c, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => { c.remove(); }); return; }
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.sync(), { once: true }); return; }
    const c = this.cv = h('canvas', { class: 'vks-snow' + (Cfg.v.snow === 'front' ? ' front' : ''), 'aria-hidden': 'true' }), g = c.getContext('2d');
    let w = 0, y = 0, last = 0, wind = 0;
    const size = () => { const k = Math.min(2, W.devicePixelRatio || 1); w = innerWidth; y = innerHeight; c.width = w * k; c.height = y * k; g.scale(k, k); };
    size(); D.body.append(c);
    // дальние снежинки мельче, бледнее и медленнее
    const fl = Array.from({ length: Math.min(110, Math.round(w / 15)) }, () => { const z = Math.random() ** 1.6; return { x: Math.random() * w, y: Math.random() * y, z, r: .8 + z * 2, a: Math.random() * 6.28 }; });
    const step = t => {
      if (!c.isConnected) return;
      requestAnimationFrame(step);
      const d = Math.min(.1, (t - last) / 1000); last = t;
      if (w !== innerWidth || y !== innerHeight) size();
      wind = Math.sin(t / 9000) * 9;
      g.clearRect(0, 0, w, y); g.fillStyle = '#fff';
      for (const f of fl) {
        f.a += d * .7; f.y += d * (14 + f.z * 34); f.x += (Math.sin(f.a) * 9 + wind * (.4 + f.z)) * d;
        if (f.y > y + 4) { f.y = -4; f.x = Math.random() * w; }
        if (f.x < -5) f.x = w + 4; else if (f.x > w + 5) f.x = -4;
        g.globalAlpha = .3 + f.z * .55; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.29); g.fill();
      }
    };
    requestAnimationFrame(step);
    move(c, [{ opacity: 0 }, { opacity: 1 }], 900);
  },
};

// ───── виджеты под меню ─────
// Стоят в левой колонке ВК, в порядке из Cfg.v.wid. Что не влезло по высоте, прячем с конца
const Wid = {
  kinds: [['clock', 'Часы'], ['cal', 'Календарь'], ['ny', 'Отсчёт'], ['wait', 'Ждут ответа'], ['day', 'Журнал за сегодня'], ['note', 'Заметка']],
  box: null, live: new Map(),
  start() {
    Cfg.subs.push(() => this.sync());
    const go = () => { this.sync(); setInterval(() => { if (!D.hidden) this.sync(); }, 1000); };
    D.body && D.readyState !== 'loading' ? go() : D.addEventListener('DOMContentLoaded', go, { once: true });
    W.addEventListener('resize', () => this.fit());
    D.addEventListener('visibilitychange', () => { if (!D.hidden) this.sync(); });
  },
  sync() {
    const on = Cfg.v.wid, home = on.length && D.querySelector('#side_bar, .side_bar');
    if (!home) { if (this.box) { this.box.remove(); this.box = null; this.live.clear(); } return; }
    if (!this.box) this.box = h('div', { class: 'vks-wid' });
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
    const els = [...this.box.children];
    for (const e of els) e.style.display = e._off ? 'none' : '';
    const top = this.box.getBoundingClientRect().top, over = els.filter(e => !e._off && top + e.offsetTop + e.offsetHeight > innerHeight - 48);
    for (const e of over) e.style.display = 'none';
    this.box.style.visibility = els.some(e => e.style.display !== 'none') ? '' : 'hidden';
  },
  put(el, s) { if (el.textContent !== s) el.textContent = s; },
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
    const list = h('div', {}), el = h('div', {}, h('span', { class: 'vks-wh' }, 'Ждут ответа'), list);
    let was = '', at = 0;
    return { el, tick: () => {
      if (Date.now() - at < 2500) return;
      at = Date.now();
      const s = List.state(), r = s && s.convos ? List.rows(s).filter(x => x.wait && x.k === 'user').sort((a, b) => num(b.m.sentAt) - num(a.m.sentAt)).slice(0, 4) : [];
      el._off = !r.length;
      const sig = r.map(x => x.id + x.n + x.m.sentAt).join() + new Date().getDate();
      if (sig === was) return;
      was = sig;
      list.replaceChildren(...r.map(x => h('button', { type: 'button', class: 'vks-wr', onclick: () => List.open(x.id) }, h('span', { class: 'vks-who' }, x.n), h('time', {}, sameDay(x.m.sentAt, Date.now()) ? hm(x.m.sentAt) : dm(x.m.sentAt)))));
    } };
  },
  day() {
    const line = (n, k) => { const v = h('time', {}, '0'); return [v, h('button', { type: 'button', class: 'vks-wr', onclick: () => Panel.show('log', k) }, h('span', {}, n), v)]; };
    const [d, a] = line('Удалили', 'd'), [e, b] = line('Изменили', 'e'), el = h('div', {}, h('span', { class: 'vks-wh' }, 'Сегодня'), a, b);
    let at = 0;
    return { el, tick: async () => {
      if (Date.now() - at < 5000 || !Store.db) return;
      at = Date.now();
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
    // набор в заметке не должен срабатывать горячими клавишами ВК
    for (const e of ['keydown', 'keyup', 'keypress', 'paste']) i.addEventListener(e, x => { if (x.key === 'Escape') i.blur(); x.stopPropagation(); });
    i.value = Cfg.v.wNote;
    return { el: h('div', {}, i), tick: () => { if (D.activeElement !== i && i.value !== Cfg.v.wNote) { i.value = Cfg.v.wNote; } if (!i._ok || i._w !== i.clientWidth) { i._ok = true; i._w = i.clientWidth; grow(); } } };
  },
};
const WID_CSS = `
.vks-wid { visibility: visible; position: relative; box-sizing: border-box; width: 100%; margin-top: 18px; display: flex; flex-direction: column; gap: 16px; font: 13px/18px var(--vkui--font_family_base, sans-serif); color: var(--vkui--color_text_primary, #e1e3e6); }
.vks-wid:empty { display: none; }
.vks-w { min-width: 0; padding: 0 8px; } .vks-w:not(:first-child) { padding-top: 14px; box-shadow: 0 -1px 0 var(--vkui--color_separator_primary, rgba(128,128,128,.25)); }
.vks-w span, .vks-w time, .vks-w i { color: var(--vkui--color_text_secondary, #9a9ca1); font-style: normal; }
.vks-clk { display: flex; flex-direction: column; } .vks-clk b { font-weight: 400; font-size: 30px; line-height: 36px; font-variant-numeric: tabular-nums; } .vks-cnt b { font-size: 20px; line-height: 26px; }
.vks-cal { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; font-size: 11px; line-height: 19px; font-variant-numeric: tabular-nums; padding-left: 2px; padding-right: 2px; }
.vks-cal span { color: inherit; } .vks-cal i, .vks-cal .off { color: var(--vkui--color_text_secondary, #9a9ca1); } .vks-cal .now { color: inherit; border-radius: 4px; box-shadow: inset 0 0 0 1px currentColor; font-weight: 600; }
.vks-wh { display: block; margin-bottom: 3px; }
.vks-wr { display: flex; justify-content: space-between; gap: 8px; box-sizing: border-box; width: calc(100% + 12px); margin: 0 -6px; padding: 3px 6px; border: 0; border-radius: 4px; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; transition: background .15s; }
.vks-wr:hover { background: var(--vkui--color_transparent--hover, rgba(128,128,128,.12)); } .vks-wr span { color: inherit; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .vks-wr time { flex: none; font-variant-numeric: tabular-nums; }
.vks-w textarea { display: block; box-sizing: border-box; width: 100%; padding: 0; margin: 0; border: 0; outline: 0; resize: none; overflow: hidden; background: transparent !important; font: inherit; color: inherit; }
.vks-w textarea::placeholder { color: var(--vkui--color_text_secondary, #9a9ca1); opacity: 1; }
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
const PHOTOS = 'https://cdn.jsdelivr.net/gh/Jeredpoi/VkScript@56b48e09f93522abc71ae4bcca2b172831f719ac/walls/';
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
    setInterval(() => { if (this.path !== location.href) { this.path = location.href; this.apply(); } else if (this.where() === 'chat') this.fit(); }, 400);
    D.addEventListener('visibilitychange', () => this.fx());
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
      out.push(`body.body_im #page_layout, body.body_im #page_header { width: ${w} !important; max-width: 100% !important; box-sizing: border-box; }
        body.body_im #page_body { width: calc(min(${w}, 100vw) - 30px - 149px - 32px) !important; }`);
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
        #side_bar_inner, .side_bar_inner { background: ${block}; box-shadow: 0 0 0 6px ${block}; border-radius: 6px; margin-top: calc(var(--header-height, 48px) + 21px); padding-top: 2px; }
        body .FCApp, body .FCApp .MEAppConfig, body .FCPanel, body .FCWindow { --vkui--color_background_content: var(--vks-base) !important; }
        .MEApp, .MEApp__aside, .ConvoList, .ConvoList__headerContent, .ConvoList__top, .ConvoList__item, .ConvoList__footer, .ConvoHeader { background-color: transparent !important; }`}
        ${chat ? `.VKCOMMessenger__reforgedRoot, .MEApp { background: transparent !important; } .MEApp__mainPanel { background: var(--vks-base) !important; }
        .ConvoMain { background-color: ${mix('var(--vks-base)', 'transparent', Math.max(0, a - 25))} !important; } .ConvoHeader { background-color: ${block} !important; }` : '.ConvoMain { background-color: transparent !important; }'}
        .MEAppConfig, .MEConfig { --vkui--color_text_tertiary: var(--vkui--color_text_secondary) !important; }
        .MEAppConfig { --convoHistoryBackgroundColor: ${mix('var(--vks-base)', 'transparent', 80)} !important; --composerBackgroundColor: ${mix('var(--vks-base)', 'transparent', Math.max(a, 80))} !important; }`);
    }
    // снег за страницей: без фона её сплошная заливка его бы закрыла
    if (c.snow === 'back' && !(on && !chat)) out.push(`html { background: var(--vkui--color_background_page, #0a0a0a) !important; } body, #page_wrap, #page_layout, #page_body { background: transparent !important; }`);
    if (on && !chat) out.push(`.vks-wid { background: var(--vks-block); box-shadow: 0 0 0 6px var(--vks-block); border-radius: 6px; padding: 4px 0; }`);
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
      const l = this.layer = h('div', { class: 'vks-bg', 'aria-hidden': 'true' }, h('div', { class: 'vks-bgi' }), h('div', { class: 'vks-dim' }));
      const box = l.firstChild;
      const w = wallOf(b);
      if (w) {
        // пока видео грузится, под ним его первый кадр с прошлого раза, а в самый первый раз — размытое превью
        const low = h('img', { class: 'vks-low', src: wallThumb(w), alt: '' });
        box.append(low, this.video(wallSrc(w), w.k === 'p', 'first' + w.id));
        Files.get('first' + w.id).then(f => f && createImageBitmap(f)).then(bm => { if (!bm || !low.isConnected) return; const c = h('canvas', { class: 'vks-low vks-1st', width: bm.width, height: bm.height }); c.getContext('2d').drawImage(bm, 0, 0); low.replaceWith(c); }).catch(() => {});
      } else if (b.k === 'url' && safeUrl(b.u)) {
        box.append(/\.(mp4|webm)(\?|$)/i.test(b.u) ? this.video(b.u) : h('img', { src: b.u, alt: '', referrerpolicy: 'no-referrer', onerror: () => Panel.toast('Картинка по ссылке не открылась — загрузи её файлом') }));
      } else if (b.k === 'file') {
        const f = await Files.get(b.f).catch(() => null);
        if (this.key !== key || this.layer !== l) return;
        if (f && f.type.startsWith('video/')) box.append(this.video(this.url = URL.createObjectURL(f)));
        else if (f) {
          // на холст: так картинку не заденут ограничения страницы на источники
          const bm = await createImageBitmap(f).catch(() => null);
          if (this.key !== key || this.layer !== l) return;
          if (bm) { const cv = h('canvas', { class: 'vks-pict' }); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0); box.append(cv); this.tint = this.avg(bm); Panel.skin(); }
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
    if (F && F.n && F.blur !== Cfg.v.blur) { F.blur = Cfg.v.blur; for (const c of F.cv) this.draw(vd, c); }
    if (!(vd && this.cf() && (vd._cv || F && F.n))) this.layer.style.setProperty('--blur', Cfg.v.blur ? `blur(${Cfg.v.blur}px)` : 'none');
    this.layer.style.setProperty('--out', -Cfg.v.blur * 2 + 'px');
    this.fit(); this.fx(); this.bake();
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
    v._still = still;
    if (still) v.addEventListener('loadeddata', () => this.bake(), { once: true });
    return v;
  },
  avg(bm) { const g = h('canvas', { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); g.drawImage(bm, 0, 0, 1, 1); return '#' + [...g.getImageData(0, 0, 1, 1).data].slice(0, 3).map(x => x.toString(16).padStart(2, '0')).join(''); },
  // Медленное видео — это 6–8 кадров в секунду. Каждый кадр кладём на свой холст, и он плавно проступает поверх прежних.
  // Прозрачность ведёт сам браузер с частотой экрана, поэтому движение не дёргается, даже когда страница занята
  smooth(v) {
    if (v._fade || !v.requestVideoFrameCallback) return;
    const F = v._fade = { n: 0, cv: Array.from({ length: 4 }, () => h('canvas')), tail: h('canvas'), top: null };
    F.box = h('div', { class: 'vks-fr' }, F.cv, F.tail);
    let at = 0, gap = 1000 / 25 / (v.playbackRate || 1), pos = 0;
    const show = (c, from, to, duration) => { if (c._a) c._a.cancel(); c._a = c.animate([{ opacity: from }, { opacity: to }], { duration, easing: 'linear', fill: 'both' }); };
    const frame = (now, meta) => {
      if (!v.isConnected || v._fade !== F) return;
      v.requestVideoFrameCallback(frame);
      const t = meta.mediaTime;
      // видео пошло сначала: последний кадр тает поверх, и стыка не видно
      if (F.top && t < pos - .5) { F.tail.width = F.top.width; F.tail.height = F.top.height; F.tail.getContext('2d').drawImage(F.top, 0, 0); show(F.tail, 1, 0, 1600); }
      pos = t;
      const d = now - at; at = now;
      if (F.n && d < 1500) gap += (d - gap) * .25;
      const c = F.top = F.cv[F.n % 4];
      this.draw(v, c);
      c.style.zIndex = ++F.n;
      if (F.n === 1) { v.after(F.box); this.layer && this.layer.style.setProperty('--blur', this.cf() ? 'none' : `blur(${Cfg.v.blur}px)`); }
      show(c, F.n === 1 ? 1 : 0, 1, F.n === 1 ? 1 : Math.min(1500, gap * 2));
    };
    v.requestVideoFrameCallback(frame);
  },
  plainV(v) { if (!v._fade) return; const b = v._fade.box; v._fade = null; b.remove(); },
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
    if (l) { const v = l.querySelector('video'); if (v) v.pause(); if (soft && !D.hidden) { move(l, [{ opacity: 1 }, { opacity: 0 }], 700).then(() => l.remove()); } else l.remove(); }
    this.layer = null;
    if (url) setTimeout(() => URL.revokeObjectURL(url), 1500);
    this.url = '';
  },
  fit() {
    const l = this.layer;
    if (!l) return;
    if (this.where() !== 'chat') { Object.assign(l.style, { display: '', left: '', top: '', width: '', height: '' }); return; }
    const m = D.querySelector('.VKCOMMessenger__reforgedRoot .ConvoMain, .MEApp .ConvoMain'), r = m && m.getBoundingClientRect();
    if (!r || !r.width) { l.style.display = 'none'; return; }
    Object.assign(l.style, { display: '', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  },
  fx() {
    const v = this.layer && this.layer.querySelector('video');
    if (!v || v._still) return;
    const s = Cfg.v.speed / 100;
    // скорость меняем, только когда она другая: лишняя запись сбивает воспроизведение
    const r = Math.max(.0625, s);
    if (s && v.playbackRate !== r) { clearTimeout(this.rt); const set = () => { v.playbackRate = v.defaultPlaybackRate = r; }; v.paused ? set() : (this.rt = setTimeout(set, 120)); }
    if (s && (s < 1 || Cfg.v.blur)) this.smooth(v); else if (s) this.plainV(v);
    s && !still.matches && !D.hidden ? v.play().catch(() => {}) : v.pause();
  },
};
const BG_CSS = `
.vks-bg { position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: -1; overflow: hidden; pointer-events: none; }
.vks-bgi { position: absolute; inset: var(--out, 0px); filter: var(--blur, none); }
.vks-snow { position: fixed; inset: 0; width: 100%; height: 100%; z-index: -1; pointer-events: none; } .vks-snow.front { z-index: 2147482000; }
.vks-dim { position: absolute; inset: 0; background: rgba(0,0,0,var(--dim, 0)); }
.vks-bgi > img, .vks-bgi > video, .vks-bgi > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.vks-bgi > .vks-low { inset: -40px; width: calc(100% + 80px); height: calc(100% + 80px); filter: blur(24px); }
.vks-bgi > .vks-1st { inset: 0; width: 100%; height: 100%; filter: none; }
.vks-fr { position: absolute; inset: 0; isolation: isolate; } .vks-fr canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; } .vks-fr canvas:last-child { z-index: 2147483647; }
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
    const T = [['log', 'Журнал'], ['wall', 'Фон'], ['look', 'Вид'], ['set', 'Настройки']];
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
        this.range('Затемнение', 'dim', 0, 90, '%'), this.range('Размытие', 'blur', 0, 40, ' px'), this.range('Плотность', 'solid', 0, 100, '%'), still.matches ? null : this.range('Скорость', 'speed', 0, 100, '%')] : [])].filter(Boolean));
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
      this.pick('Ширина', 'width', [[0, 'Как в ВК'], [85, '85%'], [100, 'Вся']]),
      D.querySelector('.ny-garland, #ny-garland, #ny_garland, [class*="GarlandParts__"]') || !c.garland ? this.flag('Гирлянда', 'garland') : null,
      still.matches ? null : this.snow(),
      ...this.wids(),
      this.range('Стикеры', 'stk', 30, 100, '%'),
      this.flag('Быстрые чаты в углу', 'fc'), this.flag('Звезда у админов бесед', 'adm'),
      this.fold('Свой CSS', 'css', () => h('textarea', { class: 'inp code', rows: 4, spellcheck: false, 'aria-label': 'Свой CSS', onchange: e => Cfg.set({ css: e.target.value }) }, c.css)),
      this.sure('Сбросить фон и вид', () => {
        const d = structuredClone(Cfg.def);
        for (const k of ['del', 'mine', 'edits', 'keep', 'noRead', 'noType', 'readOf', 'typeOf', 'fast', 'tpl', 'tplOn', 'askCall', 'noPlayed', 'noStat', 'tags', 'tagOf', 'sort', 'veil', 'vName', 'vAva', 'vText', 'vList', 'vAtt', 'vPow', 'vHover', 'vKey', 'wid', 'wNote', 'wName', 'wDate']) d[k] = c[k];
        for (const b of [c.bg, ...Object.values(c.chatBg)]) if (b.f) Files.del(b.f).catch(() => {});
        this.save(d);
      })].filter(Boolean));
  },
  snow() { return this.pick('Снег', 'snow', [['', 'Нет'], ['back', 'За страницей'], ['front', 'Поверх']]); },
  wids() {
    const c = Cfg.v, all = [...c.wid, ...Wid.kinds.map(x => x[0]).filter(k => !c.wid.includes(k))], name = Object.fromEntries(Wid.kinds);
    const row = h('div', { class: 'opt' }, h('span', {}, 'Виджеты под меню'), h('button', { type: 'button', class: 'lnk', 'aria-expanded': String(!!this.f_wid), onclick: () => { this.f_wid = !this.f_wid; this.redo(); } }, this.f_wid ? 'Свернуть' : 'Настроить'));
    if (!this.f_wid) return [row];
    const set = w => { Cfg.set({ wid: w }); this.redo(); };
    return [row, h('div', { class: 'sub' }, all.flatMap(k => {
      const i = c.wid.indexOf(k), id = 'w-' + k;
      return [h('div', { class: 'opt' }, h('label', { for: id, class: 'grow' }, name[k]),
        i > 0 ? h('button', { type: 'button', class: 'ic sm', title: 'Выше', 'aria-label': name[k] + ': выше', onclick: () => { const w = [...c.wid]; w.splice(i, 1); w.splice(i - 1, 0, k); set(w); } }, icon('lift', 14)) : null,
        h('input', { type: 'checkbox', role: 'switch', class: 'sws', id, checked: i >= 0, onchange: e => set(e.target.checked ? [...c.wid, k] : c.wid.filter(x => x !== k)) })),
      k === 'ny' && i >= 0 ? h('div', { class: 'line' }, h('input', { type: 'text', class: 'inp', maxlength: 40, placeholder: 'До Нового года', 'aria-label': 'Название отсчёта', value: c.wName, onchange: e => Cfg.set({ wName: e.target.value.trim() }) }),
        h('input', { type: 'date', class: 'inp', 'aria-label': 'Дата отсчёта', value: c.wDate, onchange: e => Cfg.set({ wDate: e.target.value }) })) : null];
    }))];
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
      this.flag('Быстрое открытие чатов', 'fast'), this.flag('Без аналитики ВК', 'noStat'), this.flag('Шаблоны у поля ввода', 'tplOn'), this.flag('Спрашивать перед звонком', 'askCall'),
      this.pick('Хранить, дней', 'keep', [[7, '7'], [30, '30'], [90, '90'], [0, 'Всегда']]),
      h('div', { class: 'opt' }, this.sure('Очистить историю', async () => { await Store.wipe(); this.toast('История очищена'); }), h('span', { class: 'ver' }, 'Версия 0.9.5')));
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
.sub { margin: 0 0 4px 1px; padding-left: 12px; box-shadow: inset 1px 0 0 var(--ln); } .set { margin-left: auto; } .grow { flex: 1; cursor: pointer; } .sub input[type="date"] { flex: 0 0 138px; min-width: 0; padding-right: 4px; }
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
Net.hook();
sheet(D, CHAT_CSS + BG_CSS + LIST_CSS + WID_CSS + TOGGLE_CSS);
Look.start();
Chat.start();
Tags.start();
Call.start();
Veil.start();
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
