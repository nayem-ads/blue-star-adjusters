// Astro integration (runs after smart-quotes): SEO + AEO output that needs the whole built site.
// 1. JSON-LD on every page: the firm (ProfessionalService), WebSite, WebPage (or AboutPage/ContactPage/ProfilePage/CollectionPage)
//    with SpeakableSpecification, page-specific entities (Local Office ProfessionalService, Claim Service, Founder Person, Article),
//    BreadcrumbList, and FAQPage built from the FAQ rows actually rendered on the page (elements marked data-faq-q / data-faq-a).
// 2. sitemap.xml and sitemap-index.xml listing only pages that are indexable (no robots noindex meta).
// 3. llms.txt and llms-full.txt for AI Answer Engines (ChatGPT Search, Perplexity, Claude, Gemini).
// 4. robots.txt: open by default unless PUBLIC_INDEXABLE=false, allowing search + AI bots and disallowing /home, /home-b/, etc.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = (process.env.PUBLIC_SITE_URL || 'https://bluestaradjusters.com').replace(/\/$/, '');
const INDEXABLE = process.env.PUBLIC_INDEXABLE !== 'false';
const ORG_ID = `${SITE}/#org`;
const SITE_ID = `${SITE}/#website`;
const PERSON_ID = `${SITE}/about/michael-rapport/#person`;

const CREDENTIALS = {
  CA: {
    '@type': 'EducationalOccupationalCredential',
    name: 'California Public Insurance Adjuster Firm License No. 6015234',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '6015234',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'California Department of Insurance', url: 'https://cdicloud.insurance.ca.gov/cal/LicenseNumberSearch' },
  },
  NV: {
    '@type': 'EducationalOccupationalCredential',
    name: 'Nevada Public Adjuster Firm License No. 4263596',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '4263596',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'Nevada Division of Insurance', url: 'https://di.nv.gov/nv/r/doi/licensing/search' },
  },
  OR: {
    '@type': 'EducationalOccupationalCredential',
    name: 'Oregon Public Adjuster Firm License No. 3004448214',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '3004448214',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'Oregon Division of Financial Regulation', url: 'https://dfr.oregon.gov/help/complaints-licenses/Pages/check-license.aspx' },
  },
  CO: {
    '@type': 'EducationalOccupationalCredential',
    name: 'Colorado Public Adjuster Firm License No. 969283',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '969283',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'Colorado Division of Insurance', url: 'https://doi.colorado.gov/for-consumers/consumer-protection' },
  },
  WA: {
    '@type': 'EducationalOccupationalCredential',
    name: 'Washington Public Adjuster Firm License No. 1382428',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '1382428',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'Washington Office of the Insurance Commissioner', url: 'https://www.insurance.wa.gov/consumertoolkit/search.aspx' },
  },
  AZ: {
    '@type': 'EducationalOccupationalCredential',
    name: 'Arizona Public Adjuster Firm License No. 3004469742',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '3004469742',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'Arizona Department of Insurance and Financial Institutions', url: 'https://difi.az.gov/license-search' },
  },
  UT: {
    '@type': 'EducationalOccupationalCredential',
    name: 'Utah Public Adjuster Firm License No. 1141455',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '1141455',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'Utah Insurance Department', url: 'https://insurance.utah.gov/consumer/general/licensee-search' },
  },
  ND: {
    '@type': 'EducationalOccupationalCredential',
    name: 'North Dakota Public Adjuster Firm License No. 3004515634',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '3004515634',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'North Dakota Insurance Department', url: 'https://sbs.naic.org/solar-web/pages/public/stateBasedSearch.jsf?state=ND' },
  },
  TX: {
    '@type': 'EducationalOccupationalCredential',
    name: 'Texas Public Adjuster Firm License No. 3579947',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '3579947',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'Texas Department of Insurance', url: 'https://www.sircon.com/Texas' },
  },
  ID: {
    '@type': 'EducationalOccupationalCredential',
    name: 'Idaho Public Adjuster Firm License No. 3004569453',
    credentialCategory: 'Public Adjuster Firm License',
    identifier: '3004569453',
    recognizedBy: { '@type': 'GovernmentOrganization', name: 'Idaho Department of Insurance', url: 'https://sbs.naic.org/solar-web/pages/public/stateBasedSearch.jsf?state=ID' },
  },
};

