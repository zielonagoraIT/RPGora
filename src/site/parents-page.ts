import { parentsPage as texts, questTeasers } from '../content/site';
import { footer, plainHeader } from './home-page';
import { contactLink, each, escape, link, paragraph, portrait, prose, type Asset } from './html';
import { pitch, shortFacts } from './sections';

const play = (): string => link('./graj.html#start', texts.play, 'button');

export const readForParents = (asset: Asset): string => `${plainHeader()}
<main id="content">
${pitch(texts, play(), asset('site/market.png'))}
${learning()}
${toys(asset)}
${shortFacts(texts.facts)}
${adventures()}
${studio()}
</main>
${footer()}`;

function learning(): string {
  const { heading, intro, list } = texts.learning;
  return `<section class="learning band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  ${paragraph(intro, 'lead')}
  <ul class="teasers">${each(
    list,
    ({ quest, title, text }) => `<li>${portrait(questTeasers[quest].giver.look)}
    <div><h3>${prose(title)}</h3>${paragraph(text)}</div></li>`,
  )}</ul>
</div></section>`;
}

function toys(asset: Asset): string {
  const { heading, text, picture } = texts.toys;
  return `<section class="pair band"><div class="wrap">
  <div><h2>${prose(heading)}</h2>
  ${paragraph(text, 'lead')}</div>
  <img src="${asset('site/bubbles.png')}" width="1200" height="960" alt="${escape(picture)}" loading="lazy">
</div></section>`;
}

function adventures(): string {
  const { heading, text, create, others } = texts.adventures;
  return `<section class="steps band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  ${paragraph(text, 'lead')}
  <p class="next">${link('./graj.html#przygoda', create, 'button quiet')}</p>
  <div class="code"><h3>${prose(others.heading)}</h3>
  ${paragraph(others.text)}</div>
</div></section>`;
}

function studio(): string {
  const { heading, text, beta, contact, schools } = texts.studio;
  return `<section class="invitation band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  ${paragraph(text, 'lead')}
  ${paragraph(beta, 'lead')}
  <p class="next">${play()} ${contactLink(contact, 'button quiet')}</p>
  <p class="next">${link('./szkoly.html', schools)}</p>
</div></section>`;
}
