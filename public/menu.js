/*
 * Меню сайту + облік відвідувань. Підключається одним рядком перед </body>:
 *   <script src="/menu.js" defer></script>
 * Працює лише для тих, хто увійшов: без акаунта сторінка лишається без змін.
 * Клік по пункту записує відкриття в базу (/api/materials) і відкриває сторінку.
 * Час рахується, поки вкладка видима й людина щось робить (або грає аудіо).
 */
(async () => {
  const here = decodeURIComponent(location.pathname).replace(/^\/+/, '');
  const FLAG = 'dbh:logged';
  const post = (body) => fetch('/api/materials', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: true,
  }).catch(() => {});

  let user, sections;
  try {
    user = (await (await fetch('/api/auth/me')).json()).user;
    if (!user) return;
    sections = (await (await fetch('/api/menu')).json()).sections;
  } catch (e) { return; }

  // ── Відкриття: клік уже записано — вдруге не рахуємо; оновлення й «Назад» теж ні
  let logged = '';
  try { logged = sessionStorage.getItem(FLAG) || ''; sessionStorage.removeItem(FLAG); } catch (e) {}
  const nav = performance.getEntriesByType('navigation')[0];
  if (logged !== here && (!nav || nav.type === 'navigate')) post({ file: here, action: 'open' });

  function logClick(e, file) {
    // нову вкладку порахує сама сторінка, коли відкриється
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    try { sessionStorage.setItem(FLAG, file); } catch (err) { return; }
    post({ file, action: 'open' });
  }

  // ── Час на сторінці
  const TICK = 5, IDLE_MS = 5 * 60000;
  let spent = 0, lastInput = Date.now();
  ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart'].forEach((t) =>
    addEventListener(t, () => { lastInput = Date.now(); }, { passive: true, capture: true }));
  const playing = () => [...document.querySelectorAll('audio,video')].some((m) => !m.paused);
  const flush = (min) => { if (spent >= min) { post({ file: here, action: 'time', seconds: spent }); spent = 0; } };
  setInterval(() => {
    if (document.visibilityState === 'visible' && (Date.now() - lastInput < IDLE_MS || playing())) spent += TICK;
    flush(60);
  }, TICK * 1000);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(TICK); });

  // ── Меню. Shadow DOM: стилі сторінки й меню не впливають одні на одних
  const host = document.createElement('div');
  host.style.cssText = 'all:initial';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
<style>
:host{--paper:#f3f5f4;--sheet:#fff;--ink:#18263a;--muted:#5d6b7a;--rule:#d7dde2;--accent:#1f4f8a;--soft:#e3ecf7;color-scheme:light}
@media (prefers-color-scheme:dark){:host{--paper:#11161d;--sheet:#18202a;--ink:#e4e9ef;--muted:#9aa7b5;--rule:#2c3744;--accent:#8db8ee;--soft:#1f2f44;color-scheme:dark}}
*{box-sizing:border-box}
.open,dialog{font:15px/1.45 "IBM Plex Sans",system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink)}
.open{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:2147483000;display:flex;gap:8px;align-items:center;padding:9px 14px 9px 12px;border:1px solid var(--rule);border-radius:8px;background:var(--sheet);cursor:pointer;font-weight:600;font-size:14px;box-shadow:0 2px 10px rgb(0 0 0/.14)}
.open:hover{border-color:var(--accent);color:var(--accent)}
.open svg{width:16px;height:16px;stroke:currentColor;stroke-width:2;fill:none}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
dialog{position:fixed;inset:0 auto 0 0;margin:0;width:min(360px,88vw);height:100dvh;max-height:none;border:0;border-right:1px solid var(--rule);background:var(--paper);padding:0;overscroll-behavior:contain;overflow-y:auto}
dialog::backdrop{background:rgb(10 16 24/.45)}
.top{position:sticky;top:0;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:14px 16px;background:var(--paper);border-bottom:1px solid var(--rule)}
.top b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
button.txt{font:inherit;background:none;border:0;color:var(--accent);cursor:pointer;padding:4px 0}
nav{padding:8px 8px 28px}
a{display:block;padding:8px 10px;border-radius:6px;color:inherit;text-decoration:none}
a:hover{background:var(--soft)}
a[aria-current]{background:var(--soft);color:var(--accent);font-weight:600}
.main a{font-weight:600}
.main{padding-bottom:8px;margin-bottom:8px;border-bottom:1px solid var(--rule)}
summary{padding:9px 10px;cursor:pointer;border-radius:6px;font-weight:600}
summary:hover{background:var(--soft)}
summary span{color:var(--muted);font-weight:400;font-size:13px;margin-left:6px}
details a{padding-left:26px;font-size:14px}
.out{margin:12px 10px 0}
@media (max-width:640px){.open{padding:13px}.open span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}}
@media print{.open{display:none}}
</style>
<button class="open" type="button" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><span>Меню</span></button>
<dialog aria-label="Меню сайту"><div class="top"><b></b><button class="txt close" type="button">Закрити</button></div>
<nav><div class="main"></div><div class="list"></div><button class="txt out" type="button">Вийти з акаунта</button></nav></dialog>`;
  const $ = (s) => root.querySelector(s);
  $('.top b').textContent = user.name;

  const link = (file, title) => {
    const a = document.createElement('a');
    a.href = '/' + file;
    a.textContent = title;
    if (file === here) a.setAttribute('aria-current', 'page');
    a.addEventListener('click', (e) => logClick(e, file));
    return a;
  };
  $('.main').append(link('topic.html', 'Усі завдання'), link('vocab', 'Словник'), link('forum', 'Forumsbeitrag: теми й зразки'));
  for (const s of sections) {
    const d = document.createElement('details');
    const sum = document.createElement('summary');
    const n = document.createElement('span');
    n.textContent = s.items.length;
    sum.append(s.title, n);
    d.append(sum, ...s.items.map((i) => link(i.f, i.t)));
    d.open = s.items.some((i) => i.f === here);
    $('.list').append(d);
  }

  const dialog = $('dialog');
  $('.open').addEventListener('click', () => { dialog.showModal(); $('[aria-current]')?.scrollIntoView({ block: 'center' }); });
  $('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  // клавіші з меню не мають потрапляти в тренажер (пробіл, 1–4 тощо)
  host.addEventListener('keydown', (e) => e.stopPropagation());
  $('.out').addEventListener('click', async () => {
    flush(TICK);
    const r = await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
    if (r && r.ok) location.href = '/';
    else $('.out').textContent = 'Не вдалося вийти. Спробуйте ще раз';
  });
  document.body.append(host);
  // на вузькому екрані кнопка не має закривати останні рядки сторінки
  const spacer = document.createElement('style');
  spacer.textContent = '@media screen and (max-width:900px){html{padding-bottom:64px}}';
  document.head.append(spacer);
})();
