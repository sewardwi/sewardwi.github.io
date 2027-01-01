/*
 * About page. Content comes from the résumé and transcript; edit the data
 * below to update it. Uses building blocks from components/ui.js and links
 * from window.SITE (components/navbar.js).
 *
 * The month chart in the header is drawn from the `dates` and `short` of the
 * jobs and degrees, so write dates as 'Jun 2026 – Present'. Entries with the
 * same `short` share a row.
 */

const ABOUT_CURRENTLY = [
  { label: 'Working', title: 'R&D Software Engineering Intern, Quantum Computing', detail: 'Keysight Technologies, Cambridge, MA' },
  { label: 'Studying', title: 'M.S. Computer Science (PlusOne)', detail: 'Northeastern University, expected May 2027' },
  { label: 'This semester', title: 'Agentic AI and Quantum Computation & Information', detail: 'Graduate coursework, Fall 2026' },
];

const EXPERIENCE = [
  {
    role: 'R&D Software Engineering Intern, Quantum Computing',
    company: 'Keysight Technologies', short: 'Keysight', location: 'Cambridge, MA', dates: 'Jun 2026 – Present',
    points: [
      'Migrated Labber, a quantum computing instrument-control software, from Python 3.6 to Python 3.12.',
      'Upgraded 50+ third-party dependencies and restored the full test suite, including hardware-in-the-loop tests on the Quantum Control System, verifying correctness end to end down to physical qubit control.',
    ],
  },
  {
    role: 'Software Engineering Co-op',
    company: 'Simply Business', short: 'Simply Business', location: 'Boston, MA', dates: 'Aug 2025 – Dec 2025',
    points: [
      'Onboarded 2 major insurers, overhauled 10 payment files for reusability, and fixed 20+ bugs in Ruby on Rails.',
      'Built an internal dashboard that aggregates Airbrake errors, surfacing 50+ errors a day and cutting developer response time by 25%.',
    ],
  },
  {
    role: 'Software Engineering Intern',
    company: 'Silicon Labs', short: 'Silicon Labs', location: 'Boston, MA', dates: 'May 2025 – Aug 2025',
    points: ['Converted 250+ Zigbee unit and integration tests from Make to CMake, streamlining the Jenkins build process.'],
  },
  {
    role: 'Software Developer Co-op',
    company: 'Baltimore Orioles', short: 'Orioles', location: 'Baltimore, MD', dates: 'Jul 2024 – Dec 2024',
    points: ['Worked with 7 coaches and executives to build 20+ personalized dashboards in React and Django, used daily.'],
  },
  {
    role: 'Applications Engineer Intern',
    company: 'Silicon Labs', short: 'Silicon Labs', location: 'Boston, MA', dates: 'May 2023 – Aug 2023',
    points: ['Wrote public documentation and updated a C++ coding tutorial for products running the Matter connectivity standard.'],
  },
];

const EDUCATION = [
  {
    degree: 'M.S. Computer Science', short: 'M.S.',
    school: 'Northeastern University', location: 'Boston, MA', dates: 'May 2026 – May 2027',
    detail: 'PlusOne program, continuing straight from the B.S. Expected May 2027.',
  },
  {
    degree: 'B.S. Computer Science', short: 'B.S.',
    school: 'Northeastern University', location: 'Boston, MA', dates: 'Aug 2022 – Apr 2026',
    detail: 'Concentration in Artificial Intelligence, with minors in Mathematics and Physics. Spent my first semester studying in Madrid, Spain.',
    honors: ['Summa Cum Laude', 'GPA 3.9 / 4.0', "Dean's List", "Dean's Scholarship"],
  },
];

