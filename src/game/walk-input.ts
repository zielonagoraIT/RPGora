import Phaser from 'phaser';
import { directionsTowards, type Facing } from '../core/movement';

const KEYS: Readonly<Record<string, Facing>> = {
  ArrowDown: 'down',
  ArrowUp: 'up',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyS: 'down',
  KeyW: 'up',
  KeyA: 'left',
  KeyD: 'right',
};

/** Keys pressed in a text field or a dialog belong to it, for example arrows between options. */
function isForPage(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement && target.closest('input, textarea, select, dialog') !== null
  );
}

/** What the player wants the hero to do now. */
export interface Wish {
  /** Directions to try, best first. */
  readonly directions: readonly Facing[];
  /** False when the player points at the very next tile, so whatever stands there is the goal. */
  readonly goesFurther: boolean;
}

const further = (directions: readonly Facing[]): Wish => ({ directions, goesFurther: true });

const STEERING = 'steering';

/** Remembers where the joystick points, best direction first, for whichever scene is on. */
export const rememberSteering = (game: Phaser.Game, directions: readonly Facing[]): void => {
  game.registry.set(STEERING, directions);
};

/** Turns held keys, the joystick and a held mouse button into directions to walk in. */
export class WalkInput {
  /** Held directions, the most recent first, so a new key wins over one still held. */
  private held: Facing[] = [];
  /** The last key pressed since the hero last chose a way, even if it was let go at once. */
  private tapped: Facing | undefined;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    window.addEventListener('keydown', this.press);
    window.addEventListener('keyup', this.release);
    // A key let go in another window sends no event here, and the player would walk forever.
    window.addEventListener('blur', this.releaseAll);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('keydown', this.press);
      window.removeEventListener('keyup', this.release);
      window.removeEventListener('blur', this.releaseAll);
    });
  }

  /** Given where the player is drawn in the world. */
  wanted(player: { readonly x: number; readonly y: number }, tileSize: number): Wish {
    // On a slow computer a short press can start and end between two frames.
    const { tapped } = this;
    this.tapped = undefined;
    if (this.held.length > 0) return further(this.held);
    if (tapped) return further([tapped]);
    const steering = this.scene.registry.get(STEERING) as readonly Facing[] | undefined;
    if (steering?.length) return further(steering);
    // Phaser also reports presses outside the canvas, and pressing a button must not walk. Fingers
    // are left to the joystick.
    const pointer = this.scene.input.manager.pointers.find(
      ({ isDown, wasTouch, downElement }) =>
        isDown && !wasTouch && downElement === this.scene.game.canvas,
    );
    if (!pointer) return further([]);
    const target = pointer.positionToCamera(this.scene.cameras.main) as Phaser.Math.Vector2;
    const dx = (target.x - player.x) / tileSize;
    const dy = (target.y - (player.y - tileSize / 2)) / tileSize;
    return {
      directions: directionsTowards(dx, dy),
      goesFurther: Math.max(Math.abs(dx), Math.abs(dy)) >= 1.5,
    };
  }

  private readonly press = (event: KeyboardEvent): void => {
    const facing = KEYS[event.code];
    if (!facing || this.scene.scene.isPaused() || isForPage(event.target)) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    // Repeats count too: a key held while a window closes sends nothing else afterwards.
    if (this.held.includes(facing)) return;
    this.held = [facing, ...this.held];
    this.tapped = facing;
  };

  private readonly release = (event: KeyboardEvent): void => {
    const facing = KEYS[event.code];
    this.held = this.held.filter((other) => other !== facing);
  };

  private readonly releaseAll = (): void => {
    this.held = [];
    this.tapped = undefined;
  };
}
