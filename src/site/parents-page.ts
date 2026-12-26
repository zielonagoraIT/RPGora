import { links, parentsPage } from '../content/site';
import { siteTexts } from '../content/site-texts';
import { each, link, paragraph, prose } from './html';
import { footer } from './home-page';

export function readForParents(): string {
  const { heading, intro, facts, sections, play, back, contact } = parentsPage;
  return `<a class="skip" href="#content">${siteTexts.skip}</a>
<header class="top">
  <a class="logo" href="./">RPGóra</a>
  <nav>${link('./', back)}</nav>
</header>
<main id="content" class="reading">
  <div class="wrap">
    <h1>${prose(heading)}</h1>
    ${paragraph(intro, 'lead')}
    <dl class="facts">${each(
      facts,
      ({ title, text }) => `<div><dt>${title}</dt><dd>${prose(text)}</dd></div>`,
    )}</dl>
    ${each(
      sections,
      ({ heading: title, paragraphs }) => `<section><h2>${prose(title)}</h2>
      <div>${each(paragraphs, (text) => paragraph(text))}</div></section>`,
    )}
    <p class="next">${link('./graj.html#start', play, 'button')} ${link(links.contact, contact, 'button quiet')}</p>
  </div>
</main>
${footer()}`;
}