// grad: graduate-level course, shown underlined
const COURSEWORK = [
  {
    area: 'Quantum Computing & Physics',
    courses: [
      { name: 'Quantum Computation & Information', grad: true },
      { name: 'Special Topics: Quantum Computing', grad: true },
      { name: 'Quantum Mechanics' },
      { name: 'Modern Physics' },
      { name: 'Mathematical & Computational Methods for Physics' },
    ],
  },
  {
    area: 'AI & Machine Learning',
    courses: [
      { name: 'Agentic AI', grad: true },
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

/* ---------- the month chart ---------- */

// 'Jun 2026' as a count of months, so spans can be compared and subtracted.
const monthIndex = (text) => {
  const [m, y] = text.split(' ');
  return Number(y) * 12 + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(m);
};
const THIS_MONTH = new Date().getFullYear() * 12 + new Date().getMonth();

// Every job and degree, earliest first, with its first and last month. One that
// runs to the present is expected to go on, so it has no last month.
const SPANS = [...EDUCATION, ...EXPERIENCE].map(({ short, dates }) => {
  const [from, to] = dates.split(' – ');
  return { short, dates, from: monthIndex(from), to: to === 'Present' ? Infinity : monthIndex(to) };
}).sort((a, b) => a.from - b.from);
const CHART_ROWS = [...new Set(SPANS.map(s => s.short))].map(short => ({ short, spans: SPANS.filter(s => s.short === short) }));
const FIRST_MONTH = SPANS[0].from;
const LAST_MONTH = Math.max(THIS_MONTH, ...SPANS.map(s => s.to).filter(Number.isFinite));
const MONTHS = Array.from({ length: LAST_MONTH - FIRST_MONTH + 1 }, (_, i) => FIRST_MONTH + i);

// One square per month: filled for months done, outlined for months to come.
function MonthRow({ short, spans }) {
  return (
    <li className="grid items-center gap-x-4 gap-y-1 sm:grid-cols-[8.5rem_1fr]">
      <span className="text-sm font-semibold">{short}<span className="sr-only">, {spans.map(s => s.dates).join(', ')}</span></span>
      <span aria-hidden="true" className="grid gap-px sm:gap-0.5" style={{ gridTemplateColumns: `repeat(${MONTHS.length}, minmax(0, 1fr))` }}>
        {MONTHS.map(m => (
          <span key={m} className={`aspect-square ${
            !spans.some(s => m >= s.from && m <= s.to) ? 'bg-rule' : m <= THIS_MONTH ? 'bg-ink' : 'border border-ink'}`} />
        ))}
      </span>
    </li>
  );
}

function MonthChart() {
  return (
    <figure className="mt-14 sm:mt-16">
      <div aria-hidden="true" className="grid gap-x-4 sm:grid-cols-[8.5rem_1fr]">
        <span />
        <span className="grid gap-px text-sm sm:gap-0.5" style={{ gridTemplateColumns: `repeat(${MONTHS.length}, minmax(0, 1fr))` }}>
          {MONTHS.map((m, i) => m % 12 === 0 && <span key={m} style={{ gridColumn: `${i + 1} / span 12`, gridRow: 1 }}>{m / 12}</span>)}
        </span>
      </div>
      <ul className="mt-2 grid gap-2.5 sm:gap-0.5">{CHART_ROWS.map(row => <MonthRow key={row.short} {...row} />)}</ul>
      <figcaption className="mt-4 text-[15px] text-moss sm:pl-[9.5rem]">Each square is one month. Outlined squares are still to come.</figcaption>
    </figure>
  );
}

/* ---------- pieces ---------- */

// Rows between thin lines, like the repositories on the home page.
const ROWS = 'border-t border-rule';
const ROW = 'grid gap-x-8 gap-y-1 border-b border-rule sm:grid-cols-[11rem_1fr]';

// Thinner and darker than a link's underline, so it doesn't look like one.
const GRAD = 'text-ink underline decoration-1 underline-offset-4';

// A job or degree: dates on the left, everything else beside them.
function Entry({ title, place, location, dates, children }) {
  return (
    <li className={ROW + ' py-6'}>
      <p className="tabular-nums text-moss sm:pt-0.5">{dates}</p>
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p>{place}, {location}</p>
        <div className="mt-3 max-w-[34rem] space-y-2.5 text-pretty leading-normal text-moss">{children}</div>
      </div>
    </li>
  );
}

/* ---------- page ---------- */

function AboutPage() {
  return (
    <>
      <PageHeader title="William Seward">
        <div className="mt-5 grid gap-x-8 gap-y-10 lg:grid-cols-12">
          <div className="max-w-[38rem] text-pretty text-lg leading-relaxed text-moss lg:col-span-7">
            <p>
              I'm a computer science master's student at Northeastern and an R&D Software Engineering Intern on
              Keysight's Quantum Engineering Systems team. I finished my B.S. in computer science Summa Cum Laude, with a
              concentration in AI and minors in Math and Physics. I'm planning to continue full time at Keysight
              after my master's.
            </p>
            <p className="mt-4">
              Most of what I build sits where software meets physics: decoders for quantum error-correcting codes,
              new architectures for generative models, and interactive simulations like the ones on this site.
              Before Keysight, I wrote software at Simply Business, Silicon Labs, and the Baltimore Orioles.
            </p>
            <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-base text-ink">
              <a href={SITE.linkedin} {...OUTSIDE} className={TEXT_LINK}>Connect on LinkedIn</a>
              <a href={SITE.github} {...OUTSIDE} className={TEXT_LINK}>GitHub</a>
            </p>
          </div>
          <dl className="grid content-start gap-6 sm:grid-cols-3 lg:col-span-4 lg:col-start-9 lg:grid-cols-1 lg:pt-1">
            {ABOUT_CURRENTLY.map(c => (
              <div key={c.label}>
                <dt className="text-[15px] text-moss">{c.label}</dt>
                <dd className="mt-0.5">
                  <p className="text-pretty font-semibold leading-snug">{c.title}</p>
                  <p className="mt-0.5 text-[15px] text-moss">{c.detail}</p>
                </dd>
              </div>
            ))}
          </dl>
        </div>
        <MonthChart />
      </PageHeader>

      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6 sm:pb-32">
        <SideSection title="Experience">
          <ol className={ROWS}>
            {EXPERIENCE.map(job => (
              <Entry key={job.dates} title={job.role} place={job.company} location={job.location} dates={job.dates}>
                {job.points.map(text => <p key={text}>{text}</p>)}
              </Entry>
            ))}
          </ol>
        </SideSection>

        <SideSection title="Education">
          <ol className={ROWS}>
            {EDUCATION.map(ed => (
              <Entry key={ed.degree} title={ed.degree} place={ed.school} location={ed.location} dates={ed.dates}>
                <p>{ed.detail}</p>
                {ed.honors && <p className="text-ink">{ed.honors.join(', ')}</p>}
              </Entry>
            ))}
          </ol>
        </SideSection>

        <SideSection title="Coursework" note={
          <>Selected courses from the B.S. and M.S. The <span className={GRAD}>underlined</span> ones are graduate level.</>
        }>
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:pt-1">
            {COURSEWORK.map(group => (
              <div key={group.area}>
                <h3 className="text-balance text-lg font-semibold leading-snug">{group.area}</h3>
                <ul className="mt-3 space-y-2 leading-snug">
                  {group.courses.map(c => (
                    <li key={c.name} className="text-pretty">
                      <span className={c.grad ? GRAD : 'text-moss'}>{c.name}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </SideSection>

        <SideSection title="Skills">
          <dl className={ROWS}>
            {SKILLS.map(s => (
              <div key={s.area} className={ROW + ' py-4'}>
                <dt className="font-semibold">{s.area}</dt>
                <dd className="text-pretty leading-normal text-moss">{s.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </SideSection>

        <SideSection title="Leadership">
          <ul className={ROWS}>
            {LEADERSHIP.map(l => (
              <li key={l.role} className={ROW + ' py-4'}>
                <p className="font-semibold">{l.role}</p>
                <p className="text-moss">{l.org}</p>
              </li>
            ))}
          </ul>
        </SideSection>

        <SideSection title="Get in touch">
          <p className="max-w-[34rem] text-pretty text-lg leading-relaxed text-moss">
            Reach out on <a href={SITE.linkedin} {...OUTSIDE} className={TEXT_LINK + ' text-ink'}>LinkedIn</a>, or browse my
            code on <a href={SITE.github} {...OUTSIDE} className={TEXT_LINK + ' text-ink'}>GitHub</a>.
          </p>
        </SideSection>
      </main>
    </>
  );
}

renderPage(<AboutPage />);
