// ==UserScript==
// @name         VERDICT ВК
// @namespace    verdict.vk
// @version      0.1
// @description  Удалённые и изменённые сообщения, фоны и оформление мессенджера ВКонтакте
// @match        https://vk.com/*
// @match        https://vk.ru/*
// @match        https://web.vk.me/*
// @updateURL    https://raw.githubusercontent.com/Jeredpoi/VkScript/HEAD/dist/verdict-vk.meta.js
// @downloadURL  https://raw.githubusercontent.com/Jeredpoi/VkScript/HEAD/dist/verdict-vk.user.js
// @grant        none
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
  brush: 'M14 4l6 6-8 7-5-5 7-8zM7 12c-3 1-3 4-4 8 4-1 7-1 9-3',
  gear: 'M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8',
  x: 'M6 6l12 12M18 6L6 18',
  go: 'M9 6l6 6-6 6',
  up: 'M12 16V5M7.5 9L12 4.5 16.5 9M5 19.5h14',
  no: 'M12 21a9 9 0 100-18 9 9 0 000 18zM5.7 5.7l12.6 12.6',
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
    theme: '', accent: '', bg: { k: '' }, chatBg: {}, bgWhere: 'page', dim: 35, blur: 0, solid: 72, motion: true,
    font: '', size: 0, radius: -1, bubIn: '', bubOut: '', ava: '', width: 0, garland: true, css: '',
    del: true, mine: false, edits: 'chip', keep: 30,
  },
  v: null, subs: [],
  load() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem('vks.cfg') || '{}') || {}; } catch {}
    this.v = { ...structuredClone(this.def), ...s };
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
    this.queue(async () => {
      const tx = this.db.transaction('msgs', 'readwrite'), st = tx.objectStore('msgs'), fin = done(tx);
      const got = new Map(), touched = new Map();
      let del = 0;
      for (const o of ops) {
        const p = o.m ? o.m.p : o.p, c = o.m ? o.m.c : o.c, key = p + '_' + c;
        const old = got.has(key) ? got.get(key) : await rq(st.get([p, c]));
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
      this.bc && this.bc.postMessage({ p: list, del });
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
      pc.sorted = { live: a.filter(m => !m.d).map(m => m.c), dead: a.filter(m => Store.shown(m)) };
    }
    return pc.sorted;
  },
  shown: m => !!m.d && m.dw !== 'self' && (Cfg.v.mine || !m.o),

  // Журнал: idx 'd' — удалённые, 'e' — изменённые; новые сверху
  async list(idx, { peer, q, before, limit = 60 }) {
    if (!this.db) return [];
    const out = [], need = norm(q).toLowerCase();
    const fit = m => (idx === 'e' ? true : this.shown(m)) && (!peer || m.p === peer) && (!need ||
      [m.x, ...(m.v || []).map(v => v.x), this.name(m.a), this.name(m.p)].some(s => plain(s).toLowerCase().includes(need)));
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
  // Обычные сообщения чистим по сроку; удалённые и изменённые остаются
  async prune() {
    if (!Cfg.v.keep) return;
    const tx = this.db.transaction('msgs', 'readwrite'), fin = done(tx);
    const r = tx.objectStore('msgs').index('t').openCursor(IDBKeyRange.upperBound(Date.now() - Cfg.v.keep * 864e5));
    r.onsuccess = () => { const c = r.result; if (!c) return; if (!c.value.d && !c.value.e) c.delete(); c.continue(); };
    await fin;
  },
  async wipe() {
    await this.queue(async () => {
      const tx = this.db.transaction('msgs', 'readwrite');
      tx.objectStore('msgs').clear();
      await done(tx);
      const ps = [...this.peers.keys()];
      for (const p of ps) await this.read(p);
      this.bc && this.bc.postMessage({ p: ps });
      this.fire(ps, 0);
    });
  },
};

// ───── что приходит от ВК ─────
// Только читаем копии ответов: своих запросов скрипт не шлёт и ответы не меняет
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
    if (u[0] === 10002 && fl & F_DEL && p) ops.push({ k: 'del', p, c, self: !(fl & F_ALL) });
    else if (u[0] === 10003) { if (fl & F_DEL && p) ops.push({ k: 'back', p, c }); }
    else if (u[0] === 10004 || u[0] === 10005 || u[0] === 10018) { const m = fromLp(u); if (m) ops.push({ k: 'put', m }); }
  }
  return ops;
}

