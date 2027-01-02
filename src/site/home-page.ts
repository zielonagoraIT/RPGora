import { postcards } from '../content/postcards';
import {
  links,
  news,
  type News,
  plans,
  questTeasers,
  shownFacts,
  streetQuests,
  townspeople,
  undergroundQuests,
} from '../content/site';
import { siteTexts as texts } from '../content/site-texts';
import { statTexts } from '../content/stats';
import { quests, type QuestId } from '../content/story';
import { cellarsWithSecrets } from '../content/underground';
import { lookOptions, toLook } from '../core/hero';
import { marketView } from '../core/market';
import {
  contactLink,
  day,
  each,
  escape,
  link,
  paragraph,
  portrait,
  prose,
  type Asset,
} from './html';

/** Opens the saved game, or the hero creator when there is none. See src/main.ts. */
const GAME = './graj.html#start';

export function homePage(asset: Asset): string {
  return `${header()}
<main id="content">
${market(asset)}
${questList()}
${underground(asset)}
${hero()}
${city(asset)}
${notes(asset)}
${studio()}
${updates()}
${parents()}
</main>
${footer()}`;
}

/** On the pages for adults the menu leads only to the other pages. */
export const plainHeader = (): string => `<a class="skip" href="#content">${texts.skip}</a>
<header class="top">
  <a class="logo" href="./">RPGóra</a>
  <nav>${link('./rodzice.html', texts.nav.parents)} ${link('./szkoly.html', texts.nav.schools)}</nav>
</header>`;

const header = (): string => {
  const { nav, skip } = texts;
  return `<a class="skip" href="#content">${skip}</a>
<header class="top">
  <a class="logo" href="./">RPGóra</a>
  <nav>
    ${link('#misje', nav.quests, 'wide')}
    ${link('#podziemia', nav.underground, 'wide')}
    ${link('#nowosci', nav.news, 'wide')}
    ${link('./rodzice.html', nav.parents)}
    ${link('./szkoly.html', nav.schools)}
  </nav>
</header>`;
};

function market(asset: Asset): string {
  const { left, top, width, height } = marketView;
  const people = townspeople
    .map(({ look, x, y }) => ({ look, x: x - left, y: y - top }))
    .filter(({ x, y }) => x >= 0 && x < width && y >= 0 && y < height);
  const { label, hint, throwIt } = texts.market;
  return `<section class="market" style="--picture: url('${asset('city/market.png')}')">
  <canvas id="market" data-people="${escape(JSON.stringify(people))}" data-picture="${asset('city/market.png')}" role="img" aria-label="${escape(label)}"></canvas>
  <div class="opening">
    <p class="stage">${texts.stage}</p>
    <h1>${prose(texts.slogan)}</h1>
    ${paragraph(texts.intro)}
    <p class="play"><a class="button" id="play" href="${GAME}">${texts.play}</a>
    <span id="play-note">${prose(texts.free)}</span></p>
  </div>
  <div class="throwing" id="throwing" hidden>
    <p id="market-note" role="status">${prose(hint)}</p>
    <button type="button" id="throw">${throwIt}</button>
  </div>
</section>`;
}

const teaser = (id: QuestId): string => {
  const { giver, trouble } = questTeasers[id];
  const name = quests.find((quest) => quest.id === id)?.name ?? '';
  return `<li>${portrait(giver.look)}
  <div><h3>${prose(name)}</h3>
  ${paragraph(trouble)}
  ${paragraph(giver.name, 'giver')}</div></li>`;
};

const questList = (): string => `<section class="quests band" id="misje"><div class="wrap">
  <h2>${prose(texts.quests.heading(quests.length))}</h2>
  ${paragraph(texts.quests.intro, 'lead')}
  <ul class="teasers">${each(streetQuests, teaser)}</ul>
</div></section>`;

const underground = (asset: Asset): string => {
  const { heading, intro, picture, light } = texts.underground;
  return `<section class="underground band" id="podziemia"><div class="wrap">
  <h2>${prose(heading)}</h2>
  ${paragraph(intro(cellarsWithSecrets.length), 'lead')}
  <div class="cellar" id="cellar"><img src="${asset('site/cellar.png')}" width="368" height="224" alt="${escape(picture)}" loading="lazy"><div class="dark" aria-hidden="true"></div></div>
  <button type="button" id="light" aria-pressed="false" hidden>${light}</button>
  <ul class="teasers">${each(undergroundQuests, teaser)}</ul>
</div></section>`;
};

