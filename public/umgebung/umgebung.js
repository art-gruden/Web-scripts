/* Логіка розділу «Deutsch jeden Tag». Дані лежать у data.js. */
(() => {
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const store = {
  get(k, d){ try { const v = localStorage.getItem('djt:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v){ try { localStorage.setItem('djt:' + k, JSON.stringify(v)); } catch (e) {} }
};
const page = document.body.dataset.page;
const ext = u => /^https?:/.test(u) ? ' target="_blank" rel="noopener"' : '';

$('#nav').innerHTML = PAGES.map(([f, t]) => `<a href="${f}"${f === page + '.html' ? ' aria-current="page"' : ''}>${esc(t)}</a>`).join('');
const cur = $('#nav [aria-current]'); if (cur) $('#nav').scrollLeft = cur.offsetLeft - 60;

function chips(box, items, value, onPick, label) {
  box.innerHTML = (label ? `<span class="lbl">${esc(label)}</span>` : '') + items.map(([v, t]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${v === value}">${esc(t)}</button>`).join('');
  box.onclick = e => { const b = e.target.closest('.chip'); if (!b) return;
    box.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === b)); onPick(items.find(i => String(i[0]) === b.dataset.v)[0]); };
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
  const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); return ok;
}

/* ---------- каталоги ---------- */
if (CATALOG[page]) {
  const groups = CATALOG[page]; let lv = store.get('lv', 'all');
  const box = document.createElement('div'); box.className = 'chips'; $('#filters').appendChild(box);
  const card = r => {
    const on = store.get('pins', []).includes(r.id);
    return `<article class="res" id="${r.id}"><div class="top">${r.lv.map(l => `<span class="lv">${l}</span>`).join('')}<span class="kind">${esc(r.k)}</span>
      <button class="pin" data-id="${r.id}" aria-pressed="${on}" title="Додати до «Мої джерела»" aria-label="Додати ${esc(r.n)} до «Мої джерела»">${on ? '★' : '☆'}</button></div>
      <h3>${esc(r.n)}</h3><p>${esc(r.d)}</p><p class="how"><b>Як:</b> ${r.h}</p>
      ${r.v ? `<ul class="vids">${r.v.map(v => `<li><a href="${v[1]}"${ext(v[1])}>${esc(v[0])}</a></li>`).join('')}</ul>` : ''}
      <div class="links">${r.a.map(a => `<a href="${esc(a[1])}"${ext(a[1])}>${esc(a[0])}</a>`).join('')}</div></article>`;
  };
  const draw = () => {
    let n = 0;
    $('#list').innerHTML = groups.map(g => {
      const rs = g.r.filter(r => lv === 'all' || r.lv.includes(lv)); n += rs.length;
      return rs.length ? `<section style="--c:var(${g.c})"><div class="sh"><h2>${esc(g.t)}</h2><p>${esc(g.s)}</p></div><div class="grid">${rs.map(card).join('')}</div></section>` : '';
    }).join('');
    $('#empty').hidden = n > 0;
  };
  const target = location.hash.slice(1);
  if (target) lv = 'all';                       // посилання з плану завжди показує картку
  const have = new Set(groups.flatMap(g => g.r.flatMap(r => r.lv)));
  if (!have.has(lv)) lv = 'all';
  chips(box, [['all', 'Усі'], ...['B1', 'B2', 'B2+'].filter(l => have.has(l)).map(l => [l, l])], lv, v => { lv = v; store.set('lv', v); draw(); }, 'Рівень');
  draw();
  if (target) { const el = document.getElementById(target); if (el) { history.scrollRestoration = 'manual'; el.style.borderColor = 'var(--c-umgebung)';
    const go = () => el.scrollIntoView({ block: 'center', behavior: 'instant' }); go(); addEventListener('load', () => setTimeout(go, 0)); } }
  addEventListener('hashchange', () => location.reload());   // картка могла бути схована фільтром
  $('#list').addEventListener('click', e => {
    const b = e.target.closest('.pin'); if (!b) return;
    let p = store.get('pins', []); const on = !p.includes(b.dataset.id);
    p = on ? [...p, b.dataset.id] : p.filter(x => x !== b.dataset.id); store.set('pins', p);
    b.setAttribute('aria-pressed', on); b.textContent = on ? '★' : '☆';
  });
}

/* ---------- мій день ---------- */
if (page === 'index') {
  const D = ['Понеділок', 'Вівторок', 'Середа', 'Четвер', 'П’ятниця', 'Субота', 'Неділя'], K = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const S = ['Ранок', 'У дорозі', 'Перерва', 'Вечір'];
  const now = new Date(), today = (now.getDay() + 6) % 7;
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dateOf = i => { const d = new Date(now); d.setDate(d.getDate() - today + i); return d; };
  let mins = store.get('mins', 30), day = today;
  const lvl = () => ({ 15: 1, 30: 2, 60: 3 }[mins] || 2);
  const log = () => store.get('log', {});
  const minutesDone = k => { const l = log()[k]; return l ? Object.values(l).reduce((a, b) => a + b, 0) : 0; };

  const draw = () => {
    const d = dateOf(day), k = key(d), done = log()[k] || {}, future = day > today;
    $('#dayTitle').textContent = day === today ? `Сьогодні, ${D[day].toLowerCase()}` : D[day];
    $('#days').innerHTML = K.map((x, i) => `<button type="button" class="day${i === today ? ' today' : ''}" data-i="${i}" aria-pressed="${i === day}" aria-label="${D[i]}: ${WEEK[i].n}"><b>${x}</b><span>${esc(WEEK[i].n)}</span></button>`).join('');
    const ts = WEEK[day].t.map((t, i) => ({ ...t, i })).filter(t => t.x <= lvl());
    $('#slots').innerHTML = S.map((s, si) => {
      const mine = ts.filter(t => t.s === si);
      return `<div class="slot${mine.length ? '' : ' none'}"><h3>${s}</h3>${mine.map(t => `<div class="task${done[t.i] ? ' done' : ''}"><input type="checkbox" id="t${t.i}" data-i="${t.i}" data-m="${t.m}" ${done[t.i] ? 'checked' : ''} ${future ? 'disabled' : ''} aria-label="Зроблено: ${esc(t.t[0])}">
        <div><a href="${t.t[1]}">${esc(t.t[0])}</a> <i>${t.m} хв</i><small>${esc(t.t[2])}</small></div></div>`).join('') || '<p class="rest">Вільно</p>'}</div>`;
    }).join('');
    const plan = ts.reduce((a, t) => a + t.m, 0), got = ts.reduce((a, t) => a + (done[t.i] ? t.m : 0), 0);
    $('#sum').textContent = future ? `План: ${plan} хв. Відмітити можна в цей день.` : `Зроблено ${got} з ${plan} хв`;
    let html = '', n = 0;
    for (let i = 13; i >= 0; i--) { const x = new Date(now); x.setDate(x.getDate() - i); const m = minutesDone(key(x)); if (m) n++; html += `<i class="${m >= 15 ? 'on' : m ? 'half' : ''}" title="${x.getDate()}.${x.getMonth() + 1}: ${m} хв"></i>`; }
    $('#dots').innerHTML = html; $('#dots').setAttribute('aria-label', `Активних днів за два тижні: ${n}`);
    $('#streak').textContent = n ? `Днів з німецькою за два тижні: ${n}` : 'Тут з’являться ваші останні два тижні';
  };
  chips($('#mins'), [[15, '15 хв'], [30, '30 хв'], [60, '60 хв']], mins, v => { mins = v; store.set('mins', v); draw(); });
  $('#days').addEventListener('click', e => { const b = e.target.closest('.day'); if (b) { day = +b.dataset.i; draw(); $(`#days [data-i="${day}"]`).focus(); } });
  $('#slots').addEventListener('change', e => {
    const c = e.target; if (!c.dataset.i) return;
    const l = log(), k = key(dateOf(day)); l[k] = l[k] || {};
    if (c.checked) l[k][c.dataset.i] = +c.dataset.m; else delete l[k][c.dataset.i];
    if (!Object.keys(l[k]).length) delete l[k];
    store.set('log', l); draw(); const again = document.getElementById(c.id); if (again) again.focus();
  });
  draw();

  const all = {}; Object.entries(CATALOG).forEach(([p, gs]) => gs.forEach(g => g.r.forEach(r => all[r.id] = [p, r.n])));
  const pins = store.get('pins', []).filter(i => all[i]);
  $('#pinList').innerHTML = pins.length ? pins.map(i => `<a href="${all[i][0]}.html#${i}">${esc(all[i][1])}</a>`).join('') : '<p class="empty" style="margin:0">Поки порожньо. Відкрийте <a href="youtube.html">YouTube</a> чи <a href="podcasts.html">подкасти</a> й натисніть ☆ на двох-трьох картках.</p>';

  $('#pages').innerHTML = PAGES.slice(1).map(([f, t, d]) => `<a class="res" style="text-decoration:none" href="${f}"><h3>${esc(t)}</h3><p class="how">${esc(d)}</p></a>`).join('');
  checklist($('#setup'), SETUP, 'setup');

  const list = () => store.get('phrases', []);
  const drawPh = () => { $('#phList').innerHTML = list().map((p, i) => `<li><b lang="de">${esc(p[0])}</b><span>${esc(p[1])}</span><button data-i="${i}" aria-label="Видалити ${esc(p[0])}">✕</button></li>`).join(''); };
  $('#phForm').addEventListener('submit', e => { e.preventDefault(); const a = $('#phDe').value.trim(), b = $('#phTr').value.trim(); if (!a) return;
    store.set('phrases', [...list(), [a, b]]); e.target.reset(); $('#phDe').focus(); $('#phMsg').textContent = ''; drawPh(); });
  $('#phList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { store.set('phrases', list().filter((_, i) => i !== +b.dataset.i)); drawPh(); } });
  // формат імпорту /vocab: слово/переклад/синоніми/пояснення/тема; скісна риска всередині поля ламає рядок
  const clean = s => s.replace(/\s*\/\s*/g, ', ').replace(/^#+\s*/, '');
  $('#phCopy').addEventListener('click', async () => { const l = list(); if (!l.length) { $('#phMsg').textContent = 'Список порожній'; return; }
    $('#phMsg').textContent = await copy(l.map(p => `${clean(p[0])}/${clean(p[1])}///Alltag`).join('\n')) ? `Скопійовано рядків: ${l.length}` : 'Браузер не дозволив копіювання'; });
  $('#phClear').addEventListener('click', () => { if (list().length && confirm('Очистити список фраз?')) { store.set('phrases', []); drawPh(); $('#phMsg').textContent = ''; } });
  drawPh();
}
function checklist(ul, items, k) {
  const st = store.get(k, {});
  ul.innerHTML = items.map((x, i) => { const [a, b] = Array.isArray(x) ? x : [x, '']; return `<li><label><input type="checkbox" data-i="${i}" ${st[i] ? 'checked' : ''}><span>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span></label></li>`; }).join('');
  ul.addEventListener('change', e => { st[e.target.dataset.i] = e.target.checked; store.set(k, st); });
}

/* ---------- говорити й писати ---------- */
if (page === 'sprechen-schreiben') {
  const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  const pick = (arr, old) => { let x; do { x = arr[Math.floor(Math.random() * arr.length)]; } while (arr.length > 1 && x === old); return x; };
  const timer = (el, onTick) => { let id = null; return { stop(){ clearInterval(id); id = null; }, on(){ return id !== null; },
    run(sec, end){ clearInterval(id); const till = Date.now() + sec * 1000; el.textContent = fmt(sec);
      id = setInterval(() => { const left = Math.max(0, Math.ceil((till - Date.now()) / 1000)); el.textContent = fmt(left); if (!left) { clearInterval(id); id = null; end(); } }, 250); } }; };

  let sl = 'B1', sq = ''; const st = timer($('#spClock'));
  const reset = () => { st.stop(); $('#spClock').textContent = '2:00'; $('#spGo').textContent = 'Почати'; $('#spPhase').textContent = ''; };
  const nextS = () => { sq = pick(TALK[sl], sq); $('#spQ').textContent = sq; reset(); };
  chips($('#spLv'), [['B1', 'B1'], ['B2', 'B2']], sl, v => { sl = v; nextS(); });
  $('#spNext').onclick = nextS;
  $('#spGo').onclick = () => { if (st.on()) return reset(); $('#spGo').textContent = 'Зупинити'; $('#spPhase').textContent = 'Говоріть ЗА (dafür)';
    st.run(120, () => { $('#spPhase').textContent = 'Тепер ПРОТИ (dagegen)'; st.run(120, () => { $('#spGo').textContent = 'Почати'; $('#spPhase').textContent = 'Готово. Яка сторона вийшла переконливішою?'; }); }); };
  nextS();
  $('#frame').innerHTML = FRAME.map(f => `<tr><td lang="de">${esc(f[0])}</td><td class="ex" lang="de">${esc(f[1])}</td><td class="note">${esc(f[2])}</td></tr>`).join('');

  let wl = 'B1', wq = ''; const wt = timer($('#wrClock')), ta = $('#wrText');
  const saved = store.get('draft', null);
  const count = () => { const n = (ta.value.match(/[\p{L}\d]+(?:[-’'][\p{L}\d]+)*/gu) || []).length; $('#wrCount').textContent = `Слів: ${n}`; };
  const save = () => store.set('draft', { l: wl, q: wq, x: ta.value });
  const resetW = () => { wt.stop(); $('#wrClock').textContent = '10:00'; $('#wrGo').textContent = 'Запустити таймер'; };
  const nextW = () => { wq = pick(WRITE[wl], wq); $('#wrQ').textContent = wq; resetW(); save(); };
  if (saved) { wl = saved.l; ta.value = saved.x; }
  chips($('#wrLv'), [['B1', 'B1'], ['B2', 'B2']], wl, v => { wl = v; nextW(); });
  if (saved && saved.q) { wq = saved.q; $('#wrQ').textContent = wq; } else nextW();
  $('#wrNext').onclick = nextW;
  $('#wrGo').onclick = () => { if (wt.on()) return resetW(); $('#wrGo').textContent = 'Зупинити'; ta.focus(); $('#wrMsg').textContent = '';
    wt.run(600, () => { $('#wrGo').textContent = 'Запустити таймер'; $('#wrMsg').textContent = 'Час вийшов. Перевірку залиште на завтра.'; }); };
  ta.addEventListener('input', () => { count(); save(); }); count();
  $('#wrCopy').onclick = async () => { $('#wrMsg').textContent = await copy(wq + '\n\n' + ta.value) ? 'Скопійовано разом із завданням' : 'Браузер не дозволив копіювання'; };
  checklist($('#wrChecks'), WCHECK, 'wcheck');
}

/* ---------- жива мова ---------- */
if (page === 'alltagsdeutsch') {
  $('#tables').innerHTML = TABLES.map(t => `<section><div class="sh"><h2>${esc(t.t)}</h2><p>${esc(t.s)}</p></div><div class="panel scroll"><table class="t"><thead><tr>${t.h.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${t.r.map(r => `<tr>${r.map((c, i) => `<td class="${i === t.sec ? 'sec' : i === 2 ? 'ex' : ''}"${i === 0 ? ' lang="de"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`).join('');
  $('#hideBtn').onclick = e => { const on = document.body.classList.toggle('hide'); e.currentTarget.setAttribute('aria-pressed', on); document.querySelectorAll('.sec.open').forEach(x => x.classList.remove('open')); };
  $('#tables').addEventListener('click', e => { const c = e.target.closest('.sec'); if (c && document.body.classList.contains('hide')) c.classList.toggle('open'); });
}
if (location.hash && !CATALOG[page]) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView({ behavior: 'instant' }); }
})();
