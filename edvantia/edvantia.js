/*
 * Edvantia project page. Edit DECISIONS and FIXES below to change the text.
 * The report picture (/images/edvantia/report.webp) and the scores in RESULTS
 * come from the same report, run on the live site on 31 December 2026.
 */

const EDVANTIA_URL = 'https://edvantia-frontend.onrender.com/';

// The first 20 Google News results for Apple, scored by the site's own
// first-pass code: [score, publisher, hours old when the report ran, headline].
const RESULTS = [
  [52.5, 'MarketScreener', 5, 'Hackers race to weaponize recently discovered iOS vulnerabilities, researchers say'],
  [41.5, 'Business Journals', 21, 'Silicon Valley CEO changes reshape 5 tech giants as AI pressure mounts'],
  [41.5, 'GuruFocus', 18, 'Apple (AAPL) SVP Jennifer Newstead Sells 2,480 Shares'],
  [41.5, 'Investing.com Australia', 17, 'Form 4 Apple Inc: Jennifer Newstead (SVP, GC and Government Affairs) For: 29 December'],
  [39.5, 'Yahoo Finance Australia', 25, 'Apple Inc. (AAPL) stock price, news, quote and history'],
  [39.5, 'TradingView', 33, 'Bull of the Day: Diodes Incorporated (DIOD)'],
  [37.5, 'TradingView', 55, 'Can Apple Sustain Its Gross Margin Expansion Amid Rising Memory Costs?'],
  [36.5, 'TradingView', 28, 'Apple Inc. (TAH) Trade Ideas — EURONEXT:2AAPL'],
  [36.5, 'Seeking Alpha', 27, 'Apple stock leads Mag 7 this year, but $345 level stands in the way (AAPL)'],
  [34.5, 'NewsBreak', 53, 'Cleaning Out Your Portfolio for 2027? These 3 Stocks Deserve a Closer Look'],
  [34.5, 'Yahoo! Finance Canada', 48, 'Apple Inc. (AAPL)'],
  [34.5, 'Seeking Alpha', 60, 'Apple Is Winning The Smartphone War, But At What Price? (AAPL)'],
  [34.5, 'Yahoo Finance UK', 66, 'Apple Inc. (AAPL) options chain'],
  [34.5, 'Benzinga', 52, 'Rep. Lucy McBath Adds To Apple Position Again, Buying Up To $50,000'],
  [32.5, 'Business Record', 76, 'Waukee council approves final plat, site plan for second Apple data center'],
  [32.5, 'GuruFocus', 129, 'Large Cap Value Fund’s Apple Inc(AAPL) Holding History'],
  [31.5, 'InsuranceNewsNet', 67, 'Apple Inc. $AAPL Stock Holdings Boosted by 49 Wealth Management LLC'],
  [31.5, 'TradingView', 52, 'Apple Inc. (GEM) Financial Statements – EURONEXT:1AAPL'],
  [31.5, 'TradingView', 52, 'Apple Inc. (GEM) Statistics – EURONEXT:1AAPL'],
  [21.5, 'Britannica', 84, 'IPhone 3GS | electronic device'],
];
const DOWNLOADED = 5;

const DECISIONS = [
  {
    title: 'Run reports in the background',
    text:
      'At first, every request started a Python script, waited for it to finish, and picked up the result from a ' +
      'temporary file. Over about six weeks I moved the backend to Django with a Celery queue. Requests now return ' +
      'right away, and every report is saved to a database.',
  },
  {
    title: 'Score headlines before downloading anything',
    text:
      'The first pass only uses what the news feed already says: whether a story comes from a wire service, how ' +
      'recent it is, and whether the headline reads like clickbait. Only the best five articles are downloaded, all ' +
      'at the same time, so scanning more results costs almost nothing.',
  },
  {
    title: 'Check claims across sources',
    text:
      'A smooth summary can hide that only one outlet reported something. So each article is split into claims, ' +
      'marked as fact, projection or opinion, and claims with similar embeddings are grouped. The report names the ' +
      'source of each one and points out those that several outlets agree on.',
  },
  {
    title: 'Stream over WebSockets',
    text:
      'Server-sent events would have been simpler. But people ask for several assets at once, and I wanted to keep ' +
      'the queue. The workers publish text through Redis as the model writes it, and one WebSocket carries ' +
      'the whole report to the browser.',
  },
  {
    title: 'Give each asset its own job',
    text:
      'Assets are worked on at the same time but shown in the order you picked them. The report opens as soon as the ' +
      'first one is ready, and the others appear below it as they finish.',
  },
  {
    title: 'Let the browser talk to Django directly',
    text:
      'Every call used to pass through a Next.js route that only forwarded it. I removed that layer, 18 files in all, ' +
      'and replaced it with one API client that also keeps you signed in.',
  },
];