/** A few heroes that show how different they can be. */
const crowd = [
  toLook({ skin: 'cocoa', hairStyle: 'long', hairColour: 'pink', top: 'yellow' }),
  toLook({ skin: 'peach', hairStyle: 'fringe', hairColour: 'ginger', top: 'violet' }),
  toLook({ skin: 'honey', hairStyle: 'short', hairColour: 'black', top: 'red', trousers: 'sand' }),
  toLook({ skin: 'porcelain', hairStyle: 'bob', hairColour: 'blue', top: 'white' }),
];

function hero(): string {
  const { heading, intro, change, growth } = texts.hero;
  const ways = Object.values(lookOptions).reduce((all, options) => all * options.length, 1);
  return `<section class="hero band"><div class="wrap">
  <div class="heroes" id="heroes" data-ways="${String(ways)}">${each(crowd, portrait)}</div>
  <div>
    <h2>${prose(heading)}</h2>
    ${paragraph(intro, 'lead')}
    <button type="button" id="change-heroes" hidden>${change}</button>
    <dl>${each(
      Object.values(statTexts),
      ({ name, description }) => `<div><dt>${name}</dt><dd>${prose(description)}</dd></div>`,
    )}</dl>
    ${paragraph(growth)}
  </div>
</div></section>`;
}

function city(asset: Asset): string {
  const { heading, intro, source } = texts.city;
  return `<section class="city band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  ${paragraph(intro, 'lead')}
  <ul class="cards">${each(shownFacts, ({ card, source: { name, url } }) => {
    const postcard = postcards.find(({ id }) => id === card);
    if (!postcard) throw new Error(`There is no postcard ${card}`);
    return `<li><img src="${asset(`city/postcards/${card}.png`)}" width="240" height="160" alt="${escape(postcard.picture)}" loading="lazy">
    <h3>${prose(postcard.name)}</h3>
    ${paragraph(postcard.fact)}
    <p class="source">${source} ${link(url, name)}</p></li>`;
  })}</ul>
</div></section>`;
}

function notes(asset: Asset): string {
  const { heading, intro, wishes, monsters } = texts.notes;
  return `<section class="notes band"><div class="wrap">
  <div><h2>${prose(heading)}</h2>
  ${paragraph(intro, 'lead')}</div>
  <img class="paper" src="${asset('site/notes-wishes.jpg')}" width="900" height="775" alt="${escape(wishes)}" loading="lazy">
  <img class="paper small" src="${asset('site/notes-monsters.jpg')}" width="900" height="406" alt="${escape(monsters)}" loading="lazy">
</div></section>`;
}

function studio(): string {
  const { heading, text, team, other, otherLink } = texts.studio;
  const [before = '', after = ''] = other.split(otherLink);
  return `<section class="studio band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  <div>${paragraph(text, 'lead')}
  <p>${prose(before)}${link(links.otherGame, otherLink)}${prose(after)}</p>
  <p>${link(links.team, team, 'button quiet')}</p></div>
</div></section>`;
}

const newsLine = ({ date, text, milestone }: News): string => {
  const badge = milestone ? `<span class="milestone">${texts.news.milestone}</span>` : '';
  return `<li>${day(date)}<div>${badge}${paragraph(text)}</div></li>`;
};

const updates = (): string => `<section class="updates band" id="nowosci"><div class="wrap">
  <div><h2>${texts.news.heading}</h2>
  <ul class="news">${each(news, newsLine)}</ul></div>
  <div><h2>${texts.news.plans}</h2>
  <dl class="plans">${each(
    plans,
    ({ when, what }) =>
      `<div><dt>${when}</dt>${each(what, (one) => `<dd>${prose(one)}</dd>`)}</div>`,
  )}</dl></div>
</div></section>`;

function parents(): string {
  const { heading, points, adventures, more, schools } = texts.parents;
  return `<section class="parents band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  <ul>${each(points, ({ title, text }) => `<li><h3>${prose(title)}</h3>${paragraph(text)}</li>`)}</ul>
  <div class="adventures"><h3>${prose(adventures.title)}</h3> <span class="stage">${adventures.stage}</span>
  ${paragraph(adventures.text)}</div>
  <p class="next">${link('./rodzice.html', more, 'button')} ${link('./szkoly.html', schools, 'button quiet')}</p>
</div></section>`;
}

export function footer(): string {
  const { contact, map, rights } = texts.end;
  return `<footer class="band"><div class="wrap">
  <p><a class="logo" href="./">RPGóra</a></p>
  <p>${link(GAME, texts.play)} ${link('./rodzice.html', texts.nav.parents)} ${link('./szkoly.html', texts.nav.schools)} ${contactLink(contact)}</p>
  <p>${link(links.map, map)} ${link(links.studio, rights)}</p>
</div></footer>`;
}