const Net = {
  isLp: url => /[?&]mode=\d+/.test(url) && /[?&]version=\d+/.test(url),
  isApi: url => /\/method\/(messages|execute|users|groups|account|channels)\b/.test(url),
  want(url) { return this.isLp(url) || this.isApi(url); },
  onJson(url, j) {
    if (!j || typeof j !== 'object') return;
    if (this.isLp(url)) {
      const id = /im(\d{1,12})(?:\?|$)/.exec(url);
      if (id) Store.start(num(id[1]));
      if (Array.isArray(j.updates)) this.push(() => lpOps(j.updates));
      return;
    }
    const r = j.response;
    if (!r) return;
    this.push(() => {
      const ops = [], names = [];
      this.scan(r, ops, names, 0);
      Store.addNames(names);
      if (/\/method\/messages\.getHistory(\?|$)/.test(url)) this.gaps(r.items, ops);
      return ops;
    });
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
    if (o.id && typeof o.first_name === 'string') names.push({ id: num(o.id), n: `${o.first_name} ${o.last_name || ''}`.trim(), ph: safeUrl(o.photo_50 || o.photo_100) });
    else if (o.id && typeof o.name === 'string' && ('screen_name' in o || 'is_closed' in o)) names.push({ id: -Math.abs(num(o.id)), n: o.name, ph: safeUrl(o.photo_50 || o.photo_100) });
    else if (o.peer && o.peer.id && o.chat_settings && o.chat_settings.title) names.push({ id: num(o.peer.id), n: o.chat_settings.title, ph: safeUrl(o.chat_settings.photo && (o.chat_settings.photo.photo_50 || o.chat_settings.photo.photo_100)) });
    for (const k in o) if (k !== 'attachments' && k !== 'reply_message' && k !== 'fwd_messages') this.scan(o[k], ops, names, lvl + 1);
  },
  // История приходит сплошным куском: сохранённого внутри нет — удалили, пока вкладка была закрыта
  gaps(items, ops) {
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
      const pr = of.apply(this, arguments);
      try {
        const url = String(input && input.url || input);
        if (Net.want(url)) pr.then(r => { if (r.ok) return r.clone().json().then(j => Net.onJson(url, j)); }).catch(() => {});
      } catch {}
      return pr;
    };
    const X = W.XMLHttpRequest.prototype, oo = X.open, os = X.send, urls = new WeakMap();
    X.open = function (m, url) { urls.set(this, String(url)); return oo.apply(this, arguments); };
    X.send = function () {
      const url = urls.get(this);
      if (url && Net.want(url)) this.addEventListener('load', () => {
        try { Net.onJson(url, this.responseType === 'json' ? this.response : JSON.parse(this.responseText)); } catch {}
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
          onerror() { box.classList.add('vks-txt'); this.replaceWith(w); } }), a.k === 'video' ? h('i', { class: 'vks-play' }) : null]);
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
  deleted: m => h('span', { class: 'vks-tag' }, icon('trash', 13), m.dw === 'away' ? 'удалено без вас' : 'удалено ' + when(m.d)),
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
      for (const r of rs) {
        const t = r.target;
        if (t.nodeType === 1 && t.closest('.vks-x')) continue;
        if ([...r.addedNodes, ...r.removedNodes].every(n => n.nodeType === 1 && n.classList.contains('vks-x'))) continue;
        return this.plan();
      }
    }).observe(D, { childList: true, subtree: true });
    Store.subs.push(() => this.plan());
    Cfg.subs.push(() => { for (const pc of Store.peers.values()) pc.sorted = null; this.plan(); });
  },
  plan() { if (!this.timer) this.timer = setTimeout(() => { this.timer = 0; try { this.sync(); } catch (e) { console.warn('[VERDICT ВК]', e); } }, 60); },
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
    for (const c of art.children) if (c.classList.contains(cls)) box = c;
    const key = 'g' + i.p + '_' + i.c + cls, all = this.open.has(key), ek = 'e' + i.p + '_' + i.c;
    const full = ed && (this.open.has(ek) !== (Cfg.v.edits === 'open'));
    const sig = [(gone || []).map(m => [m.c, m.d, m.q, (m.at || []).length, Store.name(m.a)].join(':')).join(), all, ed ? ed.v.length + ':' + ed.e + full : ''].join('|');
    if (!(gone && gone.length) && !ed) { if (box) box.remove(); return; }
    if (box && box._sig === sig) return;
    const flip = k => { this.open.has(k) ? this.open.delete(k) : this.open.add(k); this.plan(); };
    const kids = [];
    if (ed) kids.push(h('div', { class: 'vks-edit' },
      h('button', { type: 'button', class: 'vks-chip', 'aria-expanded': String(!!full), onclick: () => flip(ek) }, icon('pen', 12), `${ed.v.length} ${plural(ed.v.length, 'правка', 'правки', 'правок')}`),
      full ? View.versions(ed) : null));
    if (gone && gone.length) {
      const few = all || gone.length <= 4 ? gone : gone.slice(-3);
      if (few.length < gone.length) kids.push(h('button', { type: 'button', class: 'vks-chip vks-red', onclick: () => flip(key) }, icon('trash', 12), `ещё ${gone.length - few.length} ${plural(gone.length - few.length, 'удалённое', 'удалённых', 'удалённых')}`));
      for (const m of few) kids.push(h('div', { class: 'vks-ghost' + (m.o ? ' vks-mine' : '') }, h('div', { class: 'vks-top' }, h('b', {}, Store.name(m.a)), h('time', {}, hm(m.t)), View.deleted(m)), View.body(m)));
    }
    const out = art.classList.contains('ConvoHistory__messageBlock--out');
    const next = h('div', { class: `vks-x ${cls}${out ? ' vks-out' : ''}${art.classList.contains('ConvoHistory__messageBlock--withoutBubbles') ? ' vks-flat' : ''}` }, kids);
    next._sig = sig;
    // щелчки внутри не должны выделять сообщение ВК
    for (const e of ['click', 'mousedown', 'mouseup', 'contextmenu', 'dblclick']) next.addEventListener(e, x => x.stopPropagation());
    box ? box.replaceWith(next) : art.append(next);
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
.vks-ghost { position: relative; box-sizing: border-box; max-width: min(100%, 560px); padding: 7px 12px 8px 14px; border-radius: 4px 12px 12px 4px; box-shadow: inset 3px 0 0 #e0555d;
  background: color-mix(in srgb, #e0555d 11%, var(--vkui--color_background_content, #19191a)); overflow-wrap: anywhere; }
.vks-top { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; }
.vks-top b { color: var(--vkui--color_text_link, #71aaeb); }
.vks-top time, .vks-ver time, .vks-sub { font-size: 11px; color: var(--vkui--color_text_secondary, #9a9ca1); }
.vks-tag { display: inline-flex; align-items: center; gap: 4px; font-size: 11px; color: #f0868c; }
[scheme="vkcom_light"] .vks-tag, [scheme="bright_light"] .vks-tag { color: #b32d36; }
.vks-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.vks-text a, .vks-att { color: var(--vkui--color_text_link, #71aaeb); }
.vks-chip { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 9px; border: 0; border-radius: 11px; font-family: inherit; font-size: 11px; font-weight: 500; line-height: 1; cursor: pointer;
  color: var(--vkui--color_text_secondary, #9a9ca1); background: var(--vkui--color_background_secondary_alpha, rgba(128,128,128,.16)); }
.vks-chip:hover, .vks-chip[aria-expanded="true"] { color: var(--vkui--color_text_primary, #e1e3e6); }
.vks-chip:focus-visible { outline: 2px solid var(--vkui--color_stroke_accent, #529ef4); outline-offset: 1px; }
.vks-red { color: #f0868c; }
.vks-edit { max-width: 100%; }
.vks-vers { margin-top: 6px; padding-left: 12px; box-shadow: inset 2px 0 0 color-mix(in srgb, var(--vkui--color_icon_accent, #529ef4) 60%, transparent); display: flex; flex-direction: column; gap: 6px; max-width: 560px; }
.vks-ver del { color: #f0868c; background: rgba(224,85,93,.16); border-radius: 3px; }
.vks-ver ins { color: #6fcf8a; background: rgba(75,179,75,.16); border-radius: 3px; text-decoration: none; }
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
.vks-quote { display: flex; flex-direction: column; margin: 4px 0; padding-left: 9px; box-shadow: inset 2px 0 0 var(--vkui--color_icon_accent, #529ef4); }
.vks-quote span { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-wrap; color: var(--vkui--color_text_secondary, #9a9ca1); }
`;

// ───── оформление ─────
// Тема: фон страницы, блоки, поля, текст, второй текст, акцент
const THEMES = [
  { id: '', n: 'Как в ВК' },
  { id: 'coal', n: 'Уголь', c: ['#0b0c0e', '#131518', '#1f2227', '#e8eaed', '#949aa3', '#c9ced6'] },
  { id: 'night', n: 'Полночь', c: ['#0a0f1c', '#111a2e', '#1c2944', '#e6ecfa', '#8b9abb', '#6ea0ff'] },
  { id: 'ember', n: 'Жар', c: ['#130b09', '#1e1210', '#301d18', '#f6e9e4', '#b39a91', '#ff6b3d'] },
  { id: 'pine', n: 'Хвоя', c: ['#08120e', '#0f1d17', '#1b2f26', '#e4f1ea', '#8aa79a', '#4fc48a'] },
  { id: 'plum', n: 'Слива', c: ['#120a17', '#1c1124', '#2d1d39', '#f1e8f6', '#a793b4', '#c77dff'] },
  { id: 'sakura', n: 'Сакура', c: ['#170c11', '#23131b', '#371f2b', '#f9e9ef', '#b8979f', '#ff8fb1'] },
  { id: 'sea', n: 'Глубина', c: ['#06131a', '#0c1e28', '#17323f', '#e0f1f6', '#84a5b1', '#35c2d6'] },
];
// Фон из пятен: основа и цвета пятен
const BGS = [
  { id: 'aurora', n: 'Сияние', b: '#07131a', s: ['#0f7a6c', '#2456a8', '#5b2a86'] },
  { id: 'sunset', n: 'Закат', b: '#1a0f1c', s: ['#b8432f', '#d98b3a', '#5a2a6b'] },
  { id: 'deep', n: 'Океан', b: '#04121f', s: ['#0a5c8a', '#0c8a94', '#123a78'] },
  { id: 'lava', n: 'Лава', b: '#120705', s: ['#a3260f', '#d9591c', '#4a0f1a'] },
  { id: 'forest', n: 'Лес', b: '#07110b', s: ['#1f6b3a', '#5c7a26', '#0e4a45'] },
  { id: 'berry', n: 'Ягоды', b: '#140817', s: ['#8a1f5c', '#4b2a9a', '#b23a6a'] },
  { id: 'fog', n: 'Туман', b: '#14171b', s: ['#3c4652', '#2a323c', '#556070'] },
  { id: 'gold', n: 'Янтарь', b: '#15100a', s: ['#8a5a14', '#6b3a12', '#b8862b'] },
  { id: 'snow', n: 'Снег', b: '#0b1420', s: ['#1d3a5c', '#27496b', '#16283f'], fx: 'snow' },
  { id: 'stars', n: 'Звёзды', b: '#05060d', s: ['#1a1a4a', '#0d2340', '#2a1440'], fx: 'stars' },
];
const FONTS = ['', 'Segoe UI', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia', 'Consolas', 'Comic Sans MS'];
const calm = W.matchMedia('(prefers-reduced-motion: reduce)');
const isHex = c => /^#[0-9a-f]{6}$/i.test(c || '');
function ink(hex) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4));
  return .2126 * v[0] + .7152 * v[1] + .0722 * v[2] > .22 ? '#0d0e10' : '#ffffff';
}
const mix = (a, b, p) => `color-mix(in srgb, ${a} ${p}%, ${b})`;
const imp = o => Object.entries(o).map(([k, v]) => `${k}:${v} !important`).join(';');
function peerNow() {
  const m = /\/convo\/(-?\d+)/.exec(location.pathname) || /[?&]sel=(-?\d+)/.exec(location.search);
  return m ? num(m[1]) : 0;
}

const Look = {
  sh: null, layer: null, key: '', url: '', raf: 0, ro: null, path: '',
  start() {
    this.sh = sheet(D, '');
    this.apply();
    Cfg.subs.push(() => this.apply());
    // ВК меняет адрес без перезагрузки, а блок переписки появляется позже
    setInterval(() => { if (this.path !== location.href) { this.path = location.href; this.apply(); } else if (this.where() === 'chat') this.fit(); }, 400);
    D.addEventListener('visibilitychange', () => this.fx());
    W.addEventListener('resize', () => { this.draw(); this.fit(); });
    calm.addEventListener('change', () => { this.key = ''; this.apply(); });
  },
  bg() { const c = Cfg.v, own = c.chatBg[peerNow()]; return own && own.k ? own : c.bg; },
  // фон отдельной беседы — только в самой переписке
  where() { const own = Cfg.v.chatBg[peerNow()]; return own && own.k ? 'chat' : Cfg.v.bgWhere; },
  apply() {
    this.sh.replaceSync(this.css());
    this.paint();
    Panel.host && Panel.skin();
  },
  css() {
    const c = Cfg.v, t = THEMES.find(x => x.id === c.theme && x.c), out = [];
    const ROOT = 'html, body, [scheme], [class*="vkui--vk"], .MEConfig, .MEAppConfig, .FCAppConfig';
    const acc = isHex(c.accent) ? c.accent : t ? t.c[5] : '', on = !!this.bg().k, chat = this.where() === 'chat';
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
    const M = {};
    if (c.size) Object.assign(M, { '--messageFontSize': c.size + 'px', '--messageLineHeight': Math.round(c.size * 1.4) + 'px' });
    if (c.radius >= 0) M['--messageBorderRadius'] = c.radius + 'px';
    if (Object.keys(M).length) out.push(`.MEAppConfig, .FCAppConfig { ${imp(M)} }`);
    for (const [col, side] of [[c.bubIn, 'in'], [c.bubOut, 'out']]) if (isHex(col)) {
      const b = `.ConvoMessage--${side}:not(.ConvoMessage--noBackground)`;
      out.push(`${b} .ConvoMessage__background { background: ${col} !important; } ${b} { --vkui--color_text_primary: ${ink(col)}; color: ${ink(col)} !important; }`);
    }
    if (c.ava) out.push(`.MEAvatar__imgWrapper, .MEAvatar__imgWrapper img { border-radius: ${c.ava === 'square' ? '0' : '28%'} !important; }`);
    if (c.width) {
      const w = c.width >= 100 ? '100vw' : `max(960px, ${c.width}vw)`;
      out.push(`body.body_im #page_layout, body.body_im #page_header { width: ${w} !important; max-width: 100% !important; box-sizing: border-box; }
        body.body_im #page_body { width: calc(min(${w}, 100vw) - 30px - 149px - 32px) !important; }`);
    }
    if (!c.garland) out.push('.ny-garland, #ny-garland, #ny_garland, [class*="GarlandParts__"] { display: none !important; }');
    if (on) {
      const a = c.solid, block = `var(--vks-block)`;
      out.push(`:root { --vks-base: ${t ? t.c[1] : '#19191a'}; } :root:has(body[scheme="vkcom_light"]), :root:has(body[scheme="bright_light"]) { --vks-base: ${t ? t.c[1] : '#ffffff'}; }
        :root { --vks-block: ${mix('var(--vks-base)', 'transparent', a)}; }
        #page_wrap, #page_layout, #page_body { background: transparent !important; }
        ${chat ? '' : `html { background: ${this.floor()} !important; } body { background: transparent !important; }
        #page_header_cont, #page_header { background-color: transparent !important; } #page_header_cont { background-color: var(--vks-block) !important; }
        body, .MEAppConfig, .VKCOMMessenger__integrationRoot { --vkui--color_background_content: ${block} !important; --vkui--color_background: transparent !important; --vkui--color_background_page: transparent !important; }
        .VKCOMMessenger__reforgedRoot { background: ${block} !important; }
        .MEApp, .MEApp__aside, .ConvoList, .ConvoList__headerContent, .ConvoList__top, .ConvoList__item, .ConvoList__footer, .ConvoHeader { background-color: transparent !important; }`}
        ${chat ? `.VKCOMMessenger__reforgedRoot, .MEApp { background: transparent !important; } .MEApp__mainPanel { background: var(--vks-base) !important; }
        .ConvoMain { background-color: ${mix('var(--vks-base)', 'transparent', Math.max(0, a - 25))} !important; } .ConvoHeader { background-color: ${block} !important; }` : '.ConvoMain { background-color: transparent !important; }'}
        .MEAppConfig { --convoHistoryBackgroundColor: ${mix('var(--vks-base)', 'transparent', 80)} !important; --composerBackgroundColor: ${mix('var(--vks-base)', 'transparent', Math.max(a, 80))} !important; }`);
    }
    if (c.css) out.push(c.css);
    return out.join('\n');
  },
  floor() { const b = this.bg(), p = b.k === 'set' && BGS.find(x => x.id === b.id); return p ? p.b : '#0c0d10'; },
  async paint() {
    const b = this.bg(), key = JSON.stringify([b, Cfg.v.motion]);
    if (!D.body) { D.addEventListener('DOMContentLoaded', () => this.paint(), { once: true }); return; }
    if (!b.k) { this.drop(); this.key = ''; return; }
    if (this.key !== key || !this.layer || !this.layer.isConnected) {
      this.drop();
      this.key = key;
      const l = this.layer = h('div', { class: 'vks-bg', 'aria-hidden': 'true' }, h('div', { class: 'vks-bgi' }), h('div', { class: 'vks-dim' }));
      const box = l.firstChild;
      if (b.k === 'set') {
        const p = BGS.find(x => x.id === b.id) || BGS[0];
        box.style.background = p.b;
        if (Cfg.v.motion) box.classList.add('vks-live');
        p.s.forEach((c, i) => box.append(h('i', { class: 'vks-blob vks-b' + i, css: { background: `radial-gradient(closest-side, ${c}, transparent)` } })));
        if (p.fx) { const cv = h('canvas'); cv._fx = p.fx; box.append(cv); }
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
          if (bm) { const cv = h('canvas', { class: 'vks-pict' }); cv.width = bm.width; cv.height = bm.height; cv.getContext('2d').drawImage(bm, 0, 0); box.append(cv); }
        }
      }
      if (this.layer !== l) return;
      D.body.prepend(l);
    }
    this.layer.style.setProperty('--dim', Cfg.v.dim / 100);
    this.layer.style.setProperty('--blur', Cfg.v.blur + 'px');
    this.layer.style.setProperty('--out', -Cfg.v.blur * 2 + 'px');
    this.fit(); this.draw(); this.fx();
  },
  video(src) {
    const v = h('video', { src, muted: true, loop: true, playsInline: true, autoplay: true, onerror: () => Panel.toast('Видео не открылось') });
    return v;
  },
  drop() {
    if (this.layer) this.layer.remove();
    this.layer = null;
    cancelAnimationFrame(this.raf); this.raf = 0;
    if (this.url) URL.revokeObjectURL(this.url);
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
  // Снег и звёзды
  fx() {
    cancelAnimationFrame(this.raf); this.raf = 0;
    const move = Cfg.v.motion && !calm.matches && !D.hidden;
    const v = this.layer && this.layer.querySelector('video');
    if (v) move ? v.play().catch(() => {}) : v.pause();
    if (!move) return;
    let last = 0;
    const step = t => { this.raf = requestAnimationFrame(step); if (t - last < 33) return; last = t; if (!this.draw(t)) { cancelAnimationFrame(this.raf); this.raf = 0; } };
    if (this.layer && [...this.layer.querySelectorAll('canvas')].some(c => c._fx)) this.raf = requestAnimationFrame(step);
  },
  draw(t = 0) {
    const cv = this.layer && [...this.layer.querySelectorAll('canvas')].find(c => c._fx);
    if (!cv) return false;
    const w = cv.clientWidth, H = cv.clientHeight, g = cv.getContext('2d');
    if (cv.width !== w || cv.height !== H) { cv.width = w; cv.height = H; }
    const n = Math.min(220, Math.round(w * H / 9000));
    if (!cv._p) cv._p = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random(), f: Math.random() * 6.3 }));
    g.clearRect(0, 0, w, H);
    g.fillStyle = '#fff';
    for (const p of cv._p.slice(0, n)) {
      const snow = cv._fx === 'snow';
      const y = snow ? (p.y + t / 1000 * (.012 + p.r * .03)) % 1 : p.y;
      const x = snow ? p.x + Math.sin(t / 2400 + p.f) * .008 : p.x;
      g.globalAlpha = snow ? .25 + p.r * .5 : .25 + (Math.sin(t / (900 + p.r * 1800) + p.f) + 1) * .33;
      g.beginPath(); g.arc(x * w, y * H, snow ? 1 + p.r * 2.4 : .5 + p.r * 1.1, 0, 7); g.fill();
    }
    return true;
  },
};
const BG_CSS = `
.vks-bg { position: fixed; left: 0; top: 0; width: 100%; height: 100%; z-index: -1; overflow: hidden; pointer-events: none; }
.vks-bgi { position: absolute; inset: var(--out, 0px); filter: blur(var(--blur, 0px)); }
.vks-dim { position: absolute; inset: 0; background: rgba(0,0,0,var(--dim, 0)); }
.vks-bgi > img, .vks-bgi > video, .vks-bgi > canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.vks-blob { position: absolute; width: 90vmax; height: 90vmax; opacity: .8; }
.vks-b0 { left: -30vmax; top: -40vmax; } .vks-b1 { right: -30vmax; top: -10vmax; } .vks-b2 { left: 5vmax; bottom: -55vmax; }
@media (prefers-reduced-motion: no-preference) {
  .vks-live .vks-blob { animation: vks-drift 46s ease-in-out infinite alternate; will-change: transform; }
  .vks-live .vks-b1 { animation-duration: 61s; animation-direction: alternate-reverse; } .vks-live .vks-b2 { animation-duration: 53s; }
}
@keyframes vks-drift { from { transform: translate(-6vmax, -4vmax) scale(.95); } to { transform: translate(14vmax, 12vmax) scale(1.2); } }
`;

// ───── панель ─────
const Panel = {
  host: null, root: null, sh: null, box: null, btn: null, tab: 'log', kind: 'd', here: true, q: '', rows: [], more: false, seq: 0, fresh: 0, shown: false,
  start() {
    this.host = h('div', { id: 'vks-panel' });
    this.root = this.host.attachShadow({ mode: 'open' });
    sheet(this.root, CHAT_CSS + PANEL_CSS);
    this.btn = h('button', { type: 'button', class: 'fab', title: 'VERDICT ВК (Alt+V)', 'aria-label': 'VERDICT ВК', onclick: () => this.toggle() }, icon('trash', 19), h('span', { class: 'cnt', hidden: true }));
    this.box = h('section', { class: 'box', role: 'dialog', 'aria-label': 'VERDICT ВК', tabindex: '-1', hidden: true });
    this.tst = h('div', { class: 'toast', role: 'status' });
    this.root.append(this.btn, this.box, this.tst);
    D.body.append(this.host);
    // набор в полях панели не должен срабатывать горячими клавишами ВК
    for (const e of ['keydown', 'keyup', 'keypress', 'paste']) this.root.addEventListener(e, x => { if (x.key === 'Escape' && e === 'keydown') this.toggle(false); x.stopPropagation(); });
    D.addEventListener('keydown', e => { if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyV') { e.preventDefault(); this.toggle(); } }, true);
    let t = 0;
    Store.subs.push((_, del) => {
      if (del && !(this.shown && this.tab === 'log')) { this.fresh += del; this.count(); }
      if (this.shown && this.tab === 'log') { clearTimeout(t); t = setTimeout(() => this.load(), 250); }
    });
    this.skin();
  },
  skin() { this.host.classList.toggle('calm', !Cfg.v.motion); },
  count() { const c = this.btn.lastChild; c.hidden = !this.fresh; c.textContent = this.fresh > 99 ? '99+' : this.fresh; },
  toast(s) {
    if (!this.tst) return;
    this.tst.textContent = s; this.tst.classList.add('on');
    clearTimeout(this.tt); this.tt = setTimeout(() => this.tst.classList.remove('on'), 4000);
  },
  toggle(on = !this.shown) {
    if (on === this.shown) return;
    this.shown = on;
    this.box.hidden = !on;
    this.btn.classList.toggle('on', on);
    if (on) { this.here = !!peerNow(); this.render(); this.box.focus({ preventScroll: true }); }
    else this.btn.focus({ preventScroll: true });
  },
  render() {
    const T = [['log', 'Журнал', 'trash'], ['look', 'Оформление', 'brush'], ['set', 'Настройки', 'gear']];
    this.body = h('div', { class: 'body' });
    this.box.replaceChildren(
      h('header', {}, h('nav', { role: 'tablist' }, T.map(([k, n, i]) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(this.tab === k), onclick: () => { this.tab = k; this.render(); } }, icon(i, 16), n))),
        h('button', { type: 'button', class: 'ic', 'aria-label': 'Закрыть', onclick: () => this.toggle(false) }, icon('x'))),
      this.body);
    this[this.tab]();
  },

  // ── журнал
  log() {
    this.fresh = 0; this.count();
    const p = peerNow();
    if (!p) this.here = false;
    let t = 0;
    this.listEl = h('div', { class: 'list' });
    this.body.append(h('div', { class: 'bar' },
      this.seg([['d', 'Удалённые'], ['e', 'Изменённые']], this.kind, v => { this.kind = v; this.load(true); }),
      p ? this.seg([[true, 'Этот чат'], [false, 'Все']], this.here, v => { this.here = v; this.load(true); }) : null,
      h('input', { type: 'search', class: 'inp', placeholder: 'Текст, автор или чат', 'aria-label': 'Поиск по журналу', value: this.q, oninput: e => { this.q = e.target.value; clearTimeout(t); t = setTimeout(() => this.load(true), 200); } })),
      this.listEl);
    this.load(true);
  },
  async load(reset, next) {
    const seq = ++this.seq, el = this.listEl, kind = this.kind, step = 50;
    if (reset) this.want = step;
    if (next) this.want += step;
    const rows = await Store.list(kind, { peer: this.here ? peerNow() : 0, q: this.q, limit: this.want });
    if (seq !== this.seq || !el.isConnected) return;
    const top = this.body.scrollTop, out = [];
    let day = '';
    for (const m of rows) {
      const d = dayName(m[kind]);
      if (d !== day) out.push(h('h3', {}, day = d));
      out.push(this.row(m, kind));
    }
    if (!rows.length) out.push(h('p', { class: 'empty' }, this.q ? 'Ничего не нашлось' : kind === 'd' ? 'Удалённых пока нет' : 'Изменённых пока нет'));
    else if (rows.length >= this.want) out.push(h('button', { type: 'button', class: 'btn wide', onclick: () => this.load(false, true) }, 'Показать ещё'));
    el.replaceChildren(...out);
    this.body.scrollTop = reset ? 0 : top;
  },
  row(m, kind) {
    const ph = Store.photo(m.a), nm = Store.name(m.a);
    const letter = () => h('span', { class: 'ava' }, nm.slice(0, 1).toUpperCase());
    return h('article', { class: 'row' },
      ph ? h('img', { class: 'ava', src: ph, alt: '', loading: 'lazy', onerror() { this.replaceWith(letter()); } }) : letter(),
      h('div', { class: 'in' },
        h('div', { class: 'vks-top' }, h('b', {}, nm), h('time', {}, when(m.t)), kind === 'd' ? View.deleted(m) : h('span', { class: 'vks-sub' }, 'изменено ' + when(m.e))),
        !this.here && m.p > 2e9 ? h('div', { class: 'vks-sub' }, Store.name(m.p)) : null,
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
    if (el) { el.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); return; }
    location.href = (location.host === 'web.vk.me' ? '' : '/im') + `/convo/${m.p}${c ? '?cmid=' + c : ''}`;
  },

  // ── оформление
  look() {
    const c = Cfg.v, peer = peerNow(), own = peer && c.chatBg[peer] || null;
    if (!peer) this.one = false;
    const redo = () => { const s = this.body.scrollTop; this.body.replaceChildren(); this.look(); this.body.scrollTop = s; };
    const save = p => { Cfg.set(p); redo(); };
    const cur = this.one ? own || { k: '' } : c.bg;
    const setBg = b => {
      const old = cur.f;
      if (this.one) { const m = { ...c.chatBg }; b.k ? (m[peer] = b) : delete m[peer]; save({ chatBg: m }); } else save({ bg: b });
      if (old && old !== b.f) Files.del(old).catch(() => {});
    };
    const thumb = (on, label, body, click) => h('button', { type: 'button', class: 'th', 'aria-pressed': String(!!on), onclick: click }, body, h('span', {}, label));
    const file = h('input', { type: 'file', accept: 'image/*,video/mp4,video/webm', hidden: true, onchange: async () => {
      const f = file.files[0];
      if (!f) return;
      const id = 'bg' + Date.now();
      try { await Files.put(id, await this.shrink(f)); setBg({ k: 'file', f: id, n: f.name }); } catch { this.toast('Не получилось сохранить файл'); }
    } });
    const url = h('input', { type: 'url', class: 'inp', placeholder: 'Ссылка на картинку или видео', 'aria-label': 'Ссылка на фон', value: cur.k === 'url' ? cur.u : '' });
    this.body.append(
      this.sec('Тема', h('div', { class: 'grid' }, THEMES.map(t => thumb(c.theme === t.id, t.n, h('i', { class: 'sw', css: t.c ? { background: `linear-gradient(135deg, ${t.c[0]} 0 34%, ${t.c[1]} 34% 58%, ${t.c[2]} 58% 76%, ${t.c[5]} 76%)` } : {} }, t.c ? null : icon('no')), () => save({ theme: t.id }))))),
      this.sec('Акцент', this.color('Кнопки, ссылки, счётчики', 'accent', (THEMES.find(t => t.id === c.theme).c || [])[5] || '#529ef4')),
      this.sec('Фон',
        peer ? this.seg([[false, 'Везде'], [true, 'Только этот чат']], !!this.one, v => { this.one = v; redo(); }) : null,
        h('div', { class: 'grid' },
          thumb(!cur.k, this.one ? 'Как везде' : 'Без фона', h('i', { class: 'sw' }, icon('no')), () => setBg({ k: '' })),
          BGS.map(b => thumb(cur.k === 'set' && cur.id === b.id, b.n, h('i', { class: 'sw', css: { background: `radial-gradient(circle at 15% 10%, ${b.s[0]}, transparent 60%), radial-gradient(circle at 90% 30%, ${b.s[1]}, transparent 60%), radial-gradient(circle at 50% 110%, ${b.s[2]}, transparent 60%), ${b.b}` } }), () => setBg({ k: 'set', id: b.id }))),
          thumb(cur.k === 'file', 'Свой файл', h('i', { class: 'sw' }, icon('up')), () => file.click())), file,
        h('form', { class: 'line', onsubmit: e => { e.preventDefault(); const u = url.value.trim(); if (safeUrl(u)) setBg({ k: 'url', u }); else this.toast('Нужна ссылка, начинается с https://'); } }, url, h('button', { class: 'btn' }, 'Поставить')),
        c.bg.k || own ? [
          this.one ? null : this.pick('Где показывать', 'bgWhere', [['page', 'Весь ВК'], ['chat', 'Переписка']]),
          this.range('Затемнение', 'dim', 0, 90, '%'), this.range('Размытие', 'blur', 0, 40, ' px'), this.range('Плотность блоков', 'solid', 0, 100, '%'), this.flag('Движение фона', 'motion')] : null),
      this.sec('Сообщения',
        this.range('Размер текста', 'size', 11, 22, ' px', 13), this.range('Скругление', 'radius', 0, 24, ' px', 14),
        this.color('Чужие пузыри', 'bubIn', '#26282c'), this.color('Мои пузыри', 'bubOut', '#2b5278'),
        this.pick('Аватарки', 'ava', [['', 'Круг'], ['soft', 'Мягкие'], ['square', 'Квадрат']])),
      this.sec('Страница',
        this.pick('Ширина мессенджера', 'width', [[0, 'Как в ВК'], [70, '70%'], [85, '85%'], [100, 'Вся']]),
        h('label', { class: 'opt' }, h('span', {}, 'Шрифт'), h('select', { class: 'inp', onchange: e => Cfg.set({ font: e.target.value }) }, FONTS.map(f => h('option', { value: f, selected: c.font === f }, f || 'Как в ВК')))),
        this.flag('Гирлянда', 'garland')),
      this.sec('Свой CSS', h('textarea', { class: 'inp code', rows: 4, spellcheck: false, 'aria-label': 'Свой CSS', onchange: e => Cfg.set({ css: e.target.value }) }, c.css)),
      this.sure('Сбросить оформление', () => {
        const d = structuredClone(Cfg.def), { del, mine, edits, keep } = c;
        for (const b of [c.bg, ...Object.values(c.chatBg)]) if (b.f) Files.del(b.f).catch(() => {});
        save({ ...d, del, mine, edits, keep });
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
    const c = Cfg.v;
    this.body.append(
      this.sec('Удалённые', this.flag('Показывать в переписке', 'del'), this.flag('Показывать мои удалённые', 'mine')),
      this.sec('Изменённые', this.pick('В переписке', 'edits', [['chip', 'Кнопка'], ['open', 'Сразу'], ['off', 'Скрыть']])),
      this.sec('Хранение', this.pick('Обычные сообщения', 'keep', [[7, '7 дней'], [30, '30'], [90, '90'], [0, 'Всегда']]),
        this.sure('Очистить всю историю', async () => { await Store.wipe(); this.toast('История очищена'); })),
      h('p', { class: 'empty' }, 'Версия 0.1'));
  },

  // ── детали
  sec: (n, ...k) => h('section', { class: 'sec' }, h('h3', {}, n), k),
  seg(opts, cur, cb) {
    const el = h('div', { class: 'seg' }, opts.map(([v, n]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: e => { for (const b of el.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); cb(v); } }, n)));
    return el;
  },
  pick(n, k, opts) { return h('div', { class: 'opt' }, h('span', {}, n), this.seg(opts, Cfg.v[k], v => Cfg.set({ [k]: v }))); },
  flag(n, k) { return h('label', { class: 'opt' }, h('span', {}, n), h('input', { type: 'checkbox', role: 'switch', class: 'sws', checked: Cfg.v[k], onchange: e => Cfg.set({ [k]: e.target.checked }) })); },
  // std — показать, пока своё значение не задано
  range(n, k, a, b, u, std) {
    const raw = Cfg.v[k], none = std != null && raw === Cfg.def[k], say = h('output', {}, none ? 'как в ВК' : raw + u);
    const inp = h('input', { type: 'range', min: String(a), max: String(b), 'aria-label': n, oninput: () => { say.textContent = inp.value + u; Cfg.set({ [k]: Number(inp.value) }); } });
    inp.value = none ? std : raw;
    return h('div', { class: 'opt col' }, h('div', { class: 'line' }, h('span', {}, n), say,
      std != null ? h('button', { type: 'button', class: 'ic sm', title: 'Как в ВК', 'aria-label': n + ': как в ВК', onclick: () => { Cfg.set({ [k]: Cfg.def[k] }); inp.value = std; say.textContent = 'как в ВК'; } }, icon('x', 13)) : null), inp);
  },
  color(n, k, std) {
    const inp = h('input', { type: 'color', 'aria-label': n, oninput: () => Cfg.set({ [k]: inp.value }) });
    inp.value = Cfg.v[k] || std;
    return h('div', { class: 'opt' }, h('span', {}, n), h('span', { class: 'line' }, inp, h('button', { type: 'button', class: 'ic sm', title: 'Как в теме', 'aria-label': n + ': как в теме', onclick: () => { Cfg.set({ [k]: '' }); inp.value = std; } }, icon('x', 13))));
  },
  sure(n, cb) {
    let on = 0;
    const b = h('button', { type: 'button', class: 'btn wide', onclick: () => {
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
button { border: 0; background: none; padding: 0; cursor: pointer; }
:focus-visible { outline: 2px solid var(--ac); outline-offset: 1px; } .box:focus { outline: none; }
.fab { position: fixed; left: 16px; bottom: 16px; z-index: 2147483000; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; color: var(--tx2); background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 4px 14px rgba(0,0,0,.3); }
.fab:hover, .fab.on { color: var(--tx); }
.cnt { position: absolute; right: -4px; top: -4px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px; background: #e0555d; color: #fff; font: 600 11px/18px system-ui, sans-serif; text-align: center; }
.box { position: fixed; left: 16px; bottom: 68px; z-index: 2147483000; width: min(430px, calc(100vw - 32px)); height: min(720px, calc(100vh - 84px)); display: flex; flex-direction: column; overflow: hidden; border-radius: 16px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 18px 50px rgba(0,0,0,.45); animation: in .18s ease-out; }
@keyframes in { from { opacity: 0; transform: translateY(10px); } } .calm .box { animation: none; }
@media (prefers-reduced-motion: reduce) { .box { animation: none; } }
header { display: flex; align-items: center; padding: 8px; border-bottom: 1px solid var(--ln); }
nav { display: flex; gap: 2px; flex: 1; }
nav button { display: flex; align-items: center; gap: 6px; height: 34px; padding: 0 11px; border-radius: 9px; color: var(--tx2); font-weight: 500; }
nav button:hover { background: var(--fl); } nav button[aria-selected="true"] { color: var(--tx); background: var(--fl); }
.ic { flex: none; width: 34px; height: 34px; border-radius: 9px; display: grid; place-items: center; color: var(--tx2); } .ic:hover { background: var(--fl); color: var(--tx); } .ic.sm { width: 26px; height: 26px; }
.body { flex: 1; min-height: 0; overflow: auto; padding: 0 14px 16px; scrollbar-width: thin; scrollbar-color: var(--ln) transparent; overscroll-behavior: contain; }
.bar { position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: 8px; padding: 12px 0 10px; background: var(--bg); } .bar .inp { flex: 1 0 100%; }
.seg { display: inline-flex; padding: 2px; border-radius: 9px; background: var(--fl); }
.seg button { height: 28px; padding: 0 10px; border-radius: 7px; color: var(--tx2); white-space: nowrap; } .seg button:hover { color: var(--tx); } .seg button[aria-pressed="true"] { color: var(--tx); background: color-mix(in srgb, var(--tx) 14%, var(--bg)); }
.inp { width: 100%; height: 34px; padding: 0 11px; border: 1px solid var(--ln); border-radius: 9px; background: var(--fl); outline: none; } .inp:focus { border-color: var(--ac); } .inp::placeholder { color: var(--tx2); }
select.inp { width: auto; } option { color: #111; background: #fff; } textarea.inp { height: auto; padding: 9px 11px; resize: vertical; } .code { font: 12px/17px Consolas, monospace; }
h3 { margin: 16px 0 8px; font-size: 13px; font-weight: 600; } .list h3:first-child { margin-top: 2px; }
.row { display: flex; gap: 10px; padding: 9px 0; border-top: 1px solid var(--ln); } h3 + .row { border-top: 0; }
.in { flex: 1; min-width: 0; overflow-wrap: anywhere; } .in b { font-weight: 500; }
.ava { flex: none; width: 32px; height: 32px; border-radius: 50%; object-fit: cover; display: grid; place-items: center; background: var(--fl); color: var(--tx2); font-weight: 600; }
details { margin-top: 6px; } summary { cursor: pointer; color: var(--tx2); }
.empty { margin: 34px 0; text-align: center; color: var(--tx2); }
.sec { padding-bottom: 6px; } .sec > .seg { margin-bottom: 10px; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 10px; }
.th { display: flex; flex-direction: column; gap: 4px; align-items: center; font-size: 12px; color: var(--tx2); min-width: 0; } .th span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sw { display: grid; place-items: center; width: 100%; height: 50px; border-radius: 10px; background: var(--fl); box-shadow: inset 0 0 0 1px var(--ln); } .th:hover, .th[aria-pressed="true"] { color: var(--tx); } .th[aria-pressed="true"] .sw { box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--ac); }
.opt { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 40px; } .opt.col { flex-direction: column; align-items: stretch; gap: 2px; padding: 6px 0; } label.opt { cursor: pointer; }
.line { display: flex; align-items: center; gap: 8px; } form.line { margin-bottom: 6px; } .opt.col .line { min-height: 26px; } output { margin-left: auto; color: var(--tx2); font-variant-numeric: tabular-nums; }
input[type="range"] { width: 100%; accent-color: var(--ac); margin: 0; } input[type="color"] { width: 38px; height: 28px; padding: 0; border: 1px solid var(--ln); border-radius: 8px; background: none; cursor: pointer; }
.sws { appearance: none; position: relative; flex: none; width: 38px; height: 22px; margin: 0; border-radius: 11px; background: color-mix(in srgb, var(--tx) 22%, transparent); cursor: pointer; transition: background .15s; } .sws::after { content: ''; position: absolute; left: 3px; top: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .15s; } .sws:checked { background: var(--ac); } .sws:checked::after { transform: translateX(16px); }
.btn { flex: none; height: 34px; padding: 0 14px; border-radius: 9px; background: var(--fl); font-weight: 500; } .btn:hover { background: var(--ln); } .btn.wide { width: 100%; margin-top: 10px; } .btn.bad { background: #c93c45; color: #fff; }
.toast { position: fixed; left: 50%; bottom: 28px; z-index: 2147483001; transform: translate(-50%, 12px); max-width: min(420px, 90vw); padding: 10px 16px; border-radius: 11px; background: var(--bg); box-shadow: 0 0 0 1px var(--ln), 0 8px 28px rgba(0,0,0,.4); opacity: 0; pointer-events: none; transition: opacity .15s, transform .15s; } .toast.on { opacity: 1; transform: translate(-50%, 0); }
`;

// ───── запуск ─────
Net.hook();
sheet(D, CHAT_CSS + BG_CSS);
Look.start();
Chat.start();
(function who(n) {
  const id = num(W.vk && W.vk.id);
  if (id > 0) Store.start(id);
  else if (!Store.uid && n < 600) setTimeout(who, 200, n + 1);
})(0);
const ready = () => Panel.start();
D.body && D.readyState !== 'loading' ? ready() : D.addEventListener('DOMContentLoaded', ready, { once: true });

})();
