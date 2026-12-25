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
