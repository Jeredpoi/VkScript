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
    const els = [...this.box.children];
    for (const e of els) e.style.display = e._off ? 'none' : '';
    const top = this.box.getBoundingClientRect().top, over = els.filter(e => !e._off && top + e.offsetTop + e.offsetHeight > innerHeight - 48);
    for (const e of els) e._cut = over.includes(e);
    for (const e of over) e.style.display = 'none';
    this.box.style.visibility = els.some(e => e.style.display !== 'none') ? '' : 'hidden';
    Look.fit();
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
.vks-wid { visibility: visible; position: relative; box-sizing: border-box; width: 164px; max-width: calc(100% + 6px); margin: 12px 0 0 -6px; display: flex; flex-direction: column; gap: 16px; font: 13px/18px var(--vkui--font_family_base, sans-serif); color: var(--vkui--color_text_primary, #e1e3e6); }
.vks-wid:empty { display: none; }
.vks-w { min-width: 0; padding: 0 6px; } .vks-w:not(:first-child) { padding-top: 14px; box-shadow: 0 -1px 0 var(--vkui--color_separator_primary, rgba(128,128,128,.25)); }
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
