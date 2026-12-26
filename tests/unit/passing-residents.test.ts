import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chessResidents } from '../../src/content/chess';
import { districts } from '../../src/content/districts';
import { residents } from '../../src/content/story';
import { decodeCity, isWalkable, withObstacles, type CityFile } from '../../src/core/city-map';
import { isInside } from '../../src/core/districts';
import { FACINGS, neighbour, stepAround, type PlayerPlace } from '../../src/core/movement';

const people = [...residents, ...chessResidents];
const back = { down: 'up', up: 'down', left: 'right', right: 'left' } as const;

describe.each(districts.map((district) => ({ id: district.id, district })))(
  'residents of $id',
  ({ id, district }) => {
    const here = people.filter((person) => isInside(district, person));
    const file = JSON.parse(readFileSync(`public/city/${id}.json`, 'utf8')) as CityFile;
    const map = withObstacles(decodeCity(file), here);

    it.each(
      here.flatMap((person) => FACINGS.map((facing) => ({ name: person.id, person, facing }))),
    )('$name does not stop a hero going $facing', ({ person, facing }) => {
      const start = neighbour(person, back[facing]);
      const past = neighbour(person, facing);
      // Beside a wall or a table there is no way on to begin with.
      if (!isWalkable(map, start) || !isWalkable(map, past)) return;
      let place: PlayerPlace = { ...start, facing };
      for (let count = 0; count < 3; count += 1) place = stepAround(map, place, [facing]);
      const alongX = facing === 'left' || facing === 'right';
      expect(alongX ? place.x : place.y).toBe(alongX ? past.x : past.y);
    });
  },
);
