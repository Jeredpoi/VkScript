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
