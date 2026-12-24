import type { SaveGame } from './core/save';
import { createGame } from './game/create-game';
import { startPlay } from './play';
import { downloadSave, readSaveFile } from './storage/save-file';
import { createSaveStore } from './storage/save-store';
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
          onDone: (hero, stats) => {
            play({ hero, stats });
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
  startPlay({ save, saves, game, gameElement, ui });
}

openTitle();
showMapSource(document.body);
