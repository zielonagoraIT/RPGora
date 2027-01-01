import { links, parentsPage } from '../content/site';
import { footer, plainHeader } from './home-page';
import { each, link, paragraph, prose } from './html';

export function readForParents(): string {
  const { heading, intro, facts, sections, play, create, schools, contact } = parentsPage;
  return `${plainHeader()}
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
    <p class="next">${link('./graj.html#start', play, 'button')} ${link('./graj.html#przygoda', create, 'button quiet')} ${link(links.contact, contact, 'button quiet')}</p>
    <p class="next">${link('./szkoly.html', schools)}</p>
  </div>
</main>
${footer()}`;
}
