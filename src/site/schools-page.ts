import { lessons, questTeasers, schoolsPage as texts, type Lesson } from '../content/site';
import { quests } from '../content/story';
import { footer, plainHeader } from './home-page';
import { contactLink, each, escape, link, paragraph, portrait, prose, type Asset } from './html';
import { pitch, shortFacts } from './sections';

const create = (): string => link('./graj.html#przygoda', texts.create, 'button');

export const readForSchools = (asset: Asset): string => `${plainHeader()}
<main id="content">
${pitch(texts, create(), asset('site/lesson.png'))}
${pair(asset)}
${steps()}
${readyLessons()}
${shortFacts(texts.facts)}
${invitation()}
</main>
${footer()}`;

function pair(asset: Asset): string {
  const { heading, text, label, question, players, show, answer } = texts.pair;
  return `<section class="pair band"><div class="wrap">
  <div>
    <h2>${prose(heading)}</h2>
    ${paragraph(text, 'lead')}
    ${paragraph(label, 'label')}
    ${paragraph(question)}
    <details><summary>${show}</summary>${paragraph(answer)}</details>
  </div>
  <div class="phones">${each(
    players.map((player, index) => ({ ...player, file: `site/player-${String(index + 1)}.png` })),
    ({ who, clues, file }) => `<figure><figcaption>${prose(who)}</figcaption>
    <img src="${asset(file)}" width="720" height="1120" alt="${escape(clues.join(' '))}" loading="lazy"></figure>`,
  )}</div>
</div></section>`;
}

function steps(): string {
  const { heading, list, code } = texts.steps;
  return `<section class="steps band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  <ol>${each(list, ({ title, text }) => `<li><h3>${prose(title)}</h3>${paragraph(text)}</li>`)}</ol>
  <div class="code"><h3>${prose(code.heading)}</h3>
  ${paragraph(code.text)}
  <p>${contactLink(code.contact)}</p></div>
</div></section>`;
}

function readyLessons(): string {
  const { heading, intro, quest, play } = texts.lessons;
  const lesson = ({ subject, learns, quest: id, task }: Lesson): string => {
    const name = quests.find((one) => one.id === id)?.name ?? '';
    return `<li>${portrait(questTeasers[id].giver.look)}
    <div><h3>${prose(subject)}</h3>
    ${paragraph(task.question, 'quote')}
    ${paragraph(learns)}
    ${paragraph(`${quest} „${name}”`, 'giver')}</div></li>`;
  };
  return `<section class="lessons band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  ${paragraph(intro, 'lead')}
  <ul class="teasers">${each(lessons, lesson)}</ul>
  <p class="next">${link('./graj.html#start', play, 'button quiet')}</p>
</div></section>`;
}

function invitation(): string {
  const { heading, text, contact } = texts.invitation;
  return `<section class="invitation band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  ${paragraph(text, 'lead')}
  <p class="next">${create()} ${contactLink(contact, 'button quiet')}</p>
</div></section>`;
}
