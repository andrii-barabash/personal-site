import { TRACKER_LICENSE } from './trackers.mjs';

// schema.org JSON-LD: Person and WebSite on Home, Person on About,
// BlogPosting on each piece. Facts come from content/site.md only.

/** Ids that tie the graph together across pages. */
const ids = (site) => ({ person: `${site.url}/#person`, website: `${site.url}/#website` });

/** `headshot` is null until static/andrii-barabash.jpg exists; then the Person gets an image. */
export function person(site, { headshot }) {
  return {
    '@type': 'Person',
    '@id': ids(site).person,
    name: site.name,
    givenName: site.given_name,
    familyName: site.family_name,
    jobTitle: site.job_title,
    description: site.positioning,
    url: `${site.url}/`,
    email: `mailto:${site.email}`,
    ...(headshot && {
      image: { '@type': 'ImageObject', url: `${site.url}/andrii-barabash.jpg`, width: headshot.width, height: headshot.height },
    }),
    sameAs: site.social.map((s) => s.url),
    knowsAbout: site.topics,
    alumniOf: site.alumni_of.map((name) => ({ '@type': 'CollegeOrUniversity', name })),
  };
}

export function homeGraph(site, { headshot }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': ids(site).website,
        url: `${site.url}/`,
        name: site.name,
        description: site.pages.home.description,
        inLanguage: 'en',
        author: { '@id': ids(site).person },
      },
      person(site, { headshot }),
    ],
  };
}

export function aboutGraph(site, { headshot }) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfilePage',
        url: `${site.url}/about/`,
        name: site.pages.about.title,
        mainEntity: { '@id': ids(site).person },
        isPartOf: { '@id': ids(site).website },
      },
      person(site, { headshot }),
    ],
  };
}

/** `image` is the page's share image: the piece's cover when it has one, else the default. */
export function blogPosting(site, piece, image) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: piece.title,
    description: piece.description,
    datePublished: piece.date,
    dateModified: piece.date,
    url: site.url + piece.path,
    mainEntityOfPage: site.url + piece.path,
    inLanguage: 'en',
    image: { '@type': 'ImageObject', url: site.url + image.path, width: image.width, height: image.height },
    author: { '@type': 'Person', '@id': ids(site).person, name: site.name, url: `${site.url}/` },
    isPartOf:
      piece.type === 'newsletter'
        ? [{ '@id': ids(site).website }, { '@type': 'CreativeWorkSeries', name: piece.series, url: `${site.url}/money-moved/` }]
        : { '@id': ids(site).website },
  };
}

/** An answer page: an Article whose headline is the question, dated by its last check. */
export function answerArticle(site, answer, image) {
  const url = site.url + answer.path;
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: answer.title,
    description: answer.description,
    datePublished: answer.published,
    dateModified: answer.last_checked,
    url,
    mainEntityOfPage: url,
    inLanguage: 'en',
    image: { '@type': 'ImageObject', url: site.url + image.path, width: image.width, height: image.height },
    author: { '@type': 'Person', '@id': ids(site).person, name: site.name, url: `${site.url}/` },
    isPartOf: { '@id': ids(site).website },
  };
}

/** A tracker's table as a Dataset, with its CSV as the download. */
export function dataset(site, tracker) {
  const url = site.url + tracker.path;
  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: tracker.title,
    description: tracker.description,
    url,
    mainEntityOfPage: url,
    inLanguage: 'en',
    isAccessibleForFree: true,
    license: TRACKER_LICENSE.url,
    datePublished: tracker.first_published,
    dateModified: tracker.last_checked,
    creator: { '@type': 'Person', '@id': ids(site).person, name: site.name, url: `${site.url}/` },
    isPartOf: { '@id': ids(site).website },
    variableMeasured: tracker.columns.slice(1),
    isBasedOn: tracker.sourceUrls,
    distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: site.url + tracker.csvPath }],
  };
}

/** A <script> data block. "<" is escaped so no text can close the element early. */
export function jsonLdScript(data) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}
