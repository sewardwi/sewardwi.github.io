/*
 * Shared site footer, rendered into <footer id="footer"> on every page.
 * Must load after components/navbar.js: it reuses window.SITE (links, theme
 * detection, brand mark). Add data-flush to the mount to drop the top margin
 * (used on base pages whose last section already ends with padding).
 */
(() => {
  const mount = document.getElementById('footer');
  const S = window.SITE;
  if (!mount || !S) return;

  const theme = S.themeFor(mount);
  const T = {
    light: {
      wrap: 'border-zinc-900/[0.07] bg-white',
      heading: 'text-zinc-900',
      link: 'text-zinc-500 hover:text-zinc-900',
      text: 'text-zinc-500',
      muted: 'text-zinc-400',
      rule: 'border-zinc-900/[0.06]',
    },
    dark: {
      wrap: 'border-white/[0.08] bg-[#0a0a14]',
      heading: 'text-zinc-100',
      link: 'text-zinc-400 hover:text-white',
      text: 'text-zinc-400',
      muted: 'text-zinc-500',
      rule: 'border-white/[0.06]',
    },
  }[theme];

  function Column({ title, items }) {
    return (
      <div>
        <p className={`text-[13px] font-medium ${T.heading}`}>{title}</p>
        <ul className="mt-3.5 space-y-2.5">
          {items.map(item => (
            <li key={item.href}>
              <a href={item.href}
                {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className={`text-[13px] transition-colors ${T.link}`}>
                {item.label}{item.external && <span aria-hidden="true"> ↗</span>}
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    return (
      <div className={`border-t ${T.wrap}`} style={{ fontFamily: S.fontStack }}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-[1.5fr_1fr_1fr_auto] md:gap-x-12">
            <div className="col-span-2 max-w-xs md:col-span-1">
              <a href="/" className={`inline-flex items-center gap-2.5 ${T.heading}`}>
                <S.BrandMark size={24} theme={theme} />
                <span className="text-[15px] font-semibold tracking-tight">{S.name}</span>
              </a>
              <p className={`mt-4 text-[13px] leading-relaxed ${T.text}`}>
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
          <div className={`flex flex-col gap-2 border-t py-6 text-[12.5px] sm:flex-row sm:items-center sm:justify-between ${T.rule} ${T.muted}`}>
            <p>© {new Date().getFullYear()} {S.name}</p>
            <a href="#" onClick={toTop} className={`transition-colors ${T.link}`}>Back to top ↑</a>
          </div>
        </div>
      </div>
    );
  }

  if (!mount.hasAttribute('data-flush')) mount.style.marginTop = '4rem';
  ReactDOM.createRoot(mount).render(<Footer />);
})();