const HOURS = [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '17:00' }];
const HEAD_ADDRESS = { '@type': 'PostalAddress', streetAddress: '1610 R Street, Suite 300', addressLocality: 'Sacramento', addressRegion: 'CA', postalCode: '95811', addressCountry: 'US' };
const NEWPORT_ADDRESS = { '@type': 'PostalAddress', streetAddress: '4695 MacArthur Court, 11th Floor', addressLocality: 'Newport Beach', addressRegion: 'CA', postalCode: '92660', addressCountry: 'US' };
const DENVER_ADDRESS = { '@type': 'PostalAddress', streetAddress: '2301 Blake Street, Ste 100', addressLocality: 'Denver', addressRegion: 'CO', postalCode: '80205', addressCountry: 'US' };
const STATES_SERVED = ['California', 'Nevada', 'Oregon', 'Washington', 'Arizona', 'Colorado', 'Utah', 'North Dakota', 'Texas', 'Idaho'].map((name) => ({ '@type': 'State', name }));
const ASSOCIATIONS = [
  { '@type': 'Organization', name: 'National Association of Public Insurance Adjusters (NAPIA)', url: 'https://www.napia.com/' },
  { '@type': 'Organization', name: 'Pacific Coast Association of Public Insurance Adjusters (PCAPIA)', url: 'https://www.pcapia.org/' },
];

const FOUNDER = {
  '@type': 'Person',
  '@id': PERSON_ID,
  name: 'Michael Rapport',
  jobTitle: 'Founding Principal',
  description: 'Public adjuster and Founding Principal of Blue Star Adjusters.',
  url: `${SITE}/about/michael-rapport/`,
  worksFor: { '@id': ORG_ID },
  memberOf: ASSOCIATIONS,
};

const ORG = {
  '@type': 'ProfessionalService',
  '@id': ORG_ID,
  name: 'Blue Star Adjusters',
  legalName: 'Blue Star Adjusters LLC',
  slogan: 'Your Claim. Our Fight.',
  description: 'Licensed public adjusters who represent policyholders on home and business property insurance claims.',
  url: `${SITE}/`,
  logo: { '@type': 'ImageObject', '@id': `${SITE}/#logo`, url: `${SITE}/favicon.svg`, contentUrl: `${SITE}/favicon.svg`, caption: 'Blue Star Adjusters' },
  image: `${SITE}/hero-poster.jpg`,
  telephone: '+1-888-971-2524',
  email: 'mike@bluestaradjusters.com',
  priceRange: 'Contingency fee (no upfront cost)',
  address: HEAD_ADDRESS,
  areaServed: STATES_SERVED,
  openingHoursSpecification: HOURS,
  contactPoint: [{
    '@type': 'ContactPoint',
    telephone: '+1-888-971-2524',
    email: 'mike@bluestaradjusters.com',
    contactType: 'customer service',
    areaServed: ['US-CA', 'US-NV', 'US-OR', 'US-WA', 'US-AZ', 'US-CO', 'US-UT', 'US-ND', 'US-TX', 'US-ID'],
    availableLanguage: ['English'],
  }],
  founder: { '@id': PERSON_ID },
  memberOf: ASSOCIATIONS,
  hasCredential: Object.values(CREDENTIALS),
  knowsAbout: [
    'Public Adjusting',
    'Property Damage Insurance Claims',
    'Residential Insurance Claims',
    'Commercial Property and Business Interruption Claims',
    'Fire and Smoke Damage Claims',
    'Wildfire Insurance Claims',
    'Water Damage Insurance Claims',
    'Roof, Wind, Hail and Tree Damage Claims',
    'Personal Property and Contents Claims',
    'Additional Living Expenses (Loss of Use) Claims',
    'Ordinance or Law (Code Upgrade) Claims',
    'Denied or Underpaid Insurance Claims',
  ],
};

