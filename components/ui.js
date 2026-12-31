/*
 * Building blocks shared by every page: headers, section landing pages, and
 * the lab (visualization) pages, which use LabPage, VizSection and LAB_UI.
 * Colors are the Tailwind names set in components/theme.js.
 *
 * Load order: navbar.js → ui.js → page/visualization scripts → footer.js
 */

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Spread on links that leave the site.
const OUTSIDE = { target: '_blank', rel: 'noopener noreferrer' };

const TEXT_LINK = 'font-semibold underline decoration-ghost decoration-2 underline-offset-4 hover:decoration-ink';

// Renders a page into #root once the web font is in, because canvases draw
// their labels once and would otherwise keep the fallback font. Doesn't wait
// longer than a second and a half.
function renderPage(page) {
  const font = document.fonts.load('500 12px Archivo').catch(() => {});
  const giveUp = new Promise(resolve => setTimeout(resolve, 1500));
  Promise.race([font, giveUp]).then(() => {
    ReactDOM.createRoot(document.getElementById('root')).render(page);
  });
}

/* ---------- headings ---------- */

function SectionTitle({ children }) {
  return <h2 className="wide text-balance text-4xl font-extrabold tracking-[-0.02em] sm:text-6xl">{children}</h2>;
}

/*
 * <PageHeader title description [parent]>
 *   parent: the href of the lab this page belongs to ('/quantum/'); shows a
 *           link back to it above the title
 * Children go under the description: links, or anything the page opens with.
 */
function PageHeader({ title, description, parent, children }) {
  const lab = parent && SITE.labs.find(l => l.href === parent);
  return (
    <header className="bg-pad">
      <div className="mx-auto max-w-6xl px-4 pb-14 pt-14 sm:px-6 sm:pb-20 sm:pt-20">
        {lab && <a href={lab.href} className={TEXT_LINK + ' mb-4 inline-block'}>{lab.label}</a>}
        <h1 className="wide max-w-[60rem] text-balance text-4xl font-extrabold leading-[1.05] tracking-[-0.02em] sm:text-6xl sm:leading-[1.02]">{title}</h1>
        {description && <div className="mt-6 max-w-[42rem] text-pretty text-lg leading-relaxed">{description}</div>}
        {children}
      </div>
    </header>
  );
}

/* ---------- section landing page ---------- */

/*
 * <SectionPage title description items />
 *   items: [{ href, title, description, image, alt }]
 *     image: a real frame from that page, 1.83:1, in /images/
 */
function SectionPage({ title, description, items }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <main className="mx-auto grid max-w-6xl gap-14 px-4 pb-28 pt-14 sm:gap-20 sm:px-6 sm:pt-20">
        {items.map(item => (
          <a key={item.href} href={item.href} className="group grid gap-x-8 gap-y-4 md:grid-cols-12">
            <img src={item.image} alt={item.alt} className="aspect-[1.83] w-full rounded object-cover md:col-span-7" />
            <div className="md:col-span-5">
              <h2 className="wide text-2xl font-bold tracking-[-0.01em] decoration-2 underline-offset-4 group-hover:underline sm:text-3xl">{item.title}</h2>
              <p className="mt-3 max-w-[34rem] text-pretty leading-relaxed text-moss">{item.description}</p>
            </div>
          </a>
        ))}
      </main>
    </>
  );
}

/* ---------- lab pages (the visualization pages) ---------- */

/*
 * Shared class vocabulary for the insides of visualizations, so every lab
 * looks like one site. Use these strings instead of ad-hoc styling:
 *   className: LAB_UI.btn            (JSX: className={LAB_UI.btn})
 *   className: LAB_UI.panel + ' flex-1'
 * Layout (flex/grid/gap/width) is still written per component; these cover
 * surfaces, text and controls. None of them carry outer margins. For numbers
 * that change in place, add `tabular-nums` so they don't jitter.
 */
const LAB_UI = {
  // Text
  title: 'wide text-balance text-2xl font-bold leading-tight tracking-[-0.01em] sm:text-3xl', // a visualization's h2
  lead: 'mt-3 max-w-[44rem] text-pretty leading-relaxed text-moss',          // the paragraph under it
  heading: 'font-semibold',                                                  // h3 beside or under a figure
  label: 'text-sm font-semibold',                                            // name of a figure or list
  labelOnDark: 'text-sm text-pad',                                           // the same, inside a dark panel
  caption: 'text-[13px] leading-relaxed text-moss',                          // helper/footnote text
  link: TEXT_LINK,
  // Surfaces
  stage: 'pt-2',                                                             // main interactive area: open on the page, no box
  panel: 'rounded bg-mist p-5',                                              // a block of readouts or notes
  inset: 'rounded bg-mist px-4 py-3',                                        // a smaller one: formulas, key results
  dark: 'rounded bg-deep p-3 sm:p-4',                                        // dark figure panels
  code: 'rounded bg-white px-3 py-2 text-[15px] tabular-nums',               // a formula inside a panel
  // Controls
  btn: 'inline-flex items-center justify-center rounded bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-black disabled:pointer-events-none disabled:opacity-40',
  btnSecondary: 'inline-flex items-center justify-center rounded bg-pad px-4 py-2 text-sm font-semibold hover:bg-ghost disabled:pointer-events-none disabled:opacity-40',
  segment: 'inline-flex flex-wrap gap-1',                                    // wrapper for a button group / toggle
  segmentItem: 'rounded px-2.5 py-1 text-sm hover:bg-pad',
  segmentItemActive: 'rounded bg-ink px-2.5 py-1 text-sm text-white',
  field: 'flex flex-col gap-1.5',                                            // wraps a label + control
  fieldLabel: 'flex items-center justify-between gap-3 text-sm',
  value: 'tabular-nums',                                                     // live numeric value next to a label
  range: 'w-full cursor-pointer accent-ink',                                 // <input type="range">
  select: 'rounded border border-ghost bg-white px-2.5 py-1.5 text-sm',
  check: 'h-4 w-4 accent-ink',
  // Readouts
  stat: 'border-t-2 border-pad pt-2',
  statLabel: 'text-[13px] text-moss',
  statValue: 'mt-0.5 text-lg font-semibold tabular-nums',
};

/*
 * <LabPage title description [parent]>: a PageHeader (see above for the props)
 * followed by the page's <VizSection>s.
 */
function LabPage({ children, ...header }) {
  return (
    <>
      <PageHeader {...header} />
      <main className="mx-auto max-w-6xl px-4 pb-28 sm:px-6">{children}</main>
    </>
  );
}

// One visualization on a lab page.
function VizSection({ children }) {
  return <section className="pt-20 first:pt-12 sm:pt-28 sm:first:pt-16">{children}</section>;
}
