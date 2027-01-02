import { HERO_FRAME_SIZE } from '../core/hero-sprite';
import { links } from '../content/site';
import type { HeroLook } from '../core/hero';

/** Pages are written as HTML at build time, so they can be read before any script runs. */

const entities: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
};
export const escape = (text: string): string =>
  text.replace(/[&<>"]/g, (sign) => entities[sign] ?? sign);

/** Keeps short words such as "i" or "w" from ending a line. */
export const prose = (text: string): string =>
  escape(text).replace(/(?<=^|[\s(„])([aiouwzAIOUWZ]) /g, '$1&nbsp;');

export const each = <Item>(items: readonly Item[], draw: (item: Item) => string): string =>
  items.map(draw).join('\n');

export const paragraph = (text: string, className = ''): string =>
  `<p${className && ` class="${className}"`}>${prose(text)}</p>`;

export const link = (href: string, text: string, className = ''): string =>
  `<a href="${escape(href)}"${className && ` class="${className}"`}>${prose(text)}</a>`;

/** Gets our address from src/site/contact.ts when somebody uses it. */
export const contactLink = (text: string, className = ''): string =>
  `<a href="${links.contact}" data-contact${className && ` class="${className}"`}>${prose(text)}</a>`;

const size = String(HERO_FRAME_SIZE);

/** An empty canvas that src/site/portraits.ts fills. The text beside it says who it is. */
export const portrait = (look: HeroLook): string =>
  `<canvas class="portrait" width="${size}" height="${size}" data-look="${escape(JSON.stringify(look))}" aria-hidden="true"></canvas>`;

/** The address of a file from `public`, with a fingerprint like those in src/core/city-files.ts. */
export type Asset = (path: string) => string;

const dates = new Intl.DateTimeFormat('pl', { day: 'numeric', month: 'long', timeZone: 'UTC' });
export const day = (date: string): string =>
  `<time datetime="${date}">${dates.format(new Date(date))}</time>`;
