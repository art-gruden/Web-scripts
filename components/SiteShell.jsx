// Спільна рамка індексу та сторінки входу; кольори й шрифти ті самі, що в public/topic.html
import Head from 'next/head';
import s from '../styles/site.module.css';

export default function SiteShell({ title, description, nav, children }) {
  return (
    <div className={s.page}>
      <Head>
        <title>{title}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {description && <meta name="description" content={description} />}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Literata:opsz,wght@7..72,400;7..72,600&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap"
        />
      </Head>
      <style jsx global>{`
        html, body { margin: 0; background: #f3f5f4; }
        @media (prefers-color-scheme: dark) { html, body { background: #11161d; } }
      `}</style>
      <header className={s.bar}>
        <a className={s.brand} href="/">Deutsch B2 Beruf</a>
        <nav className={s.nav}>{nav}</nav>
      </header>
      {children}
    </div>
  );
}
