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
