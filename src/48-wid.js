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
