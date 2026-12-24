import { fightTexts } from './content/combat';
import type { SaveGame } from './core/save';
import { createGame } from './game/create-game';
import { downloadSave, readSaveFile } from './storage/save-file';
import { createSaveStore } from './storage/save-store';
import { showFightPanel } from './ui/fight-panel';
import { showGameMenu } from './ui/game-menu';
import { showHeroCreator } from './ui/hero-creator';
import { showMapSource } from './ui/map-source';
import { showReplaceWarning } from './ui/replace-warning';
import './ui/style.css';
import { showTitleScreen } from './ui/title-screen';

const ui = requireElement('ui');
const gameElement = requireElement('game');
const game = createGame(gameElement);
const saves = createSaveStore(() => window.localStorage);

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html is missing the #${id} element`);
  return element;
}

function openTitle(): void {
  const loaded = saves.load();
  const saved = loaded.kind === 'found' ? loaded.save : undefined;
  showTitleScreen(ui, {
    savedHero: saved?.hero,
    saveUnreadable: loaded.kind === 'unreadable',
    onContinue: () => {
      if (saved) play(saved);
    },
    onNewGame: () => {
      confirmReplacing(saved, () => {
        showHeroCreator(ui, {
          onDone: (hero) => {
            play({ hero });
          },
          onBack: openTitle,
        });
      });
    },
    onFile: async (file) => {
      const parsed = await readSaveFile(file);
      if (!parsed.ok) return parsed.problem;
      confirmReplacing(saved, () => {
        play(parsed.save);
      });
      return undefined;
    },
  });
}

/** Goes ahead at once when there is nothing to lose. */
function confirmReplacing(saved: SaveGame | undefined, proceed: () => void): void {
  if (!saved) {
    proceed();
    return;
  }
  showReplaceWarning(ui, {
    heroName: saved.hero.name,
    onBackup: () => {
      downloadSave(saved, new Date());
    },
    onConfirm: proceed,
    onCancel: openTitle,
  });
}

function play(save: SaveGame): void {
  let current = save;
  const menu = showGameMenu(ui, {
    hero: save.hero,
    onBackup: () => {
      downloadSave(current, new Date());
    },
    onToggle: game.setPaused,
  });
  const fight = showFightPanel(ui, game.throwBubble);
  const keep = (next: SaveGame): void => {
    current = next;
    menu.showSaved(saves.store(next));
  };
  // Saved before the city has loaded, so a slow connection cannot cost the player a new hero.
  keep(save);
  game.startWalk({
    look: save.hero.look,
    ...(save.place && { start: save.place }),
    onPlayerMoved: (place) => {
      keep({ ...current, place });
      // Lets browser tests see where the player stands; the canvas itself says nothing.
      gameElement.dataset.player = `${String(place.x)},${String(place.y)}`;
    },
    onFightChanged: (report) => {
      fight.show(report);
    },
    onFightEvent: (event) => {
      if (event.type === 'opponent-gave-up') fight.say(fightTexts.gaveUp[event.opponent.kind]);
      if (event.type === 'hero-tired') fight.say(fightTexts.tired);
    },
  });
}

openTitle();
showMapSource(document.body);
