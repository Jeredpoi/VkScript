// ───── список чатов ─────
// ВК держит все загруженные чаты в своём хранилище. При отборе или своём порядке рисуем список из него, поверх списка ВК
const KINDS = { UserConvo: 'user', ContactConvo: 'user', ChatConvo: 'chat', GroupConvo: 'club' };
const FILTERS = [['', 'Все'], ['new', 'Новые'], ['wait', 'Без ответа'], ['user', 'Люди'], ['chat', 'Беседы'], ['club', 'Сообщества']];
const SORTS = [['', 'Как в ВК'], ['new', 'Сначала новые сообщения'], ['wait', 'Сначала без ответа'], ['tag', 'По тегам'], ['name', 'По имени']];
const List = {
  st: null, f: '', el: null, bar: null, box: null, sig: '', t: 0, pullT: 0,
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
      const ns = v.history && v.history.confirmed || [];
      let m = null;
      for (let i = ns.length - 1; i >= 0 && !m; i--) if (ns[i].kind === 'Node') m = ns[i].item;
      if (!m) continue;
      out.push({ id, k, m, un: num(v.unreadCount), mk: !!(fl & 1 << 20), maj: num(v.majorSortId), min: num(v.minorSortId), n: this.title(id), tag: Tags.of(id), wait: k !== 'club' && m.kind === 'Normal' && !m.isOut && id !== Store.uid });
    }
    return out;
  },
  pick(rows) {
    const f = this.f, s = Cfg.v.sort;
    const is = r => (!f ? true : f === 'new' ? r.un || r.mk : f === 'wait' ? r.wait && r.k === 'user' : f.startsWith('t:') ? r.tag && r.tag.n === f.slice(2) : r.k === f);
    const vk = (a, b) => b.maj - a.maj || b.min - a.min || num(b.m.sentAt) - num(a.m.sentAt), nm = (a, b) => a.n.localeCompare(b.n, 'ru');
    const by = { new: r => (r.un || r.mk ? 0 : 1), wait: r => (r.wait && r.k === 'user' ? 0 : 1) }[s];
    return rows.filter(is).sort(s === 'name' ? nm : s === 'tag' ? (a, b) => (a.tag ? 0 : 1) - (b.tag ? 0 : 1) || (a.tag && b.tag ? a.tag.n.localeCompare(b.tag.n, 'ru') : 0) || vk(a, b) : by ? (a, b) => by(a) - by(b) || vk(a, b) : vk);
  },
  sync() {
    const el = D.querySelector('.ConvoList'), items = el && el.querySelector(':scope > .ConvoList__items, .ConvoList__items'), s = items && this.state();
    // в поиске, архиве каналов и свёрнутом списке нам делать нечего
    const ok = s && items.querySelector('.ConvoList__organiserSection') && !el.classList.contains('ConvoList--collapsed');
    if (!ok) { this.off(); if (this.bar) this.bar.remove(); return; }
    const words = [...FILTERS, ...Tags.used().map(n => ['t:' + n, n])];
    if (!words.some(w => w[0] === this.f)) this.f = '';
    const bs = JSON.stringify([words, this.f, Cfg.v.sort, Cfg.v.tags]);
    if (!this.bar || this.bar._s !== bs || !this.bar.nextSibling || ![items, this.box].includes(this.bar.nextSibling)) {
      const bar = h('div', { class: 'vks-lb' },
        h('div', { class: 'vks-words' }, words.map(([k, n]) => h('button', { type: 'button', 'aria-pressed': String(this.f === k), css: k.startsWith('t:') ? { '--vks-tc': Cfg.v.tags[n] } : {}, onclick: () => { this.f = this.f === k ? '' : k; this.top = true; this.sync(); } }, n))),
        h('label', { class: 'vks-sort' + (Cfg.v.sort ? ' vks-on' : ''), title: 'Порядок чатов' }, icon('sort', 18), h('select', { 'aria-label': 'Порядок чатов', onchange: e => { this.top = true; Cfg.set({ sort: e.target.value }); } }, SORTS.map(([k, n]) => h('option', { value: k, selected: Cfg.v.sort === k }, n)))));
      bar._s = bs;
      if (this.bar) this.bar.remove();
      (this.box && this.box.isConnected ? this.box : items).before(this.bar = bar);
    }
    if (!this.f && !Cfg.v.sort) { this.off(); return; }
    const rows = this.pick(this.rows(s)), now = peerNow();
    const say = r => { const m = r.m, w = r.k === 'chat' && !m.isOut && m.authorId ? this.title(num(m.authorId)).split(' ')[0] + ': ' : m.isOut ? 'Вы: ' : ''; return m.kind !== 'Normal' ? '' : w + (plain(m.text).replace(/\s+/g, ' ').slice(0, 120) || 'Вложение'); };
    const sig = JSON.stringify(rows.map(r => [r.id, r.n, r.un, r.mk, r.m.cmid, r.m.updatedAt, say(r), r.tag, r.id === now]));
    if (!this.box || !this.box.isConnected) {
      this.off();
      items.before(this.box = h('div', { class: 'vks-ml', onscroll: () => { const b = this.box; if (b.scrollTop + b.clientHeight > b.scrollHeight - 600) this.pull(1); } }));
      items.classList.contains('ConvoList__items') && (el.dataset.vksOwn = '1');
      this.el = el;
      this.pull(6);
    } else if (sig === this.sig) return;
    this.sig = sig;
    const top = this.top ? 0 : this.box.scrollTop;
    this.top = false;
    this.box.replaceChildren(...rows.map(r => {
      const ph = this.photo(r.id), letter = () => h('span', { class: 'vks-av' }, r.n.slice(0, 1).toUpperCase()), t = num(r.m.sentAt);
      const nm = h('span', { class: 'vks-nm' }, h('span', {}, r.n));
      if (r.tag) Tags.put(nm, r.id);
      return h('a', { class: 'vks-row', href: this.href(r.id), 'data-p': String(r.id), 'aria-current': r.id === now ? 'true' : null, onclick: e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); this.open(r.id); } },
        ph ? h('img', { class: 'vks-av', src: ph, alt: '', loading: 'lazy', onerror() { this.replaceWith(letter()); } }) : letter(),
        h('span', { class: 'vks-l1' }, nm, t ? h('time', {}, sameDay(t, Date.now()) ? hm(t) : dm(t)) : null),
        h('span', { class: 'vks-l2' }, h('span', {}, say(r)), r.un || r.mk ? h('i', {}, r.un ? String(r.un) : '') : null));
    }), ...(rows.length ? [] : [h('p', { class: 'vks-none' }, 'Таких чатов нет')]));
    this.box.scrollTop = top;
  },
  off() {
    clearTimeout(this.pullT); this.pullT = 0;
    if (this.box) { this.box.remove(); this.box = null; this.sig = ''; }
    if (this.el) { delete this.el.dataset.vksOwn; const w = this.el.querySelector('.ConvoList__itemsWrapper'); if (w) w.scrollTop = 0; this.el = null; }
  },
  // Остальные чаты догружает сам ВК, когда его список (он под нашим) доходит до низа
  pull(left) {
    if (this.pullT || !this.box) return;
    const w = this.el.querySelector('.ConvoList__itemsWrapper'), s = this.state(), was = s.convos.size;
    if (!w) return;
    w.scrollTop = 0; w.scrollTop = w.scrollHeight;
    this.pullT = setTimeout(() => { this.pullT = 0; if (left > 1 && this.state().convos.size > was) this.pull(left - 1); }, 900);
  },
  href: p => (location.host === 'web.vk.me' ? '' : '/im') + '/convo/' + p,
  open(p) {
    const it = D.querySelector('.ConvoList__item'), go = it && climb(it, x => typeof x.handleConvoClick === 'function' && x.handleConvoClick);
    if (!go) { location.href = this.href(p); return; }
    go(p, false);
    setTimeout(() => this.plan(), 60);
  },
};
const LIST_CSS = `
[data-vks-tag]::after { content: attr(data-vks-tag); display: inline-block; flex: 0 0 auto; margin-left: 6px; padding: 0 5px; border-radius: 4px; font: 500 11px/16px var(--vkui--font_family_base, sans-serif); white-space: nowrap; vertical-align: 1px;
  color: color-mix(in srgb, var(--vks-tc) 78%, var(--vkui--color_text_primary, #e1e3e6)); background: color-mix(in srgb, var(--vks-tc) 18%, transparent); }
.vks-mi .ActionsMenuAction__icon { color: var(--vkui--color_icon_secondary); }
.ConvoList[data-vks-own] { position: relative; }
.ConvoList[data-vks-own] .ConvoList__items { position: absolute; inset: 0; visibility: hidden; pointer-events: none; }
.vks-lb { flex: none; display: flex; align-items: flex-start; gap: 4px; padding: 2px 12px 4px 20px; font: 13px/18px var(--vkui--font_family_base, sans-serif); }
.vks-words { flex: 1; min-width: 0; display: flex; flex-wrap: wrap; gap: 0 14px; }
.vks-words button { flex: none; padding: 5px 0; border: 0; background: none; font: inherit; cursor: pointer; color: var(--vks-tc, var(--vkui--color_text_secondary)); }
.vks-words button:hover { color: var(--vks-tc, var(--vkui--color_text_primary)); }
.vks-words button[aria-pressed="true"] { color: var(--vks-tc, var(--vkui--color_text_primary)); box-shadow: inset 0 -2px 0 currentColor; }
.vks-words button:focus-visible { outline: 2px solid var(--vkui--color_stroke_accent); outline-offset: -2px; }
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
