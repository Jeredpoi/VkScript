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
