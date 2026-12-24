// ───── список чатов ─────
// ВК держит все загруженные чаты в своём хранилище. При отборе или своём порядке рисуем список из него, поверх списка ВК
const KINDS = { UserConvo: 'user', ContactConvo: 'user', ChatConvo: 'chat', GroupConvo: 'club' };
const FILTERS = [['', 'Все'], ['new', 'Новые'], ['wait', 'Без ответа'], ['user', 'Люди'], ['chat', 'Беседы'], ['club', 'Сообщества']];
const SORTS = [['', 'Как в ВК'], ['new', 'Сначала новые сообщения'], ['wait', 'Сначала без ответа'], ['tag', 'По тегам'], ['name', 'По имени'], ['old', 'Сначала старые']];
const List = {
  st: null, sel: null, run: null, gone: {}, f: '', el: null, bar: null, box: null, sig: '', t: 0, pullT: 0,
  start() { Cfg.subs.push(() => this.plan()); },
  plan() { if (!this.t) this.t = setTimeout(() => { this.t = 0; try { this.sync(); } catch (e) { console.warn('[VERDICT ВК]', e); } }, 120); },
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
  screen(p) { const s = this.state(), x = s && s.peers && s.peers.get(p); return x && x.screenName || (p < 0 ? 'club' + -p : 'id' + p); },
  panel(p) { const r = this.router(); r && r.push({ kind: 'PeerPanel', peerId: p, screenName: p < 2e9 ? this.screen(p) : undefined }); },
  profile(p) { const r = this.router(); r ? r.push({ kind: 'ScreenNameProxyRoute', screenName: this.screen(p) }) : W.open('/' + this.screen(p)); },
  // ВК умеет держать историю закрытых чатов и подгружать её заранее, но обычно это выключено
  warm() {
    if (this.hot || !Cfg.v.fast) return;
    const s = this.state(), fl = s && this.st.featureFlags;
    if (!s || !fl || s.convos.size < 3) return;
    this.hot = true;
    try {
      fl.vkm_skip_history_cleanup = true;
      if (fl.vkm_history_warm_up) return;
      fl.vkm_history_warm_up = { limit: 30 };
      if (!fl.vkm_history_warm_up) return;
    } catch { return; }
    const top = this.rows(s).sort((a, b) => b.maj - a.maj || b.min - a.min).filter(r => r.id !== peerNow()).slice(0, 12).map(r => s.convos.get(r.id));
    if (top.length) setTimeout(() => this.st.dispatch({ type: 'MessagesHistoryWarmUp', convos: top, now: Date.now() }), 1500);
  },
  // Имена бесед запоминаем: в журнале они нужны и когда ВК сам чат ещё не загрузил
  learn(s) {
    if (s.peers === this.known || !Store.db) return;
    this.known = s.peers;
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
      const t = setTimeout(done, 12000, false);
      this.st.dispatch({ type: 'UserChangedConvo', peerId: p, userAction, uiCallback: ok => { clearTimeout(t); done(ok !== false); } });
    });
  },
  choose(p) { this.sel = new Set(p ? [p] : []); this.sync(); },
  unchoose() { this.sel = null; this.run = null; this.sync(); },
  flipSel(id) { this.sel.has(id) ? this.sel.delete(id) : this.sel.add(id); this.sync(); },
  ask(e) {
    const s = this.state(), ids = [...this.sel].filter(id => s.convos.has(id)), n = ids.length, r = e.currentTarget.getBoundingClientRect();
    if (!n) return;
    Tags.show(h('div', { class: 'pop', role: 'alertdialog', 'aria-label': 'Удаление чатов' },
      h('b', {}, `Удалить ${n} ${plural(n, 'чат', 'чата', 'чатов')}?`),
      h('div', { class: 'names' }, ids.map(id => h('div', {}, this.title(id)))),
      h('p', {}, 'Переписка сотрётся только у тебя. Вернуть её нельзя.', ids.some(id => KINDS[s.convos.get(id).kind] === 'chat') ? ' Из бесед ты не выйдешь.' : ''),
      h('div', { class: 'line' }, h('button', { type: 'button', class: 'btn red', onclick: () => { Tags.close(); this.wipe(ids); } }, 'Удалить'), h('button', { type: 'button', class: 'btn', onclick: () => Tags.close() }, 'Отмена'))), r.left, r.bottom + 6);
    // фокус на «Отмена»: Esc закрывает окно, Enter не удаляет по ошибке
    Tags.box.querySelector('.btn:not(.red)').focus({ preventScroll: true });
  },
  async wipe(ids) {
    const run = this.run = { i: 0, n: ids.length };
    let bad = 0, done = 0;
    for (const id of ids) {
      if (this.run !== run) break;
      run.i++; this.sync();
      const c = this.state().convos.get(id), last = c ? this.last(c) : null;
      const row = this.box && this.box.querySelector(`.vks-row[data-p="${id}"]`);
      if (await this.act(id, 'clear')) {
        await move(row, [{ height: '64px', opacity: 1 }, { height: 0, opacity: 0 }], 200);
        done++; if (last) this.gone[id] = num(last.cmid); this.sel && this.sel.delete(id); } else bad++;
      // не чаще трёх запросов в секунду
      await new Promise(k => setTimeout(k, 400));
    }
    const all = this.run === run;
    if (all) { this.run = null; if (!bad) this.sel = null; }
    this.sync();
    Panel.toast(`Удалено: ${done}` + (bad ? `, не получилось: ${bad}` : ''));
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
      if (!k || !id || fl & 1 << 23) continue;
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
    if (s) { this.warm(); this.learn(s); }
    // в поиске, архиве каналов и свёрнутом списке нам делать нечего
    const ok = s && items.querySelector('.ConvoList__organiserSection') && !el.classList.contains('ConvoList--collapsed');
    if (!ok) { this.off(); if (this.bar) this.bar.remove(); return; }
    const words = [...FILTERS, ...Tags.used().map(n => ['t:' + n, n])], sel = this.sel, run = this.run;
    if (!words.some(w => w[0] === this.f)) this.f = '';
    const can = sel ? this.pick(this.rows(s)).filter(r => !r.maj && r.id !== Store.uid) : [], full = !!can.length && can.every(r => sel.has(r.id));
    const bs = JSON.stringify([words, this.f, Cfg.v.sort, Cfg.v.tags, sel && sel.size, run, full]);
    if (!this.bar || this.bar._s !== bs || !this.bar.nextSibling || ![items, this.box].includes(this.bar.nextSibling)) {
      const say = (n, f, x) => h('button', { type: 'button', onclick: f, ...x }, n);
      const tools = !sel ? null : h('div', { class: 'vks-pick' }, ...(run ? [h('span', {}, `Удаляю ${run.i} из ${run.n}`), say('Остановить', () => { this.run = null; this.sync(); })]
        : [h('span', {}, `Выбрано ${sel.size}`), say(full ? 'Снять' : 'Все', () => { for (const r of this.pick(this.rows(this.state())).filter(r => !r.maj && r.id !== Store.uid)) full ? sel.delete(r.id) : sel.add(r.id); this.sync(); }, { title: 'Кроме закреплённых и Избранного' }),
          say('Удалить', e => this.ask(e), { class: 'vks-red', disabled: !sel.size }), say('Отмена', () => this.unchoose())]));
      const bar = h('div', { class: 'vks-lb' },
        h('div', { class: 'vks-words' }, words.map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(this.f === k), css: k.startsWith('t:') ? { '--vks-tc': Cfg.v.tags[n] } : {}, onclick: () => { this.f = this.f === k ? '' : k; this.top = true; this.sync(); } }, n))),
        this.can() ? h('button', { type: 'button', class: 'vks-sort' + (sel ? ' vks-on' : ''), title: 'Выбрать чаты', 'aria-label': 'Выбрать чаты', 'aria-pressed': String(!!sel), onclick: () => (sel ? this.unchoose() : this.choose()) }, icon('check', 18)) : null,
        h('label', { class: 'vks-sort' + (Cfg.v.sort ? ' vks-on' : ''), title: 'Порядок чатов' }, icon('sort', 18), h('select', { 'aria-label': 'Порядок чатов', onchange: e => { this.top = true; Cfg.set({ sort: e.target.value }); } }, SORTS.map(([k, n]) => h('option', { value: k, selected: Cfg.v.sort === k }, n)))), tools);
      bar._s = bs;
      if (this.bar) this.bar.remove();
      (this.box && this.box.isConnected ? this.box : items).before(this.bar = bar);
    }
    if (!this.f && !Cfg.v.sort && !sel) { this.off(); return; }
    const rows = this.pick(this.rows(s)), now = peerNow();
    const say = r => { const m = r.m, w = r.k === 'chat' && !m.isOut && m.authorId ? this.title(num(m.authorId)).split(' ')[0] + ': ' : m.isOut ? 'Вы: ' : ''; return m.kind !== 'Normal' ? '' : w + (Array.from(plain(m.text).replace(/\s+/g, ' ')).slice(0, 120).join('') || 'Вложение'); };
    const sig = JSON.stringify(rows.map(r => [r.id, r.n, r.un, r.mk, r.m.cmid, r.m.updatedAt, say(r), r.tag, r.id === now, !!sel && sel.has(r.id), Quiet.on(r.id)]).concat([[!!sel]]));
    if (!this.box || !this.box.isConnected) {
      this.off();
      items.before(this.box = h('div', { class: 'vks-ml', onscroll: () => { const b = this.box; if (b.scrollTop + b.clientHeight > b.scrollHeight - 600) this.pull(1); } }));
      items.classList.contains('ConvoList__items') && (el.dataset.vksOwn = '1');
      this.el = el;
      this.deep = '';
    } else if (sig === this.sig && this.deep === Cfg.v.sort) return;
    this.sig = sig;
    // чтобы старые чаты и правда были старыми, нужен весь список
    if (this.deep !== Cfg.v.sort) { this.deep = Cfg.v.sort; this.pull(Cfg.v.sort === 'old' ? 200 : 6); }
    const top = this.top ? 0 : this.box.scrollTop;
    const fade = this.top;
    this.top = false;
    this.box.replaceChildren(...rows.map(r => {
      const ph = this.photo(r.id), letter = () => h('span', { class: 'vks-av' }, (Array.from(r.n)[0] || '').toUpperCase()), t = num(r.m.sentAt);
      const nm = h('span', { class: 'vks-nm' }, h('span', {}, r.n));
      if (r.tag) Tags.put(nm, r.id);
      if (Quiet.on(r.id)) nm.setAttribute('data-vks-ghost', '');
      return h('a', { class: 'vks-row', href: this.href(r.id), 'data-p': String(r.id), 'aria-current': r.id === now ? 'true' : null, 'aria-checked': sel ? String(sel.has(r.id)) : null, role: sel ? 'checkbox' : null, onclick: e => { if (this.sel) { e.preventDefault(); if (!this.run) this.flipSel(r.id); return; } if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); this.open(r.id); } },
        ph ? h('img', { class: 'vks-av', src: ph, alt: '', loading: 'lazy', onerror() { this.replaceWith(letter()); } }) : letter(),
        h('span', { class: 'vks-l1' }, nm, t ? h('time', {}, sameDay(t, Date.now()) ? hm(t) : dm(t)) : null),
        h('span', { class: 'vks-l2' }, h('span', {}, say(r)), r.un || r.mk ? h('i', {}, r.un ? String(r.un) : '') : null));
    }), ...(rows.length ? [] : [h('p', { class: 'vks-none' }, 'Таких чатов нет')]));
    this.box.scrollTop = top;
    if (fade) move(this.box, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }]);
  },
  off() {
    clearTimeout(this.pullT); this.pullT = 0;
    if (this.box) { this.box.remove(); this.box = null; this.sig = ''; }
    if (this.el) { delete this.el.dataset.vksOwn; const w = this.el.querySelector('.ConvoList__itemsWrapper'); if (w) w.scrollTop = 0; this.el = null; }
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
[data-vks-tag]::after { content: attr(data-vks-tag); display: inline-block; flex: 0 0 auto; margin-left: 6px; padding: 0 5px; border-radius: 4px; font: 500 11px/16px var(--vkui--font_family_base, sans-serif); white-space: nowrap; vertical-align: 1px;
  color: color-mix(in srgb, var(--vks-tc) 78%, var(--vkui--color_text_primary, #e1e3e6)); background: color-mix(in srgb, var(--vks-tc) 18%, transparent); }
[data-vks-tag]::after { max-width: 96px; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; }
[data-vks-ghost]::before { content: ''; display: inline-block; flex: none; width: 14px; height: 14px; margin-right: 5px; vertical-align: -2px; background: var(--vkui--color_icon_secondary);
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%23000' stroke-width='1.7' stroke-linecap='round'%3E%3Cpath d='M3 3l14 14M8 5c6-1 9 3 10 5-.5 1-1.300 2.200-2.500 3.200M5 6.500C3.500 7.600 2.500 9 2 10c1 2 4 6 9 5'/%3E%3C/svg%3E") center / contain no-repeat; }
[data-vks-adm]::before { content: ''; display: inline-block; width: 12px; height: 12px; margin-right: 4px; vertical-align: -1px; background: currentColor;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M10 1.500l2.600 5.500 6 .8-4.400 4.200 1.100 6L10 15.100 4.700 18l1.100-6L1.400 7.800l6-.8z'/%3E%3C/svg%3E") center / contain no-repeat; }
.vks-mi .ActionsMenuAction__icon { color: var(--vkui--color_icon_secondary); }
.ConvoList[data-vks-own] { position: relative; }
.ConvoList[data-vks-own] .ConvoList__items { position: absolute; inset: 0; visibility: hidden; pointer-events: none; }
.vks-lb { flex: none; display: flex; flex-wrap: wrap; align-items: flex-start; gap: 4px; padding: 2px 12px 4px 20px; font: 13px/18px var(--vkui--font_family_base, sans-serif); }
.vks-words { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 0 14px; max-height: 98px; overflow: hidden auto; scrollbar-width: thin; scrollbar-color: var(--vkui--color_icon_tertiary) transparent; }
.vks-tpl svg { display: block; }
.vks-words button { flex: none; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 5px 0; border: 0; background: none; font: inherit; cursor: pointer; color: var(--vks-tc, var(--vkui--color_text_secondary)); }
.vks-words button:hover { color: var(--vks-tc, var(--vkui--color_text_primary)); }
.vks-words button[aria-pressed="true"] { color: var(--vks-tc, var(--vkui--color_text_primary)); box-shadow: inset 0 -2px 0 currentColor; }
.vks-words button:focus-visible { outline: 2px solid var(--vkui--color_stroke_accent); outline-offset: -2px; }
button.vks-sort { padding: 0; border: 0; background: none; cursor: pointer; }
.vks-pick { flex: 1 0 100%; display: flex; gap: 14px; align-items: center; } .vks-pick span { flex: 1; color: var(--vkui--color_text_primary); }
.vks-pick button { padding: 5px 0; border: 0; background: none; font: inherit; cursor: pointer; color: var(--vkui--color_text_secondary); } .vks-pick button:hover { color: var(--vkui--color_text_primary); } .vks-pick .vks-red { color: #e5736b; } .vks-pick button:disabled { opacity: .45; cursor: default; }
.vks-row[aria-checked] { position: relative; user-select: none; } .vks-row[aria-checked]::before { content: ''; position: absolute; left: 44px; top: 38px; width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: 2px solid var(--vkui--color_icon_secondary); background: var(--vkui--color_background_content); }
.vks-row[aria-checked="true"] { background: var(--vkui--color_transparent--active); } .vks-row[aria-checked="true"]::before { border: 5px solid var(--vkui--color_background_accent_themed); background: #fff; }
.vks-sort { position: relative; flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 6px; color: var(--vkui--color_icon_secondary); }
.vks-sort:hover { background: var(--vkui--color_transparent--hover); } .vks-sort.vks-on { color: var(--vkui--color_icon_accent); } .vks-sort:focus-within { outline: 2px solid var(--vkui--color_stroke_accent); }
.vks-sort select { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; } .vks-sort option { color: #111; background: #fff; }
.vks-ml { flex: 1 1 0; min-height: 0; overflow: auto; overscroll-behavior: contain; padding: 1px 8px 52px; scrollbar-width: thin; scrollbar-color: var(--vkui--color_icon_tertiary) transparent; }
.vks-row { display: grid; grid-template: 'a h' 20px 'a m' 20px / 48px minmax(0, 1fr); column-gap: 12px; align-content: center; height: 64px; box-sizing: border-box; padding: 0 12px; border-radius: 8px; color: var(--vkui--color_text_primary); text-decoration: none !important; font: 13px/20px var(--vkui--font_family_base, sans-serif); }
.vks-row:hover { background: var(--vkui--color_transparent--hover); } .vks-row[aria-current] { background: var(--vkui--color_transparent--active); } .vks-row:focus-visible { outline: 2px solid var(--vkui--color_stroke_accent); outline-offset: -2px; }
.vks-av { grid-area: a; align-self: center; width: 48px; height: 48px; border-radius: 50%; object-fit: cover; display: grid; place-items: center; font-size: 18px; background: var(--vkui--color_background_secondary); color: var(--vkui--color_text_secondary); }
.vks-l1, .vks-l2 { display: flex; align-items: center; gap: 8px; min-width: 0; } .vks-l1 { grid-area: h; } .vks-l2 { grid-area: m; color: var(--vkui--color_text_secondary); }
.vks-nm { flex: 1; min-width: 0; display: flex; align-items: center; font-weight: 500; } .vks-nm > span, .vks-l2 > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .vks-l2 > span { flex: 1; }
.vks-l1 time { font-size: 12px; color: var(--vkui--color_text_tertiary); }
.vks-l2 i { flex: none; min-width: 18px; height: 18px; box-sizing: border-box; padding: 0 5px; border-radius: 9px; font: 500 12px/18px var(--vkui--font_family_base, sans-serif); text-align: center; color: var(--vkui--color_text_contrast_themed, #fff); background: var(--vkui--color_background_accent_themed); }
.vks-none { margin: 40px 0; text-align: center; color: var(--vkui--color_text_secondary); font: 13px/18px var(--vkui--font_family_base, sans-serif); }
`;
