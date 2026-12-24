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
