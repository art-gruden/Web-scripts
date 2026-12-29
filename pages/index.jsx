// pages/index.jsx
//
//   /             -> індекс: коротко про матеріали, словник, реєстрація
//   /?topic       -> /topic.html (після входу)
//   /?list        -> список усіх файлів у public
//
// Розділи беруться з public/topic.html під час збірки, тож цифри й назви
// оновлюються самі, коли там з'являються нові матеріали.
import fs from 'fs';
import path from 'path';
import { useEffect, useState } from 'react';
import SiteShell from '../components/SiteShell';
import s from '../styles/site.module.css';

const COLOR = {
  umgebung: '--c-umgebung', pruefung: '--c-lesen', lesen: '--c-lesen', hoeren: '--c-hoeren',
  sprachbausteine: '--c-schreiben', sprechen: '--c-sprechen', grammatik: '--c-gramm', wortschatz: '--c-schreiben',
};

export default function Home({ files, sections, total }) {
  const [showList, setShowList] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('topic')) {
      window.location.replace('/topic.html');
      return;
    }
    if (params.has('list')) {
      setShowList(true);
      return;
    }
    fetch('/api/auth/me').then((r) => r.json()).then((d) => setUser(d.user || null)).catch(() => {});
  }, []);

  if (showList) return <FileList files={files} />;

  return (
    <SiteShell
      title="Deutsch B2 Beruf: тренажери та словник"
      description="Матеріали для підготовки до Deutsch-Test für den Beruf B2: тести, тренажери з граматики, аудіювання, усний іспит і словник з повтореннями."
      nav={(
        <>
          <a href="/vocab">Словник</a>
          {user ? <a href="/topic.html">Завдання</a> : <a href="/login">Увійти</a>}
        </>
      )}
    >
      <main className={s.main}>
        <div className={s.hero}>
          <h1>Німецька B2 для роботи: підготовка до іспиту DTB</h1>
          <p>
            {total} матеріалів до Deutsch-Test für den Beruf B2: повні пробні тести, тренажери
            за частинами іспиту, граматика та усна частина. Пояснення українською, завдання німецькою.
            З акаунтом видно, що ви вже пройшли, на будь-якому пристрої.
          </p>
          <div className={s.actions}>
            {user ? (
              <a className={s.primary} href="/topic.html">Перейти до завдань</a>
            ) : (
              <a className={s.primary} href="/login?mode=register">Створити акаунт</a>
            )}
            <a className={s.secondary} href="/vocab">Відкрити словник</a>
          </div>
        </div>

        <section className={s.inside}>
          <h2>Матеріали</h2>
          <ul className={s.toc}>
            {sections.map((x) => (
              <li key={x.id} style={{ '--c': `var(${COLOR[x.id] || '--c-gramm'})` }}>
                <b>{x.title}</b>
                <span>{x.sub}</span>
                <i title="Кількість матеріалів">{x.count}</i>
              </li>
            ))}
          </ul>
        </section>

        <section className={s.vocab}>
          <div>
            <h2>Словник B1+ / B2</h2>
            <p>
              Картки з перекладом, синонімами й поясненням німецькою. Програма сама визначає,
              коли показати слово знову. Працює і без реєстрації; з акаунтом прогрес спільний для всіх пристроїв.
            </p>
          </div>
          <a className={s.secondary} href="/vocab">Відкрити словник</a>
        </section>
      </main>
    </SiteShell>
  );
}

function FileList({ files }) {
  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Список файлів</h1>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {files.map((file) => (
          <li key={file} style={{ margin: '0.5rem 0' }}>
            {/* Для JSX прибираємо розширення, HTML залишаємо як є */}
            <a href={'/' + file.replace(/\.jsx$/, '')} target="_blank" rel="noopener noreferrer">{file}</a>
            <span style={{ marginLeft: '1rem', color: '#666' }}>
              ({file.endsWith('.html') ? 'сторінка' : 'інтерактивна сторінка'})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function getStaticProps() {
  const publicDir = path.join(process.cwd(), 'public');
  const files = fs.readdirSync(publicDir).filter((file) => /\.(html|jsx)$/i.test(file));

  const html = fs.readFileSync(path.join(publicDir, 'topic.html'), 'utf8');
  const json = html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
  const sections = JSON.parse(json[1]).sections.map(({ id, title, sub, items }) => ({
    id, title, sub, count: items.length,
  }));

  return { props: { files, sections, total: sections.reduce((n, x) => n + x.count, 0) } };
}
