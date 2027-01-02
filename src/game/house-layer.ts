import type Phaser from 'phaser';
import { DETAIL } from '../core/brush';
import { cityFile, hasCityFile } from '../core/city-files';
import type { CityMap, Position } from '../core/city-map';
import { PIECE, pieceName, piecesNear, type TileArea } from '../core/house-pieces';
import { TILE_SIZE } from '../core/viewport';

/** In tiles. Pieces this far outside the window are loaded, so they are ready when seen. */
const LOAD_MARGIN = 16;
/** Further than this they are forgotten. Much more than above, or a border would load them often. */
const KEEP_MARGIN = 40;
/** In milliseconds, before a piece that could not be loaded is asked for again. */
const RETRY_PAUSE = 3000;

type View = Pick<Phaser.Geom.Rectangle, 'x' | 'y' | 'width' | 'height'>;

/** The houses near the hero. Until a piece arrives, the overview of the district shows below it. */
export class HouseLayer {
  private readonly scene: Phaser.Scene;
  private readonly district: string;
  private readonly map: CityMap;
  private readonly depth: number;
  private readonly drawn = new Map<string, Phaser.Tilemaps.Tilemap>();
  /** When a piece was asked for. */
  private readonly asked = new Map<string, number>();

  constructor(scene: Phaser.Scene, district: string, map: CityMap, depth: number) {
    this.scene = scene;
    this.district = district;
    this.map = map;
    this.depth = depth;
  }

  /** Asks for the pieces around a place, before the scene is created. */
  static preload(
    scene: Phaser.Scene,
    district: { readonly id: string; readonly left: number; readonly top: number },
    { x, y }: Position,
  ): void {
    const place = { left: x - district.left, top: y - district.top, width: 1, height: 1 };
    for (const piece of piecesNear(place, LOAD_MARGIN)) request(scene, district.id, piece);
  }

  /** Call in every frame with what the window shows, in source pixels. */
  update(view: View, now: number): void {
    // The camera knows it only after the first frame.
    if (view.width === 0) return;
    const { left, top } = this.map;
    const area: TileArea = {
      left: view.x / TILE_SIZE - left,
      top: view.y / TILE_SIZE - top,
      width: view.width / TILE_SIZE,
      height: view.height / TILE_SIZE,
    };
    for (const piece of piecesNear(area, LOAD_MARGIN)) this.show(piece, now);
    const near = new Set(piecesNear(area, KEEP_MARGIN).map(pieceName));
    for (const name of [...this.drawn.keys()].filter((known) => !near.has(known))) {
      this.forget(name);
    }
  }

  clear(): void {
    for (const name of [...this.drawn.keys()]) this.forget(name);
  }

  private show(piece: Position, now: number): void {
    const name = pieceName(piece);
    if (this.drawn.has(name)) return;
    if (this.scene.textures.exists(keyOf(this.district, piece))) {
      this.asked.delete(name);
      this.draw(piece);
      return;
    }
    if (now - (this.asked.get(name) ?? -Infinity) < RETRY_PAUSE) return;
    this.asked.set(name, now);
    if (request(this.scene, this.district, piece)) this.scene.load.start();
  }

  private draw(piece: Position): void {
    const { left, top, layers } = this.map;
    const [column, row] = [piece.x * PIECE, piece.y * PIECE];
    const tilemap = this.scene.make.tilemap({
      data: layers.houses
        .slice(row, row + PIECE)
        .map((tiles) => tiles.slice(column, column + PIECE)),
      tileWidth: TILE_SIZE * DETAIL,
      tileHeight: TILE_SIZE * DETAIL,
    });
    const tiles = tilemap.addTilesetImage(keyOf(this.district, piece));
    if (!tiles) throw new Error('A picture of houses is missing');
    tilemap
      .createLayer(0, tiles, (left + column) * TILE_SIZE, (top + row) * TILE_SIZE)
      .setScale(1 / DETAIL)
      .setDepth(this.depth);
    this.drawn.set(pieceName(piece), tilemap);
  }

  private forget(name: string): void {
    this.drawn.get(name)?.destroy();
    this.drawn.delete(name);
    this.scene.textures.remove(`houses-${this.district}-${name}`);
  }
}

const keyOf = (district: string, piece: Position): string =>
  `houses-${district}-${pieceName(piece)}`;

/** False for a piece without houses, which has no picture. */
function request(scene: Phaser.Scene, district: string, piece: Position): boolean {
  const file = `houses/${district}/${pieceName(piece)}.png`;
  if (!hasCityFile(file)) return false;
  scene.load.image(keyOf(district, piece), cityFile(file));
  return true;
}
