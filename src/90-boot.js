// ───── запуск ─────
Log.start();
Rest.start();
Net.hook();
sheet(D, CHAT_CSS + BG_CSS + LIST_CSS + WID_CSS + TOGGLE_CSS);
Look.start();
Chat.start();
Tags.start();
Call.start();
Veil.start();
Keys.start();
Snow.start();
Wid.start();
List.start();
(function who(n) {
  const id = num(W.vk && W.vk.id);
  if (id > 0) Store.start(id);
  else if (!Store.uid && n < 600) setTimeout(who, 200, n + 1);
})(0);
const ready = () => Panel.start();
D.body && D.readyState !== 'loading' ? ready() : D.addEventListener('DOMContentLoaded', ready, { once: true });