const OFFICES = {
  '/locations/california/sacramento/': {
    name: 'Blue Star Adjusters — Sacramento Head Office',
    telephone: '+1-916-507-1005',
    city: 'Sacramento',
    state: 'California',
    cred: CREDENTIALS.CA,
    address: HEAD_ADDRESS,
  },
  '/locations/california/santa-monica/': {
    name: 'Blue Star Adjusters — Santa Monica Office',
    telephone: '+1-213-572-6005',
    city: 'Santa Monica',
    AreaExtra: 'Los Angeles',
    state: 'California',
    cred: CREDENTIALS.CA,
  },
  '/locations/california/san-francisco/': {
    name: 'Blue Star Adjusters — San Francisco Office',
    telephone: '+1-628-300-0741',
    city: 'San Francisco',
    state: 'California',
    cred: CREDENTIALS.CA,
  },
  '/locations/california/newport-beach/': {
    name: 'Blue Star Adjusters — Newport Beach Office',
    telephone: '+1-949-991-1447',
    city: 'Newport Beach',
    AreaExtra: 'Orange County',
    state: 'California',
    cred: CREDENTIALS.CA,
    address: NEWPORT_ADDRESS,
  },
  '/locations/nevada/reno/': {
    name: 'Blue Star Adjusters — Reno Office',
    telephone: '+1-775-993-5511',
    city: 'Reno',
    state: 'Nevada',
    cred: CREDENTIALS.NV,
  },
  '/locations/oregon/portland/': {
    name: 'Blue Star Adjusters — Portland Office',
    telephone: '+1-971-610-0741',
    city: 'Portland',
    state: 'Oregon',
    cred: CREDENTIALS.OR,
  },
  '/locations/washington/seattle/': {
    name: 'Blue Star Adjusters — Seattle Office',
    telephone: '+1-564-465-4550',
    city: 'Seattle',
    state: 'Washington',
    cred: CREDENTIALS.WA,
  },
  '/locations/arizona/scottsdale/': {
    name: 'Blue Star Adjusters — Scottsdale Office',
    telephone: '+1-480-933-1557',
    city: 'Scottsdale',
    state: 'Arizona',
    cred: CREDENTIALS.AZ,
  },
  '/locations/colorado/denver/': {
    name: 'Blue Star Adjusters — Denver Office',
    telephone: '+1-720-741-7858',
    city: 'Denver',
    state: 'Colorado',
    cred: CREDENTIALS.CO,
    address: DENVER_ADDRESS,
  },
};

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) walk(p, out); else if (f === 'index.html') out.push(p); }
  return out;
}
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ');
const text = (html) => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const shortTitle = (t) => t.split(' | ')[0].trim();

// Text inside the element that opens at index i (balanced on the same tag name).
function innerAt(html, i) {
  const tag = html.slice(i + 1).match(/^[a-zA-Z0-9]+/)[0];
  const re = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
  re.lastIndex = html.indexOf('>', i) + 1; let depth = 1, m;
  while ((m = re.exec(html))) { depth += m[0].startsWith('</') ? -1 : 1; if (depth === 0) return html.slice(html.indexOf('>', i) + 1, m.index); }
  return '';
}
function faqs(html) {
  const out = []; const re = /<[a-zA-Z0-9]+[^>]*\bdata-faq-(q|a)\b[^>]*>/g; let m, q = null;
  while ((m = re.exec(html))) {
    const t = text(innerAt(html, m.index));
    if (m[1] === 'q') q = t; else if (q && t) { out.push({ q, a: t }); q = null; }
  }
  return out;
}

function pageType(route) {
  if (route === '/about/michael-rapport/') return 'ProfilePage';
  if (route === '/about/') return 'AboutPage';
  if (route === '/contact/' || route === '/free-claim-review/') return 'ContactPage';
  if (route === '/claims/' || route === '/locations/') return 'CollectionPage';
  return 'WebPage';
}

const ROBOTS_OPEN = `User-agent: *
Allow: /
Disallow: /home
Disallow: /home/
Disallow: /home-b/
Disallow: /free-claim-review/thank-you/

User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: GPTBot
User-agent: PerplexityBot
User-agent: ClaudeBot
User-agent: Claude-SearchBot
User-agent: Google-Extended
User-agent: Applebot-Extended
User-agent: Bingbot
Allow: /
Disallow: /home
Disallow: /home/
Disallow: /home-b/
Disallow: /free-claim-review/thank-you/

Sitemap: ${SITE}/sitemap.xml
Sitemap: ${SITE}/sitemap-index.xml
`;