const FIXES = [
  {
    title: 'Redis ran out of connections',
    text:
      'Each piece of streamed text was its own message, and the free Redis plan allowed 30 connections. I began ' +
      'sending the pieces ten at a time. I also tried keeping messages in memory, but the workers and the web ' +
      'server are separate processes and can’t share it, so I went back to Redis on a larger plan.',
  },
  {
    title: 'Live updates didn’t arrive',
    text:
      'The workers use gevent, so that one process can wait on many downloads and model calls. Django Channels uses ' +
      'asyncio, and the two clashed when a worker sent a message. Messages now go out from a separate thread with its ' +
      'own event loop, and results stay in Redis for five minutes in case the browser misses one.',
  },
  {
    title: 'The daily newsletter could be sent twice',
    text:
      'Two jobs could both see that today’s email hadn’t gone out, and both send it. A job now records the send ' +
      'before it starts. The database allows one record per subscriber per day, so a second job stops there.',
  },
  {
    title: 'Workers used too much memory',
    text:
      'Every model call created a new OpenAI client with its own pool of connections. They now share one, and a ' +
      'worker that grows too large is restarted.',
  },
  {
    title: 'Logging a model call read the whole table',
    text:
      'Each call to the model added up the cost of every call before it. It now saves one row, and the totals are ' +
      'worked out only when someone opens the dashboard.',
  },
  {
    title: 'Some assets have almost no news',
    text:
      'When a search finds fewer than two articles, a broader one runs, such as the economy of the country behind a ' +
      'currency. The model is also told that coverage is thin.',
  },
];

const age = (hours) => (hours < 24 ? `${hours} h` : `${Math.round(hours / 24)} d`);

function ScoreRows({ title, rows, bar }) {
  return (
    <tbody>
      <tr><th colSpan="4" scope="rowgroup" className="pb-1.5 pt-5 text-left font-semibold">{title}</th></tr>
      {rows.map(([score, publisher, hours, headline]) => (
        <tr key={publisher + headline}>
          <td className="w-px whitespace-nowrap py-[3px] pr-4">{publisher}</td>
          <td className="hidden max-w-0 truncate py-[3px] pr-4 text-moss sm:table-cell" title={headline}>{headline}</td>
          <td className="w-px whitespace-nowrap py-[3px] pr-4 text-right tabular-nums text-moss">{age(hours)}</td>
          <td className="py-[3px] sm:w-[30%]">
            <span className="flex items-center gap-2">
              <span className={`h-2.5 rounded-r ${bar}`} style={{ width: `${(score / 52.5) * 75}%` }} />
              <span className="tabular-nums">{score.toFixed(1)}</span>
            </span>
          </td>
        </tr>
      ))}
    </tbody>
  );
}

function Scores() {
  return (
    <figure>
      <table className="w-full text-[13px] leading-snug [&_td]:pl-0 [&_th]:pl-0">
        <caption className="text-left text-base font-semibold">The 20 results behind the Apple report</caption>
        <thead className="text-left text-moss">
          <tr>
            <th scope="col" className="pr-4 pt-3 font-normal">Publisher</th>
            <th scope="col" className="hidden pr-4 pt-3 font-normal sm:table-cell">Headline</th>
            <th scope="col" className="pr-4 pt-3 text-right font-normal">Age</th>
            <th scope="col" className="pt-3 font-normal">Score</th>
          </tr>
        </thead>
        <ScoreRows title="Downloaded" rows={RESULTS.slice(0, DOWNLOADED)} bar="bg-ink" />
        <ScoreRows title="Skipped" rows={RESULTS.slice(DOWNLOADED)} bar="bg-ghost" />
      </table>
      <figcaption className={LAB_UI.caption + ' mt-4 max-w-[44rem]'}>
        None of these came from a wire service, so the order is mostly down to how recent they were. A Reuters or
        Bloomberg story from the same day would have scored over 100.
      </figcaption>
    </figure>
  );
}

