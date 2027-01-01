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

// The one main action on a page. Others beside it are text links.
const BUTTON = 'inline-flex items-center rounded bg-ink px-5 py-2.5 font-semibold text-white hover:bg-black';

// Sliders are filled up to their thumb (see base.css). React sets a slider's
// value attribute whenever it changes, whether a person or the page moved it.
{
  const fill = (el) => el.style.setProperty('--done', `${((el.value - el.min) / ((el.max || 100) - el.min)) * 100}%`);
  const find = (el) => { if (el.querySelectorAll) el.querySelectorAll('input[type="range"]').forEach(fill); };
  new MutationObserver(changes => changes.forEach(c => {
    if (c.type === 'childList') c.addedNodes.forEach(n => (n.type === 'range' ? fill(n) : find(n)));
    else if (c.target.type === 'range') fill(c.target);
  })).observe(document.getElementById('root') || document.body,
    { subtree: true, childList: true, attributes: true, attributeFilter: ['value', 'min', 'max'] });
}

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
  return <h2 className="text-balance text-3xl font-bold tracking-[-0.02em]">{children}</h2>;
}

// A section with its heading on the left and everything else beside it.
function SideSection({ title, note, children }) {
  return (
    <section className="grid gap-x-8 gap-y-8 pt-24 sm:pt-32 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <SectionTitle>{title}</SectionTitle>
        {note && <p className="mt-3 max-w-[34rem] text-pretty text-lg leading-relaxed text-moss">{note}</p>}
      </div>
      <div className="min-w-0 lg:col-span-8">{children}</div>
    </section>
  );
}

/*
 * <PageHeader title description [parent] [aside]>
 *   parent: the href of the lab this page belongs to ('/quantum/'); shows a
 *           link back to it above the title
 *   aside:  goes to the right of the title and description on wide screens,
 *           under them on narrow ones
 * Children go under the description: links, or anything the page opens with.
 */
function PageHeader({ title, description, parent, aside, children }) {
  const lab = parent && SITE.labs.find(l => l.href === parent);
  return (
    <header className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
      {lab && <a href={lab.href} className={TEXT_LINK + ' mb-4 inline-block'}>{lab.label}</a>}
      <div className={aside ? 'grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_28rem] lg:items-end' : undefined}>
        <div>
          <h1 className="max-w-[50rem] text-balance text-[2.1rem] font-bold leading-[1.1] tracking-[-0.02em] [word-spacing:0.04em] sm:text-[2.75rem]">{title}</h1>
          {description && <div className="mt-5 max-w-[38rem] text-pretty text-lg leading-relaxed text-moss">{description}</div>}
        </div>
        {aside}
      </div>
      {children}
    </header>
  );
}

/* ---------- pictures of work ---------- */

// A real frame with its title and a sentence or two under it, all one link.
// `figure` is for a figure from a paper: shown whole on white.
function Work({ item, large, lazy }) {
  return (
    <a href={item.href} className="group block">
      <img src={item.image} alt={item.alt} loading={lazy ? 'lazy' : undefined}
        className={`aspect-[1.83] w-full rounded-picture ${item.figure ? 'border border-ghost bg-white object-contain p-2' : 'object-cover'}`} />
      <h3 className={`mt-4 font-semibold decoration-2 underline-offset-4 group-hover:underline ${large ? 'text-xl' : 'text-lg'}`}>{item.title}</h3>
      <p className="mt-1 max-w-[34rem] text-pretty leading-normal text-moss">{item.description}</p>
    </a>
  );
}

/* ---------- section landing page ---------- */

/*
 * <SectionPage title description items />
 *   items: [{ href, title, description, image, alt }]
 *     image: a real frame from that page, 1.83:1, in /images/
 */
function SectionPage({ title, description, items }) {
  const pair = items.length % 3 !== 0; // rows of two large ones, or of three
  return (
    <>
      <PageHeader title={title} description={description} />
      <main className="mx-auto max-w-6xl px-4 pb-24 pt-12 sm:px-6 sm:pb-32">
        <h2 className="sr-only">Pages</h2>
        <div className={`grid gap-x-8 gap-y-12 ${pair ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
          {items.map(item => <Work key={item.href} item={item} large={pair} />)}
        </div>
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
  title: 'text-balance text-2xl font-bold leading-tight tracking-[-0.02em] sm:text-3xl', // a visualization's h2
  lead: 'mt-3 max-w-[34rem] text-pretty leading-relaxed text-moss',          // the paragraph under it
  heading: 'font-semibold',                                                  // h3 beside or under a figure
  label: 'text-sm font-semibold',                                            // name of a figure or list
  labelOnDark: 'text-sm text-pad',                                           // the same, inside a dark panel
  caption: 'max-w-[31rem] text-[13px] leading-relaxed text-moss',            // helper/footnote text
  link: TEXT_LINK,
  // Surfaces
  stage: 'pt-2',                                                             // main interactive area: open on the page, no box
  panel: 'rounded bg-mist p-5',                                              // a block of readouts or notes
  inset: 'rounded bg-mist px-4 py-3',                                        // a smaller one: formulas, key results
  dark: 'rounded-picture bg-deep p-3 sm:p-4',                                // dark figure panels
  note: 'max-w-[35rem] rounded bg-mist px-4 py-3 text-sm leading-relaxed text-moss', // a paragraph under a figure
  code: 'rounded bg-white px-3 py-2 text-[15px] tabular-nums',               // a formula inside a panel
  // Controls
  btn: 'inline-flex items-center justify-center rounded bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-black disabled:pointer-events-none disabled:opacity-40',
  btnSecondary: 'inline-flex items-center justify-center rounded bg-white px-4 py-2 text-sm font-semibold ring-1 ring-inset ring-ghost hover:bg-mist disabled:pointer-events-none disabled:opacity-40',
  segment: 'inline-flex flex-wrap gap-1',                                    // wrapper for a button group / toggle
  segmentItem: 'rounded px-2.5 py-1 text-sm hover:bg-mist',
  segmentItemActive: 'rounded bg-ink px-2.5 py-1 text-sm text-white',
  field: 'flex flex-col gap-1.5',                                            // wraps a label + control
  fieldLabel: 'flex items-center justify-between gap-3 text-sm',
  value: 'tabular-nums',                                                     // live numeric value next to a label
  range: 'block w-full',                                                     // <input type="range">; its look is in base.css
  select: 'rounded border border-ghost bg-white px-2.5 py-1.5 text-sm',
  check: 'h-4 w-4 accent-ink',
  // Readouts
  stat: 'border-t border-rule pt-2.5',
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
      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 sm:pb-32">{children}</main>
    </>
  );
}

// One visualization on a lab page.
function VizSection({ children }) {
  return <section className="pt-24 first:pt-12 sm:pt-32 sm:first:pt-16">{children}</section>;
}
