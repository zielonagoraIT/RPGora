import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contactAddress } from '../../src/content/contact';
import { news, questTeasers, streetQuests, undergroundQuests } from '../../src/content/site';
import { quests } from '../../src/content/story';
import { prose } from '../../src/site/html';
import { fillPage } from '../../src/site/pages';

const used: string[] = [];
const build = (file: string): string =>
  fillPage(readFileSync(file, 'utf8'), (path) => {
    used.push(path);
    return `./${path}`;
  });
const home = build('index.html');
const parents = build('rodzice.html');
const schools = build('szkoly.html');

describe('the website', () => {
  it('shows every quest once, with the name from the game', () => {
    const shown = [...streetQuests, ...undergroundQuests];
    expect([...shown].sort()).toEqual(quests.map(({ id }) => id).sort());
    for (const { id, name } of quests) {
      expect(home).toContain(`<h3>${prose(name)}</h3>`);
      expect(home).toContain(prose(questTeasers[id].trouble));
    }
    expect(home).toContain(`${String(quests.length)} misji`);
  });

  it('fills all pages completely', () => {
    for (const page of [home, parents, schools]) {
      expect(page).not.toMatch(/<!-- (head|page):/);
      expect(page).not.toMatch(/undefined|\[object/);
      expect(page.match(/<h1>/g)).toHaveLength(1);
      expect(page).toMatch(/<title>.+<\/title>/);
    }
  });

  it('uses only pictures that exist', () => {
    expect(used.length).toBeGreaterThan(5);
    expect(used.filter((path) => !existsSync(`public/${path}`))).toEqual([]);
    expect(existsSync('public/site/og.png')).toBe(true);
  });

  it('leads only to parts of the page that exist', () => {
    for (const [, id = ''] of home.matchAll(/href="#([^"]+)"/g)) {
      expect(home).toContain(`id="${id}"`);
    }
  });

  it('never writes our address out', () => {
    const address = contactAddress();
    expect(address).toMatch(/^[a-z]+@[a-z]+\.[a-z]+$/);
    for (const page of [home, parents, schools]) {
      expect(page).toContain('data-contact');
      expect(page).not.toContain(address);
      expect(page).not.toContain('mailto:');
    }
  });

  it('lists news from the newest', () => {
    const dates = news.map(({ date }) => date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('keeps news few and short', () => {
    expect(news.length).toBeLessThanOrEqual(3);
    for (const { text } of news) expect(text.length).toBeLessThanOrEqual(60);
  });
});