function Notes({ title, items }) {
  return (
    <section className="pt-24 sm:pt-32">
      <SectionTitle>{title}</SectionTitle>
      <div className="mt-10 grid gap-y-9 sm:mt-12">
        {items.map(item => (
          <div key={item.title} className="grid gap-x-8 gap-y-2 md:grid-cols-12">
            <h3 className="wide text-balance text-lg font-semibold leading-snug md:col-span-5">{item.title}</h3>
            <p className="max-w-[40rem] text-pretty leading-relaxed text-moss md:col-span-7">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function EdvantiaPage() {
  return (
    <>
      <PageHeader
        title="Edvantia"
        description={
          <>
            <p>
              Pick the stocks, sectors, commodities and currencies you follow. Edvantia finds the latest news on each
              one, reads the best articles, and writes a short report with its sources cited.
            </p>
            <p className="mt-4">
              I built it with one other developer between June 2025 and February 2026. I wrote most of the backend: the
              news pipeline, live updates, accounts and deployment. He designed most of the pages and wrote most of
              the news search queries.
            </p>
            <p className="mt-4">
              We competed in two startup competitions. We placed second in one and received $1000 in funding, and made it
              to the final round in another.
            </p>
            <p className="mt-4">
              <strong>DISCLAIMER:</strong> Since February, this is now mostly deprecated. APIs for Google Auth and price 
              data are no longer paid for, so some things might be broken.
            </p>
          </>
        }
      >
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a href={EDVANTIA_URL} {...OUTSIDE} className={LAB_UI.btn}>Open Edvantia</a>
          <p className="text-sm">You can run a report without an account. The code is in a private repository.</p>
        </div>
      </PageHeader>

      <main className="mx-auto max-w-6xl px-4 pb-28 pt-12 sm:px-6 sm:pt-16">
        <figure>
          <img src="/images/edvantia/report.webp" width="1800" height="1108" className="h-auto w-full rounded"
            alt="A report on Apple: a paragraph with five numbered citations, then five key points, each marked as a fact and followed by its source, then links to the five articles." />
          <figcaption className={LAB_UI.caption + ' mt-3 max-w-[44rem]'}>
            Part of a report on Apple from 31 December 2026. The first words appeared 12 seconds after it was requested,
            and it was finished after 15.
          </figcaption>
        </figure>

        <section className="pt-24 sm:pt-32">
          <SectionTitle>How a report is made</SectionTitle>
          <div className="mt-10 grid gap-x-12 gap-y-12 sm:mt-12 lg:grid-cols-12">
            <div className="max-w-[40rem] space-y-4 text-pretty leading-relaxed text-moss lg:col-span-5">
              <p>
                Django puts one job per asset on a queue. Each job looks through 20 Google News results, scores them, and
                downloads the best five.
              </p>
              <p>
                GPT-4o mini then pulls the claims out of each article, and claims that say the same thing are grouped.
                After that it writes the summary, which appears on the page as it’s written.
              </p>
              <p>
                Tagging the articles by type and quality takes two more model calls per article, so that waits
                until you already have the report.
              </p>
              <p>
                The site itself is Next.js and TypeScript. Behind it are Django REST Framework, Celery, Redis and
                PostgreSQL.
              </p>
            </div>
            <div className="min-w-0 lg:col-span-7"><Scores /></div>
          </div>
        </section>

        <Notes title="Design decisions" items={DECISIONS} />
        <Notes title="Problems I fixed" items={FIXES} />
      </main>
    </>
  );
}

renderPage(<EdvantiaPage />);
