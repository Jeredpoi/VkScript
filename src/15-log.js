// ───── отчёт о сбоях ─────
// Последние события ВК в этой вкладке: названия запросов, время, ошибки, состояние списка чатов.
// Без текстов, имён, номеров чатов и ключей. Никуда не отправляется, файл отдаёт команда vksReport() в консоли
const Log = {
  a: [], t: 0,
  start() {
    try { this.a = JSON.parse(sessionStorage.getItem('vks-log') || '[]'); } catch {}
    if (!Array.isArray(this.a)) this.a = [];
    const n = performance.getEntriesByType('navigation')[0];
    this.add('страница', n && n.type, /^\/im\b/.test(location.pathname) || location.host === 'web.vk.me' ? 'мессенджер' : 'другая');
    addEventListener('pagehide', () => { this.add('уход со страницы'); this.save(); });
    addEventListener('error', e => this.add('ошибка', this.clean(e.message)));
    addEventListener('unhandledrejection', e => this.add('ошибка', this.clean(e.reason && e.reason.message || e.reason)));
    W.vksReport = () => this.report();
  },
  // номер ошибки React оставляем: без него не понять, что сломалось
  clean(s) { const n = /React error #\d+/.exec(s); return (n ? n[0] + '; ' : '') + String(s).replace(/https?:\S+/g, 'адрес').replace(/["'«`][^"'»`]*["'»`]/g, '«…»').replace(/\d+/g, '#').slice(0, 160); },
  add(...x) {
    this.a.push([Date.now(), ...x]);
    if (this.a.length > 900) this.a.splice(0, 200);
    if (!this.t) this.t = setTimeout(() => { this.t = 0; this.save(); }, 500);
  },
  save() { try { sessionStorage.setItem('vks-log', JSON.stringify(this.a)); } catch {} },
  net(url, body, j, ms) {
    const m = /\/method\/([\w.]+)/.exec(url);
    if (!m) {
      const c = {}; for (const u of Array.isArray(j.updates) ? j.updates : []) c[u[0]] = (c[u[0]] || 0) + 1;
      if (j.failed || Object.keys(c).length) this.add('события', j.failed ? { failed: j.failed } : c);
      return;
    }
    let name = m[1];
    if (name === 'execute') { const code = String(body instanceof FormData || body instanceof URLSearchParams ? body.get('code') : typeof body === 'string' ? new URLSearchParams(body).get('code') : ''); name += ': ' + [...new Set(code.match(/API\.\w+\.\w+/g) || [])].join(' ').replace(/API\./g, ''); }
    const x = {}, r = j.responses || j.response;
    if (Array.isArray(j.responses)) { const ps = Net.parts(url, j, body), e = ps.filter(p => p.err).map(p => p.err + ' ' + p.m); name += ': ' + [...new Set(ps.map(p => p.m))].join(' '); if (e.length) x.коды = e; }
    if (name === 'messages.markAsRead') x.нечиталка = Cfg.v.noRead ? 'общая' : Object.values(Cfg.v.readOf).filter(Boolean).length;
    if (j.error) x.код = j.error.error_code;
    if (j.execute_errors) x.коды = j.execute_errors.map(e => e.error_code + ' ' + e.method);
    if (/getDiff\b/.test(name) && JSON.stringify(r || '').includes('"invalidate_all":true')) x.сброс = true;
    if (r && Array.isArray(r.items)) x.штук = r.items.length;
    this.add(name, Math.round(ms), x);
  },
  // вид данных: только названия полей
  shape(o, d = 0) { return o === null || typeof o !== 'object' ? typeof o : o instanceof Map || o instanceof Set ? `${o.constructor.name}(${o.size})` : Array.isArray(o) ? [o.length, o.length && d < 3 ? this.shape(o[0], d + 1) : ''] : d > 2 ? 'object' : Object.fromEntries(Object.entries(o).slice(0, 60).map(([k, v]) => [k.replace(/\d+/g, '#'), this.shape(v, d + 1)])); },
  report() {
    const s = List.state(), a = s && List.all(), fl = List.st && List.st.featureFlags, c = s && [...s.convos.values()].find(c => List.last(c)), it = c && List.last(c);
    const out = {
      версия: '__VERSION__', браузер: navigator.userAgent, окно: [innerWidth, innerHeight, devicePixelRatio], ядер: navigator.hardwareConcurrency,
      чатов: s && s.convos.size, людей: s && s.peers && s.peers.size, ещё: a && a.hasMore, сбросов: s && s.meta && s.meta.resyncCount,
      выбрано: List.sel && List.sel.size, удаляется: List.run && { i: List.run.i, n: List.run.n }, загрузка: !!List.loading,
      колонка: ['#layout_sidebar', '.side_bar', '.vks-wid', '#page_body'].map(s => { const e = D.querySelector(s), r = e && e.getBoundingClientRect(); return [s, r ? [r.left, r.top, r.width, r.height].map(Math.round).join(' ') : 'нет']; }), виджеты: Cfg.v.wid,
      // только переключатели, числа и вид фона: без адресов, текстов и чатов
      настройки: { ...Object.fromEntries(Object.entries(Cfg.v).filter(([, v]) => typeof v === 'boolean' || typeof v === 'number')), фон: Look.bg().k || 'нет', где: Look.where(), снег: Cfg.v.snow, аватарки: Cfg.v.ava },
      роутер: !!List.router(), вёрстка: [...new Set([...D.querySelectorAll('.ConvoList, .ConvoList > *, .ConvoList__items > *')].map(e => String(e.className)))].slice(0, 30),
      флаги: fl && Object.fromEntries(Object.entries(fl).filter(([, v]) => typeof v !== 'object')), замок: s && s.locks && this.shape(s.locks),
      чат: c && this.shape(c), сообщение: it && this.shape(it), порядок: a && this.shape(a), события: this.a.map(([t, ...x]) => [new Date(t).toISOString().slice(11, 23), ...x]),
    };
    const u = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' })), l = h('a', { href: u, download: 'verdict-report.json' });
    D.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 10000);
    return 'Файл verdict-report.json сохранён';
  },
};
