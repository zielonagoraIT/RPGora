import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { districts } from '../../src/content/districts';
import { postcards } from '../../src/content/postcards';
import { cityFile } from '../../src/core/city-files';

describe('the address of a city file', () => {
  it('changes with what is in the file', () => {
    const names = [
      'cellar-sign.png',
      'tiles.png',
      'sprites.png',
      'sprites.json',
      ...districts.flatMap(({ id }) => [`${id}.json`, `${id}-houses.png`, `${id}-overview.png`]),
      ...postcards.map(({ id }) => `postcards/${id}.png`),
    ];
    for (const name of names) {
      const hash = createHash('sha256')
        .update(readFileSync(`public/city/${name}`))
        .digest('hex');
      const [path, version = ''] = cityFile(name).split('?v=');
      expect(path).toBe(`city/${name}`);
      expect(version.length, name).toBeGreaterThan(7);
      expect(hash.startsWith(version), name).toBe(true);
    }
  });

  it('is not given for a file that does not exist', () => {
    expect(() => cityFile('moon.png')).toThrow('moon.png');
  });
});
