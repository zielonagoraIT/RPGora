import { createHash } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { enterCity } from './city';

test('every city file is asked for by what is in it, so no old copy can be used', async ({
  page,
}) => {
  const answers: Promise<{ url: string; hash: string }>[] = [];
  page.on('response', (response) => {
    if (!new URL(response.url()).pathname.includes('/city/')) return;
    answers.push(
      response.body().then((body) => ({
        url: response.url(),
        hash: createHash('sha256').update(body).digest('hex'),
      })),
    );
  });
  await enterCity(page);
  const files = await Promise.all(answers);
  const names = files.map(({ url }) => new URL(url).pathname.split('/').at(-1));
  expect(names).toEqual(
    expect.arrayContaining([
      'old-town.json',
      'old-town-houses.png',
      'tiles.png',
      'sprites.png',
      'sprites.json',
    ]),
  );
  for (const { url, hash } of files) {
    const version = new URL(url).searchParams.get('v') ?? '';
    expect(version.length, url).toBeGreaterThan(7);
    expect(hash.startsWith(version), url).toBe(true);
  }
});
