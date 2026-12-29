// /login               -> вхід
// /login?mode=register -> реєстрація
import { useEffect, useState } from 'react';
import SiteShell from '../components/SiteShell';
import s from '../styles/site.module.css';

const ERRORS = {
  google: 'Не вдалося увійти через Google. Спробуйте ще раз або скористайтеся поштою.',
  google_cancel: 'Вхід через Google скасовано.',
  google_off: 'Вхід через Google ще не налаштовано. Скористайтеся поштою.',
};

function nextPath() {
  const next = new URLSearchParams(window.location.search).get('next') || '';
  return /^\/(?!\/)[A-Za-z0-9_\-/.]*$/.test(next) ? next : '/topic.html';
}

export default function Login() {
  const [mode, setMode] = useState('login');
  const [google, setGoogle] = useState(false);
  const [device, setDevice] = useState('');
  const [moveProgress, setMoveProgress] = useState(true);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'register') setMode('register');
    setNotice(ERRORS[params.get('error')] || '');
    try {
      const id = localStorage.getItem('vocab:deviceId') || '';
      if (/^[A-Za-z0-9_-]{3,64}$/.test(id)) setDevice(id);
    } catch { /* сховище недоступне */ }
    fetch('/api/auth/me').then((r) => r.json()).then((d) => {
      if (d.user) window.location.replace(nextPath());
      setGoogle(!!d.google);
    }).catch(() => {});
  }, []);

  const register = mode === 'register';
  const deviceId = register && device && moveProgress ? device : '';

  function switchMode() {
    const next = register ? 'login' : 'register';
    setMode(next);
    setError(null);
    setNotice('');
    const url = new URL(window.location.href);
    url.searchParams.delete('error');
    if (next === 'register') url.searchParams.set('mode', 'register');
    else url.searchParams.delete('mode');
    window.history.replaceState(null, '', url);
  }

  function withGoogle() {
    const q = new URLSearchParams({ next: nextPath() });
    if (deviceId) q.set('device', deviceId);
    window.location.href = `/api/auth/google?${q}`;
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth/${register ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(register ? { ...form, deviceId } : { email: form.email, password: form.password }),
      });
      const data = await res.json();
      if (res.ok) {
        window.location.href = nextPath();
        return;
      }
      setError({ text: data.error, field: data.field });
    } catch {
      setError({ text: 'Немає зв’язку із сервером. Перевірте інтернет і спробуйте ще раз.' });
    }
    setBusy(false);
  }

  const bind = (field) => ({
    id: field,
    name: field,
    value: form[field],
    onChange: (e) => setForm({ ...form, [field]: e.target.value }),
    'aria-invalid': error?.field === field ? 'true' : undefined,
    'aria-describedby': error?.field === field ? 'form-error' : undefined,
  });

  return (
    <SiteShell title={register ? 'Реєстрація · Deutsch B2 Beruf' : 'Вхід · Deutsch B2 Beruf'} nav={<a href="/vocab">Словник</a>}>
      <main className={s.auth}>
        <h1>{register ? 'Створити акаунт' : 'Увійти'}</h1>
        <p className={s.lead}>
          {register
            ? 'Акаунт відкриває завдання й зберігає ваш прогрес у них та у словнику.'
            : 'Завдання й ваш прогрес доступні після входу.'}
        </p>
        {notice && <p className={s.notice} role="alert">{notice}</p>}

        {register && device && (
          <label className={s.check}>
            <input type="checkbox" checked={moveProgress} onChange={(e) => setMoveProgress(e.target.checked)} />
            <span>Перенести в акаунт мій прогрес словника з цього браузера</span>
          </label>
        )}

        {google && (
          <>
            <button type="button" className={`${s.secondary} ${s.google}`} onClick={withGoogle}>
              {register ? 'Зареєструватися через Google' : 'Увійти через Google'}
            </button>
            <div className={s.or}>або поштою</div>
          </>
        )}

        <form className={s.form} onSubmit={submit}>
          {register && (
            <div className={s.field}>
              <label htmlFor="name">Ім’я (необов’язково)</label>
              <input type="text" autoComplete="name" maxLength={60} {...bind('name')} />
            </div>
          )}
          <div className={s.field}>
            <label htmlFor="email">Пошта</label>
            <input type="email" autoComplete="email" inputMode="email" required maxLength={254} {...bind('email')} />
          </div>
          <div className={s.field}>
            <label htmlFor="password">Пароль</label>
            <div className={s.pass}>
              <input
                type={showPass ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                required
                minLength={register ? 8 : undefined}
                maxLength={200}
                {...bind('password')}
              />
              <button type="button" onClick={() => setShowPass(!showPass)}>{showPass ? 'Сховати' : 'Показати'}</button>
            </div>
            {register && <span className={s.hint}>Щонайменше 8 символів</span>}
          </div>
          {error && <p id="form-error" className={s.error} role="alert">{error.text}</p>}
          <button type="submit" className={s.primary} disabled={busy}>
            {busy ? 'Зачекайте…' : register ? 'Створити акаунт' : 'Увійти'}
          </button>
          {register && (
            <p className={s.hint} style={{ margin: 0 }}>
              Адміністратор сайту бачить ваше ім’я, пошту, відкриті сторінки та приблизний час занять.
            </p>
          )}
        </form>

        <p className={s.switch}>
          {register ? 'Вже маєте акаунт? ' : 'Ще не маєте акаунта? '}
          <button type="button" onClick={switchMode}>{register ? 'Увійти' : 'Створити акаунт'}</button>
        </p>
      </main>
    </SiteShell>
  );
}