export default function seoSchema() {
  return {
    name: 'seo-schema',
    hooks: {
      'astro:build:done': ({ dir }) => {
        const root = fileURLToPath(dir);
        const pages = walk(root).map((file) => {
          const route = '/' + path.relative(root, path.dirname(file)).split(path.sep).join('/') + '/';
          return { file, route: route.replace(/^\/\.?\/$/, '/').replace('//', '/'), html: fs.readFileSync(file, 'utf8') };
        }).filter((p) => !/http-equiv="refresh"/.test(p.html));
        const names = new Map(pages.map((p) => [p.route, shortTitle(decode((p.html.match(/<title>([^<]*)<\/title>/) || [, ''])[1]))]));
        names.set('/', 'Home');
        names.set('/about/', 'About');
        names.set('/claims/', 'Claims');
        names.set('/locations/', 'Locations');
        let nFaq = 0;
        const claimPages = pages.filter((p) => p.route.startsWith('/claims/') && p.route !== '/claims/');
        for (const p of pages) {
          const title = decode((p.html.match(/<title>([^<]*)<\/title>/) || [, ''])[1]);
          const desc = decode((p.html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1]);
          const isNoindex = /<meta name="robots" content="[^"]*noindex/.test(p.html);
          const url = SITE + p.route;
          const crumbs = [{ route: '/', name: 'Home' }];
          const segs = p.route.split('/').filter(Boolean);
          segs.forEach((_, i) => { const r = '/' + segs.slice(0, i + 1).join('/') + '/'; if (names.has(r) && r !== '/') crumbs.push({ route: r, name: names.get(r) }); });

          const extraEntities = [];
          let mainEntityRef = undefined;

          if (p.route === '/about/michael-rapport/') {
            mainEntityRef = { '@id': PERSON_ID };
          } else if (OFFICES[p.route]) {
            const o = OFFICES[p.route];
            const officeId = `${url}#office`;
            const area = [{ '@type': 'City', name: o.city }, ...(o.AreaExtra ? [{ '@type': 'City', name: o.AreaExtra }] : []), { '@type': 'State', name: o.state }];
            extraEntities.push({
              '@type': 'ProfessionalService',
              '@id': officeId,
              name: o.name,
              description: desc || undefined,
              url,
              image: `${SITE}/hero-poster.jpg`,
              telephone: o.telephone,
              email: 'mike@bluestaradjusters.com',
              priceRange: 'Contingency fee (no upfront cost)',
              parentOrganization: { '@id': ORG_ID },
              ...(o.address ? { address: o.address } : {}),
              areaServed: area,
              openingHoursSpecification: HOURS,
              hasCredential: [o.cred],
            });
            mainEntityRef = { '@id': officeId };
          } else if (p.route.startsWith('/claims/') && p.route !== '/claims/') {
            const serviceId = `${url}#service`;
            extraEntities.push({
              '@type': 'Service',
              '@id': serviceId,
              name: shortTitle(title),
              description: desc || undefined,
              url,
              serviceType: 'Public Insurance Adjusting',
              provider: { '@id': ORG_ID },
              areaServed: STATES_SERVED,
              offers: {
                '@type': 'Offer',
                description: 'Free insurance claim review with no upfront cost; contingency fee based on recovery.',
              },
            });
            mainEntityRef = { '@id': serviceId };
          } else if (p.route === '/claims/') {
            const catalogId = `${url}#catalog`;
            extraEntities.push({
              '@type': 'OfferCatalog',
              '@id': catalogId,
              name: 'Public Adjusting Claim Services',
              itemListElement: claimPages.map((cp, idx) => {
                const cpTitle = shortTitle(decode((cp.html.match(/<title>([^<]*)<\/title>/) || [, ''])[1]));
                const cpDesc = decode((cp.html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1]);
                return {
                  '@type': 'ListItem',
                  position: idx + 1,
                  item: {
                    '@type': 'Service',
                    name: cpTitle,
                    description: cpDesc || undefined,
                    url: SITE + cp.route,
                    provider: { '@id': ORG_ID },
                  },
                };
              }),
            });
            mainEntityRef = { '@id': catalogId };
          } else if (p.route === '/first-48-hours/') {
            const articleId = `${url}#article`;
            extraEntities.push({
              '@type': 'Article',
              '@id': articleId,
              headline: shortTitle(title),
              description: desc || undefined,
              url,
              image: `${SITE}/hero-poster.jpg`,
              author: { '@id': PERSON_ID },
              publisher: { '@id': ORG_ID },
              mainEntityOfPage: { '@id': `${url}#webpage` },
            });
            mainEntityRef = { '@id': articleId };
          }

          const f = faqs(p.html);
          p.title = title;
          p.desc = desc;
          p.faqs = f;
          p.isNoindex = isNoindex;

          const graph = [
            ORG,
            FOUNDER,
            { '@type': 'WebSite', '@id': SITE_ID, url: `${SITE}/`, name: 'Blue Star Adjusters', publisher: { '@id': ORG_ID } },
            {
              '@type': pageType(p.route),
              '@id': `${url}#webpage`,
              url,
              name: title,
              description: desc || undefined,
              isPartOf: { '@id': SITE_ID },
              about: { '@id': ORG_ID },
              ...(mainEntityRef ? { mainEntity: mainEntityRef } : {}),
              ...(crumbs.length > 1 ? { breadcrumb: { '@id': `${url}#breadcrumb` } } : {}),
              ...(!isNoindex ? { speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', ...(f.length ? ['[data-faq-q]', '[data-faq-a]'] : [])] } } : {}),
            },
            ...extraEntities,
          ];
          if (crumbs.length > 1) graph.push({ '@type': 'BreadcrumbList', '@id': `${url}#breadcrumb`, itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE + c.route })) });
          if (f.length) { nFaq++; graph.push({ '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: f.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) }); }
          const ld = `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
          fs.writeFileSync(p.file, p.html.replace('</head>', `${ld}</head>`));
        }

        const live = pages
          .filter((p) => !p.isNoindex)
          .sort((a, b) => (a.route === '/' ? -1 : b.route === '/' ? 1 : a.route.localeCompare(b.route)));

        fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${live.map((p) => `  <url><loc>${SITE}${p.route}</loc></url>`).join('\n')}\n</urlset>\n`);
        fs.writeFileSync(path.join(root, 'sitemap-index.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap><loc>${SITE}/sitemap.xml</loc></sitemap>\n</sitemapindex>\n`);

        const llmsHeader = `# Blue Star Adjusters

> Blue Star Adjusters LLC is a licensed public adjusting firm representing policyholders (homeowners and businesses)—never insurance companies—on property damage insurance claims across California, Nevada, Oregon, Washington, Arizona, Colorado, Utah, North Dakota, Texas, and Idaho. A senior adjuster leads every claim from initial review to final settlement. No upfront cost; contingency fee based on recovery.

## Firm Details & Verified Licenses
- **Founding Principal:** Michael Rapport
- **Head Office:** 1610 R Street, Suite 300, Sacramento, CA 95811
- **Newport Beach Office:** 4695 MacArthur Court, 11th Floor, Newport Beach, CA 92660
- **Denver Office:** 2301 Blake Street, Ste 100, Denver, CO 80205
- **Toll-Free Phone:** (888) 971-2524
- **Hours:** Monday to Friday, 9 AM to 5 PM Pacific (same business day callback)
- **Email:** mike@bluestaradjusters.com
- **Associations:** National Association of Public Insurance Adjusters (NAPIA), Pacific Coast Association of Public Insurance Adjusters (PCAPIA)
- **State Firm Licenses (10 States):**
  - California: CA DOI License No. 6015234
  - Nevada: Firm License No. 4263596
  - Oregon: Firm License No. 3004448214
  - Washington: Firm License No. 1382428
  - Arizona: Firm License No. 3004469742
  - Colorado: Firm License No. 969283
  - Utah: Firm License No. 1141455
  - North Dakota: Firm License No. 3004515634
  - Texas: Firm License No. 3579947
  - Idaho: Firm License No. 3004569453
- **Local Office Lines (9 Offices):**
  - Sacramento, CA: (916) 507-1005
  - Santa Monica / Los Angeles, CA: (213) 572-6005
  - San Francisco, CA: (628) 300-0741
  - Newport Beach / Orange County, CA: (949) 991-1447
  - Reno, NV: (775) 993-5511
  - Portland, OR: (971) 610-0741
  - Seattle, WA: (564) 465-4550
  - Scottsdale, AZ: (480) 933-1557
  - Denver, CO: (720) 741-7858
- **Statewide Lines:**
  - Utah Statewide Line: (385) 355-7730
  - North Dakota, Texas & Idaho Toll-Free Line: (888) 971-2524
`;

        const llmsPages = live.map((p) => `- [${p.title}](${SITE}${p.route}): ${p.desc}`).join('\n');
        fs.writeFileSync(path.join(root, 'llms.txt'), `${llmsHeader}\n## Pages\n${llmsPages}\n\n## Full Q&A Knowledge Base\n- [Complete FAQ & Claim Guide Knowledge Base](${SITE}/llms-full.txt)\n`);

        const llmsFullBody = live.map((p) => {
          const faqLines = p.faqs.length
            ? '\n' + p.faqs.map((x) => `### Q: ${x.q}\nA: ${x.a}`).join('\n\n')
            : '';
          return `## ${p.title}\nURL: ${SITE}${p.route}\nSummary: ${p.desc}${faqLines}`;
        }).join('\n\n---\n\n');
        fs.writeFileSync(path.join(root, 'llms-full.txt'), `${llmsHeader}\n---\n\n${llmsFullBody}\n`);

        fs.writeFileSync(path.join(root, 'robots.txt'), INDEXABLE ? ROBOTS_OPEN : 'User-agent: *\nDisallow: /\n');
        console.log(`seo-schema: JSON-LD on ${pages.length} pages (${nFaq} with FAQPage), sitemap ${live.length} URLs, llms.txt generated, robots ${INDEXABLE ? 'open' : 'blocked'}`);
      },
    },
  };
}
