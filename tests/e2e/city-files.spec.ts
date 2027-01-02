import { createHash } from 'node:crypto';
import { expect, test, type Response } from '@playwright/test';
import { enterCity } from './city';

test('every city file is asked for by what is in it, so no old copy can be used', async ({
  page,
}) => {
  const answers: Promise<{ url: string; hash: string }>[] = [];
  const keep = (response: Response): void => {
    if (!new URL(response.url()).pathname.includes('/city/')) return;
    answers.push(
      response.body().then((body) => ({
        url: response.url(),
        hash: createHash('sha256').update(body).digest('hex'),
      })),
    );
  };
  page.on('response', keep);
  await enterCity(page);
  // Houses around the first window arrive when the hero can already walk.
  await page.waitForLoadState('networkidle');
  page.off('response', keep);
  const files = await Promise.all(answers);
  const names = files.map(({ url }) => new URL(url).pathname.split('/').at(-1));
  expect(names).toEqual(
    expect.arrayContaining([
      'old-town.json',
      'old-town-overview.png',
      'tiles.png',
      'sprites.png',
      'sprites.json',
    ]),
  );
  // Only the houses near the start, not the whole district.
  const houses = files.filter(({ url }) => url.includes('/houses/old-town/'));
  expect(houses.length).toBeGreaterThan(3);
  expect(houses.length).toBeLessThan(40);
  for (const { url, hash } of files) {
    const version = new URL(url).searchParams.get('v') ?? '';
    expect(version.length, url).toBeGreaterThan(7);
    expect(hash.startsWith(version), url).toBe(true);
  }
});
