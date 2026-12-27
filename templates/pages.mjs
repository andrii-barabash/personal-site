import { esc, monthYearTimes, profileLink, trackerName } from './util.mjs';

function profileLinks(site) {
  return `<ul class="inline-list">${site.social.map((s) => `<li>${profileLink(s)}</li>`).join('')}</ul>`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-12-26" -> "Dec 26, 2026" */
const dateWords = (iso) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${Number(iso.slice(8, 10))}, ${iso.slice(0, 4)}`;

function emailLink(site) {
  return `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>`;
}

/**
 * `latest` is the rendered list of the newest writing and trackers; `trackers` are all
 * of them, the last changed first.
 */
export function home(site, page, { latest, trackers, watch }) {
  const { url } = page;
  const now = site.now
    .map((item) => `<li>${esc(item.before)}<a href="${url(item.href)}">${esc(item.link)}</a>${esc(item.after)}</li>`)
    .join('\n');

  const tables = trackers
    .map((t) => {
      const { name, rest } = trackerName(t);
      return `<li><a href="${url(t.path)}">${esc(name)}</a>${rest ? `: ${esc(rest)}` : ''} <span class="label nowrap">Changed <time datetime="${t.changed}">${esc(t.changedText)}</time></span></li>`;
    })
    .join('\n');

  // One line on the watch page, once it has data: this week's first number when the data is fresh enough to count from.
  const strip = watch?.strip;
  const changedLine = !watch?.generated
    ? ''
    : strip?.state === 'ok'
      ? `\n<p class="watch-line"><a href="${url('/watch/')}">${strip.changed.count} of the ${strip.changed.of} specification documents these tables cite changed</a> in the 7 days up to <time datetime="${strip.week.to}">${esc(dateWords(strip.week.to))}</time>.</p>`
      : `\n<p class="watch-line"><a href="${url('/watch/')}">The last change to each specification document these tables cite</a>.</p>`;

  return `<h1 class="overprint"><span class="op op-blue">${esc(site.given_name)}</span> <span class="op op-red">${esc(site.family_name)}</span></h1>
<p class="positioning">${esc(site.positioning)}</p>
<p>${esc(site.home_intro)}</p>
<section aria-labelledby="new">
<h2 id="new">New</h2>
${latest}
<p><a href="${url('/new/')}">Everything new, by date</a></p>
</section>
<section aria-labelledby="trackers">
<h2 id="trackers">Trackers</h2>
<p>Tables I keep up to date, each with its sources.</p>
<ul>
${tables}
</ul>${changedLine}
</section>
<section aria-labelledby="now">
<h2 id="now">Now</h2>
<ul class="now">
${now}
</ul>
</section>
<section aria-labelledby="contact">
<h2 id="contact">Contact</h2>
<p>${esc(site.contact_line)}</p>
<p>Email: ${emailLink(site)}</p>
${profileLinks(site)}
</section>`;
}

/**
 * `pressBios` is the press bio in two lengths ({ label, words, text }); the
 * topics come from site.press_topics, each linking to the page that keeps the
 * evidence up to date.
 */
export function about(site, page, { bioHtml, career, headshot, pressBios }) {
  const { url } = page;
  const photo = headshot
    ? `<img class="headshot" src="${url('/andrii-barabash.jpg')}" alt="${esc(site.name)}" width="${headshot.width}" height="${headshot.height}">`
    : '';

  const jobs = career.jobs
    .map((job) => {
      const roles = job.roles
        .map((r) => `<p class="role">${esc(r.title)}<br><span class="label">${monthYearTimes(r.dates)}</span></p>`)
        .join('\n');
      const summary = job.summary ? `<p>${esc(job.summary)}</p>` : '';
      return `<li>
<h3>${esc(job.company)} <span class="label">${esc(job.place)}</span></h3>
${roles}
${summary}
</li>`;
    })
    .join('\n');

  const education = career.education
    .map((e) => `<li>
<h3>${esc(e.school)}</h3>
${e.degrees.map((d) => `<p class="role">${esc(d)}</p>`).join('\n')}
</li>`)
    .join('\n');

  const download = headshot
    ? `<p class="no-print"><a href="${url('/andrii-barabash.jpg')}" download>Download headshot (JPEG, ${headshot.width} × ${headshot.height})</a></p>`
    : '';

  return `<h1 class="no-print">About</h1>
${photo}
<p class="print-only print-name">${esc(site.name)}</p>
<p class="print-only">${esc(site.positioning)}<br>${esc(site.url.replace(/^https:\/\//, ''))} · ${esc(site.email)} · ${esc(site.location)}</p>
${bioHtml}
<section aria-labelledby="career">
<h2 id="career">Career</h2>
<ol class="timeline">
${jobs}
</ol>
</section>
<section aria-labelledby="education">
<h2 id="education">Education</h2>
<ul class="timeline">
${education}
</ul>
</section>
<section class="no-print" aria-labelledby="press-bio">
<h2 id="press-bio">Press bio</h2>
${pressBios.map((b) => `<h3>${esc(b.label)}, ${b.words} words</h3>\n<p>${esc(b.text)}</p>`).join('\n')}
${download}
</section>
<section class="no-print" aria-labelledby="topics">
<h2 id="topics">Topics</h2>
<p>What Andrii writes about, each with the page that keeps the evidence up to date:</p>
<ul>
${site.press_topics.map((t) => `<li><a href="${url(t.href)}">${esc(t.title)}</a>: ${esc(t.text)}.</li>`).join('\n')}
</ul>
</section>`;
}

export function contact(site, page) {
  const { url } = page;
  return `<h1>Contact</h1>
<p>${esc(site.contact_line)}</p>
<h2>Email</h2>
<p class="email-address">${esc(site.email)}</p>
<p><a href="mailto:${esc(site.email)}">Write an email</a></p>
<h2>Contact card</h2>
<p><a href="${url('/andrii-barabash.vcf')}" download>Download my contact card</a> (vCard with name, title, email and this site's address).</p>
<h2>Elsewhere <span class="label">secondary</span></h2>
${profileLinks(site)}`;
}

export function notFound(site, page) {
  const { url } = page;
  return `<h1>Page not found</h1>
<p>There's no page at this address.</p>
<ul>
<li><a href="${url('/')}">Home</a></li>
<li><a href="${url('/writing/')}">Writing</a></li>
<li><a href="${url('/contact/')}">Contact</a></li>
</ul>`;
}

/** vCard 3.0. Name, title, email and site address only: no phone, no address. */
export function vcard(site) {
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${site.family_name};${site.given_name};;;`,
    `FN:${site.name}`,
    `TITLE:${site.job_title}`,
    `EMAIL;TYPE=INTERNET:${site.email}`,
    `URL:${site.url}/`,
    'END:VCARD',
    '',
  ].join('\r\n');
}
