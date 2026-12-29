// /admin — користувачі та їхня активність. Навмисно не згадується в жодному меню.
// /admin#setup=<ключ> — перший вхід адміністратора: він сам задає собі пароль.
// Ключ стоїть після #, тому не потрапляє в журнали сервера.
import Head from 'next/head';
import { Fragment, useCallback, useEffect, useState } from 'react';
import SiteShell from '../components/SiteShell';
import s from '../styles/site.module.css';

const EXTRA_TITLES = { 'topic.html': 'Усі завдання', vocab: 'Словник', forum: 'Forumsbeitrag' };
const DAY = 86400000;

function duration(seconds) {
  if (!seconds) return '0 хв';
  if (seconds < 60) return '< 1 хв';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h ? `${h} год ${m} хв` : `${m} хв`;
}

function date(ts, time) {
  if (!ts) return 'ще не було';
  return new Date(ts).toLocaleString('uk-UA', {
    day: '2-digit', month: '2-digit', year: 'numeric', ...(time ? { hour: '2-digit', minute: '2-digit' } : {}),
  });
}

export default function Admin() {
  const [view, setView] = useState('loading'); // loading | setup | denied | error | users
  const [setupKey, setSetupKey] = useState('');
  const [signedIn, setSignedIn] = useState(false);
  const [users, setUsers] = useState([]);
  const [titles, setTitles] = useState(EXTRA_TITLES);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/users');
      if (res.status === 401 || res.status === 403) {
        setSignedIn(res.status === 403);
        const key = new URLSearchParams(window.location.hash.slice(1)).get('setup');
        setSetupKey(key || '');
        setView(key ? 'setup' : 'denied');
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setUsers((await res.json()).users);
      setView('users');
      if (window.location.hash) window.history.replaceState(null, '', '/admin');
      const menu = await (await fetch('/api/menu')).json();
      const map = { ...EXTRA_TITLES };
      menu.sections.forEach((x) => x.items.forEach((i) => { map[i.f] = i.t; }));
      setTitles(map);
    } catch (e) {
      console.error(e);
      setView((v) => (v === 'users' ? v : 'error'));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <SiteShell
      title="Користувачі · Deutsch B2 Beruf"
      nav={view === 'users' && <><a href="/topic.html">Завдання</a><a href="/vocab">Словник</a></>}
    >
      <Head><meta name="robots" content="noindex, nofollow" /></Head>
      {view === 'users' ? <Users users={users} titles={titles} /> : (
        <main className={s.auth}>
          {view === 'loading' && <p className={s.lead}>Завантаження…</p>}
          {view === 'setup' && <Setup setupKey={setupKey} onDone={load} />}
          {view === 'denied' && (
            <>
              <h1>Лише для адміністратора</h1>
              <p className={s.lead}>
                {signedIn ? 'Ваш акаунт не має доступу до цієї сторінки.' : 'Увійдіть в акаунт адміністратора, щоб побачити користувачів.'}
              </p>
              {signedIn
                ? <a className={s.secondary} href="/topic.html">До завдань</a>
                : <a className={s.primary} href="/login?next=/admin">Увійти</a>}
            </>
          )}
          {view === 'error' && (
            <>
              <h1>Дані не завантажились</h1>
              <p className={s.lead}>Перевірте інтернет і спробуйте ще раз.</p>
              <button type="button" className={s.primary} onClick={load}>Спробувати ще раз</button>
            </>
          )}
        </main>
      )}
    </SiteShell>
  );
}

function Setup({ setupKey, onDone }) {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: setupKey, password }),
      });
      if (res.ok) return onDone();
      setError((await res.json()).error);
    } catch {
      setError('Немає зв’язку із сервером. Спробуйте ще раз.');
    }
    setBusy(false);
  }

  return (
    <>
      <h1>Перший вхід адміністратора</h1>
      <p className={s.lead}>Задайте пароль. Після цього посилання перестане діяти, а входити ви будете поштою та цим паролем.</p>
      <form className={s.form} onSubmit={submit}>
        <div className={s.field}>
          <label htmlFor="email">Пошта</label>
          <input id="email" type="email" autoComplete="username" value="artgruden@ukr.net" readOnly />
        </div>
        <div className={s.field}>
          <label htmlFor="password">Новий пароль</label>
          <div className={s.pass}>
            <input
              id="password" type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={8} maxLength={200}
              value={password} onChange={(e) => setPassword(e.target.value)}
            />
            <button type="button" onClick={() => setShow(!show)}>{show ? 'Сховати' : 'Показати'}</button>
          </div>
          <span className={s.hint}>Щонайменше 8 символів</span>
        </div>
        {error && <p className={s.error} role="alert">{error}</p>}
        <button type="submit" className={s.primary} disabled={busy}>{busy ? 'Зачекайте…' : 'Зберегти пароль і увійти'}</button>
      </form>
      <p className={s.switch}>Пароль уже задано? <a href="/login?next=/admin" style={{ color: 'var(--accent)' }}>Увійти</a></p>
    </>
  );
}

function Users({ users, titles }) {
  const [open, setOpen] = useState('');
  const week = users.filter((u) => u.lastSeen > Date.now() - 7 * DAY).length;
  const seconds = users.reduce((n, u) => n + u.seconds, 0);

  return (
    <main className={`${s.main} ${s.admin}`}>
      <h1>Користувачі</h1>
      <p className={s.totals}>Усього: {users.length}. Активні за 7 днів: {week}. Разом на сайті: {duration(seconds)}.</p>
      <div className={s.scroll}>
        <table className={s.table}>
          <thead>
            <tr>
              <th>Користувач</th><th>Остання активність</th><th className={s.num}>Відкрито сторінок</th>
              <th className={s.num}>Час на сайті</th><th className={s.num}>Готово</th><th className={s.num}>Вивчено слів</th><th>Реєстрація</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <Fragment key={u.id}>
                <tr>
                  <td>
                    <button type="button" className={s.who} aria-expanded={open === u.id} onClick={() => setOpen(open === u.id ? '' : u.id)}>
                      <b>{u.name}</b><span>{u.email}{u.google ? ' · Google' : ''}{u.admin ? ' · адміністратор' : ''}</span>
                    </button>
                  </td>
                  <td className={s.date}>{date(u.lastSeen, true)}</td>
                  <td className={s.num}>{u.opens}</td>
                  <td className={s.num}>{duration(u.seconds)}</td>
                  <td className={s.num}>{u.done}</td>
                  <td className={s.num}>{u.wordsKnown}</td>
                  <td className={s.date}>{date(u.createdAt)}</td>
                </tr>
                {open === u.id && (
                  <tr className={s.pages}>
                    <td colSpan={7}>
                      {u.pages.length === 0 ? 'Ще не відкривав жодної сторінки.' : (
                        <table>
                          <thead><tr><th>Сторінка</th><th>Востаннє</th><th className={s.num}>Відкрито</th><th className={s.num}>Час</th><th>Готово</th></tr></thead>
                          <tbody>
                            {u.pages.map((p) => (
                              <tr key={p.file}>
                                <td title={p.file}>{titles[p.file] || p.file}</td>
                                <td className={s.date}>{p.last ? date(p.last, true) : ''}</td>
                                <td className={s.num}>{p.opens}</td>
                                <td className={s.num}>{duration(p.seconds)}</td>
                                <td>{p.done ? date(p.done) : ''}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
      <p className={s.hint} style={{ marginTop: 14 }}>
        Натисніть на ім’я, щоб побачити сторінки. Час приблизний: рахується, поки вкладка відкрита на екрані й людина щось робить або слухає аудіо.
      </p>
    </main>
  );
}
