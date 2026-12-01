/*
 * About page. Content comes from the résumé and transcript; edit the data
 * below to update it. Uses building blocks from components/ui.js and links
 * from window.SITE (components/navbar.js).
 */

const ABOUT_CURRENTLY = [
  { label: 'Working', title: 'R&D Software Engineering Intern, Quantum Computing', detail: 'Keysight Technologies · Cambridge, MA' },
  { label: 'Studying', title: 'M.S. Computer Science (PlusOne)', detail: 'Northeastern University · Expected May 2027' },
  { label: 'This semester', title: 'Agentic AI and Quantum Computation & Information', detail: 'Graduate coursework · Fall 2026' },
];

const EXPERIENCE = [
  {
    role: 'R&D Software Engineering Intern, Quantum Computing',
    company: 'Keysight Technologies', location: 'Cambridge, MA', dates: 'Jun 2026 – Present', current: true,
    points: [
      'Migrated Labber, a quantum computing instrument-control software, from Python 3.6 to Python 3.12.',
      'Upgraded 50+ third-party dependencies and restored the full test suite, including hardware-in-the-loop tests on the Quantum Control System, verifying correctness end to end down to physical qubit control.',
    ],
  },
  {
    role: 'Software Engineering Co-op',
    company: 'Simply Business', location: 'Boston, MA', dates: 'Aug 2025 – Dec 2025',
    points: [
      'Onboarded 2 major insurers, overhauled 10 payment files for reusability, and fixed 20+ bugs in Ruby on Rails.',
      'Built an internal dashboard that aggregates Airbrake errors, surfacing 50+ errors a day and cutting developer response time by 25%.',
    ],
  },
  {
    role: 'Software Engineering Intern',
    company: 'Silicon Labs', location: 'Boston, MA', dates: 'May 2025 – Aug 2025',
    points: ['Converted 250+ Zigbee unit and integration tests from Make to CMake, streamlining the Jenkins build process.'],
  },
  {
    role: 'Software Developer Co-op',
    company: 'Baltimore Orioles', location: 'Baltimore, MD', dates: 'Jul 2024 – Dec 2024',
    points: ['Worked with 7 coaches and executives to build 20+ personalized dashboards in React and Django, used daily.'],
  },
];

const EDUCATION = [
  {
    degree: 'M.S. Computer Science', current: true,
    school: 'Northeastern University', location: 'Boston, MA', dates: 'May 2026 – May 2027',
    detail: 'PlusOne program, continuing straight from the B.S. Expected May 2027.',
  },
  {
    degree: 'B.S. Computer Science',
    school: 'Northeastern University', location: 'Boston, MA', dates: 'Aug 2022 – Apr 2026',
    detail: 'Concentration in Artificial Intelligence, with minors in Mathematics and Physics. Spent my first semester studying in Madrid, Spain.',
    honors: ['Summa Cum Laude', 'GPA 3.9 / 4.0', "Dean's List", "Dean's Scholarship"],
  },
];

// grad: graduate-level course · now: in progress this semester
const COURSEWORK = [
  {
    area: 'Quantum Computing & Physics',
    courses: [
      { name: 'Quantum Computation & Information', grad: true, now: true },
      { name: 'Special Topics: Quantum Computing', grad: true },
      { name: 'Quantum Mechanics' },
      { name: 'Modern Physics' },
      { name: 'Mathematical & Computational Methods for Physics' },
    ],
  },
  {
    area: 'AI & Machine Learning',
    courses: [
      { name: 'Agentic AI', grad: true, now: true },
      { name: 'Reinforcement Learning & Sequential Decision Making', grad: true },
      { name: 'Foundations of Artificial Intelligence', grad: true },
      { name: 'Machine Learning & Data Mining I & II' },
      { name: 'Natural Language Processing' },
    ],
  },
  {
    area: 'Systems & Software',
    courses: [
      { name: 'Web Development', grad: true },
      { name: 'Computer Systems' },
      { name: 'Fundamentals of Software Engineering' },
      { name: 'Object-Oriented Design' },
      { name: 'Digital Design & Computer Organization' },
      { name: 'Foundations of Cybersecurity' },
    ],
  },
  {
    area: 'Theory & Mathematics',
    courses: [
      { name: 'Algorithms', grad: true },
      { name: 'Theory of Computation' },
      { name: 'Discrete Structures' },
      { name: 'Matrix Methods for Data Analysis' },
      { name: 'Mathematics of Data Models' },
      { name: 'Differential Equations & Linear Algebra' },
    ],
  },
];

const SKILLS = [
  { area: 'Languages', items: ['Python', 'TypeScript', 'JavaScript', 'Java', 'C', 'C++', 'SQL', 'Racket'] },
  { area: 'ML & scientific', items: ['PyTorch', 'NumPy', 'Pandas', 'Qiskit', 'Stim', 'Stable-Baselines3', 'XGBoost'] },
  { area: 'Web & systems', items: ['React', 'Django', 'Node.js', 'REST APIs', 'PostgreSQL', 'Redis', 'Docker', 'AWS', 'Linux', 'Git'] },
];

