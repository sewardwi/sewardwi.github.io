/*
 * Shared site footer, rendered into <footer id="footer"> on every page.
 * Must load after components/navbar.js: it reads its links from window.SITE.
 */
(() => {
  const mount = document.getElementById('footer');
  const S = window.SITE;
  if (!mount || !S) return;

  const LINK = 'underline-offset-4 hover:underline';

  function Column({ title, items }) {
    return (
      <div>
        <p className="text-sm font-bold">{title}</p>
        <ul className="mt-3 space-y-2">
          {items.map(item => (
            <li key={item.href}>
              <a href={item.href}
                {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className={`text-sm ${LINK}`}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  function Footer() {
    const toTop = (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0 }); // smooth, or not, as set in base.css
    };
    return (
      <div className="bg-pad">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-14 sm:px-6">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-[1.5fr_1fr_1fr_auto] md:gap-x-12">
            <div className="col-span-2 max-w-xs md:col-span-1">
              <a href="/" className="text-lg font-bold">{S.name}</a>
              <p className="mt-3 text-pretty text-sm leading-relaxed">
                Interactive simulations and research across quantum computing,
                machine learning, and aerospace.
              </p>
            </div>
            <Column title="Labs" items={S.labs} />
            <Column title="Projects" items={S.projects} />
            <Column title="More" items={[
              { href: S.about, label: 'About' },
              { href: S.github, label: 'GitHub', external: true },
              { href: S.linkedin, label: 'LinkedIn', external: true },
            ]} />
          </div>
          <div className="mt-14 flex flex-wrap justify-between gap-x-6 gap-y-2 text-sm">
            <p>© {new Date().getFullYear()} {S.name}</p>
            <a href="#" onClick={toTop} className={LINK}>Back to top</a>
          </div>
        </div>
      </div>
    );
  }

  ReactDOM.createRoot(mount).render(<Footer />);
})();
