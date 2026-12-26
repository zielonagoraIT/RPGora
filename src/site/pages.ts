import { parentsPage, schoolsPage } from '../content/site';
import { siteTexts } from '../content/site-texts';
import { homePage } from './home-page';
import { escape, type Asset } from './html';
import { readForParents } from './parents-page';
import { readForSchools } from './schools-page';

const ADDRESS = 'https://rpgora.cowzg.pl/';

const pages = {
  home: {
    title: `RPGóra. ${siteTexts.slogan}`,
    description: siteTexts.description,
    address: ADDRESS,
    body: homePage,
  },
  parents: {
    title: parentsPage.title,
    description: parentsPage.description,
    address: `${ADDRESS}rodzice.html`,
    body: readForParents,
  },
  schools: {
    title: schoolsPage.title,
    description: schoolsPage.description,
    address: `${ADDRESS}szkoly.html`,
    body: readForSchools,
  },
};

/** What search engines and messengers show about a page. */
function head({ title, description, address }: (typeof pages)[keyof typeof pages]): string {
  return `<title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}">
    <link rel="canonical" href="${address}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="pl_PL">
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:url" content="${address}">
    <meta property="og:image" content="${ADDRESS}site/og.png">
    <meta name="twitter:card" content="summary_large_image">`;
}

/** Puts the texts in place of the comments in index.html, rodzice.html and szkoly.html. */
export function fillPage(html: string, asset: Asset): string {
  return Object.entries(pages).reduce(
    (filled, [id, page]) =>
      filled
        .replace(`<!-- head:${id} -->`, () => head(page))
        .replace(`<!-- page:${id} -->`, () => page.body(asset)),
    html,
  );
}