const LEADERSHIP = [
  { role: 'Teaching Assistant', org: 'Natural Language Processing' },
  { role: 'Vice President', org: 'Club Baseball' },
  { role: 'Quant Developer', org: 'NUSA' },
  { role: 'Outreach Director', org: 'SBIN' },
];

/* ---------- icons ---------- */

function LinkedInIcon({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

/* ---------- pieces ---------- */

const externalProps = { target: '_blank', rel: 'noopener noreferrer' };

// White chip for use on the page background (Tag from ui.js is for white cards).
function Chip({ children, className = 'border-zinc-900/[0.07] bg-white text-zinc-600' }) {
  return <li className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs ${className}`}>{children}</li>;
}

function AboutSection({ index, title, aside, children }) {
  return (
    <section className="grid gap-6 border-t border-zinc-900/[0.07] py-12 first:border-t-0 first:pt-0 sm:py-16 md:grid-cols-[13rem_1fr] md:gap-12">
      <div>
        <div className="md:sticky md:top-24">
          <p className="font-mono text-xs text-indigo-600">{index}</p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-zinc-900">{title}</h2>
          {aside && <div className="mt-2 text-sm leading-relaxed text-zinc-500">{aside}</div>}
        </div>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

// Vertical timeline; the current entry gets an accent dot.
function Timeline({ items, render }) {
  return (
    <ol>
      {items.map((item, i) => (
        <li key={i} className="relative pb-10 pl-8 last:pb-0">
          {i < items.length - 1 && <span className="absolute left-[5px] top-3 h-full w-px bg-zinc-900/10" aria-hidden="true" />}
          <span aria-hidden="true"
            className={`absolute left-0 top-[7px] h-[11px] w-[11px] rounded-full border-2 ${item.current ? 'border-indigo-500 bg-indigo-500 ring-4 ring-indigo-500/15' : 'border-zinc-300 bg-zinc-50'}`} />
          {render(item)}
        </li>
      ))}
    </ol>
  );
}

function EntryHeader({ title, dates }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h3 className="text-[17px] font-semibold tracking-tight text-zinc-900">{title}</h3>
      <p className="shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-zinc-400">{dates}</p>
    </div>
  );
}

function Place({ name, location }) {
  return (
    <p className="mt-1 text-[15px] text-zinc-500">
      <span className="font-medium text-zinc-700">{name}</span> · {location}
    </p>
  );
}

function Bullets({ items }) {
  return (
    <ul className="mt-3.5 space-y-2">
      {items.map(text => (
        <li key={text} className="flex gap-3 text-[15px] leading-relaxed text-zinc-600">
          <span className="mt-[0.68em] h-1 w-1 shrink-0 rounded-full bg-zinc-400" aria-hidden="true" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- header + contact ---------- */

function ContactButtons() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a href={SITE.linkedin} {...externalProps}
        className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-700">
        <LinkedInIcon className="h-[15px] w-[15px]" /> Connect on LinkedIn
      </a>
      <a href={SITE.github} {...externalProps}
        className="inline-flex items-center gap-2 rounded-full border border-zinc-900/10 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition hover:border-zinc-900/25">
        <SITE.GitHubIcon className="h-4 w-4" /> GitHub
      </a>
    </div>
  );
}

function CurrentlyCard() {
  return (
    <div className="rounded-2xl border border-zinc-900/[0.08] bg-white p-6 shadow-[0_16px_40px_-20px_rgba(24,24,27,0.25)] sm:p-7">
      <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-500">
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
        </span>
        Currently
      </p>
      <ul className="mt-5 divide-y divide-zinc-900/[0.06]">
        {ABOUT_CURRENTLY.map(c => (
          <li key={c.label} className="py-4 first:pt-0 last:pb-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.1em] text-zinc-400">{c.label}</p>
            <p className="mt-1.5 text-[15px] font-semibold leading-snug text-zinc-900">{c.title}</p>
            <p className="mt-1 text-sm text-zinc-500">{c.detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContactCard() {
  return (
    <section className="relative mt-4 overflow-hidden rounded-3xl bg-zinc-900 px-6 py-12 text-white sm:px-12 sm:py-14">
      <div className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full bg-indigo-500/30 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-32 right-40 h-64 w-64 rounded-full bg-fuchsia-500/10 blur-3xl" aria-hidden="true" />
      <div className="relative max-w-xl">
        <p className="font-mono text-xs uppercase tracking-[0.16em] text-zinc-400">Contact</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">Get in touch</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-zinc-400">
          Reach out on LinkedIn, or browse my code on GitHub.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <a href={SITE.linkedin} {...externalProps}
            className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-200">
            <LinkedInIcon className="h-[15px] w-[15px]" /> Connect on LinkedIn
          </a>
          <a href={SITE.github} {...externalProps}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-white/30 hover:text-white">
            <SITE.GitHubIcon className="h-4 w-4" /> GitHub
          </a>
        </div>
      </div>
    </section>
  );
}

/* ---------- page ---------- */

function AboutPage() {
  return (
    <>
      <header className="relative overflow-hidden border-b border-zinc-900/[0.06] bg-white">
        <div className="bg-grid mask-fade-l absolute inset-0" />
        <div className="relative mx-auto grid max-w-6xl items-start gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_22rem] lg:gap-16">
          <div className="rise">
            <Eyebrow dot="bg-indigo-500">About</Eyebrow>
            <h1 className="mt-5 text-4xl font-semibold tracking-[-0.035em] text-zinc-900 sm:text-6xl">William Seward</h1>
            <div className="mt-6 max-w-2xl space-y-4 text-lg leading-relaxed text-zinc-600">
              <p>
                I'm a computer science master's student at Northeastern and an R&D Software Engineering Intern on
                Keysight's Quantum Engineering Systems team. I finished my B.S. in computer science Summa Cum Laude, with a
                concentration in AI and minors in Math and Physics. I'm currently planned to continue full time at Keysight 
                after my master's.
              </p>
              <p>
                Most of what I build sits where software meets physics: decoders for quantum error-correcting codes,
                new architectures for generative models, and interactive simulations like the ones on this site.
                Before Keysight, I wrote software at Simply Business, Silicon Labs, and the Baltimore Orioles.
              </p>
            </div>
            <div className="mt-9"><ContactButtons /></div>
          </div>
          <div className="rise" style={{ animationDelay: '120ms' }}>
            <CurrentlyCard />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <div>
          <AboutSection index="01" title="Experience">
            <Timeline items={EXPERIENCE} render={job => (
              <>
                <EntryHeader title={job.role} dates={job.dates} />
                <Place name={job.company} location={job.location} />
                <Bullets items={job.points} />
              </>
            )} />
          </AboutSection>

          <AboutSection index="02" title="Education">
            <Timeline items={EDUCATION} render={ed => (
              <>
                <EntryHeader title={ed.degree} dates={ed.dates} />
                <Place name={ed.school} location={ed.location} />
                <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-zinc-600">{ed.detail}</p>
                {ed.honors && <ul className="mt-4 flex flex-wrap gap-1.5">{ed.honors.map(h => <Chip key={h}>{h}</Chip>)}</ul>}
              </>
            )} />
          </AboutSection>

          <AboutSection index="03" title="Coursework"
            aside={
              <div className="space-y-2">
                <p>Selected courses from the B.S. and M.S.</p>
                <p className="flex items-center gap-2 text-xs">
                  <span className="h-2.5 w-2.5 rounded-sm border border-indigo-500/30 bg-indigo-50" /> Graduate level
                </p>
                <p className="flex items-center gap-2 text-xs">
                  <span className="mx-0.5 h-1.5 w-1.5 rounded-full bg-amber-500" /> In progress, Fall 2026
                </p>
              </div>
            }>
            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {COURSEWORK.map(group => (
                <div key={group.area}>
                  <h3 className="text-sm font-medium text-zinc-900">{group.area}</h3>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {group.courses.map(c => (
                      <Chip key={c.name}
                        className={c.grad ? 'border-indigo-500/20 bg-indigo-50 text-indigo-700' : undefined}>
                        {c.now && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" title="In progress" />}
                        {c.name}
                      </Chip>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </AboutSection>

          <AboutSection index="04" title="Skills">
            <dl className="space-y-6">
              {SKILLS.map(s => (
                <div key={s.area} className="grid gap-2.5 sm:grid-cols-[9rem_1fr] sm:gap-6">
                  <dt className="text-sm font-medium text-zinc-900 sm:pt-0.5">{s.area}</dt>
                  <dd><ul className="flex flex-wrap gap-1.5">{s.items.map(i => <Chip key={i}>{i}</Chip>)}</ul></dd>
                </div>
              ))}
            </dl>
          </AboutSection>

          <AboutSection index="05" title="Leadership">
            <ul className="grid gap-3 sm:grid-cols-2">
              {LEADERSHIP.map(l => (
                <li key={l.role} className="rounded-xl border border-zinc-900/[0.07] bg-white px-5 py-4">
                  <p className="text-[15px] font-medium text-zinc-900">{l.role}</p>
                  <p className="mt-0.5 text-sm text-zinc-500">{l.org}</p>
                </li>
              ))}
            </ul>
          </AboutSection>
        </div>

        <ContactCard />
      </main>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<AboutPage />);
