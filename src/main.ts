import type { SaveGame } from './core/save';
import { adventurePlaces } from './content/adventure';
import { createGame } from './game/create-game';
import { startPlay } from './play';
import { readAdventureFile } from './storage/adventure-file';
import { downloadSave, readSaveFile } from './storage/save-file';
import { createSaveStore } from './storage/save-store';
import { watchForUpdates } from './storage/updates';
import { showAdventurePicker } from './ui/adventure-screen';
import { showHeroCreator } from './ui/hero-creator';
import { showMapSource } from './ui/map-source';
import { showReplaceWarning } from './ui/replace-warning';
import './ui/style.css';
import { showTitleScreen } from './ui/title-screen';

const ui = requireElement('ui');
const gameElement = requireElement('game');
const game = createGame(gameElement);
const saves = createSaveStore(() => window.localStorage);
let playing = false;

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html is missing the #${id} element`);
  return element;
}

function start(): void {
  // Going back or reloading later should lead to the title screen as usual.
  history.replaceState(null, '', location.pathname);
  const loaded = saves.load();
  if (loaded.kind === 'found') play(loaded.save);
  else if (loaded.kind === 'empty') createHero();
  else openTitle();
}

function createHero(): void {
  showHeroCreator(ui, {
    onDone: (hero, stats) => {
      play({ hero, stats });
    },
    onBack: openTitle,
  });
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
      confirmReplacing(saved, createHero);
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
  playing = true;
  startPlay({ save, saves, game, gameElement, ui });
}

/** Not finished: no button leads here yet, only the address. */
function openAdventure(): void {
  showAdventurePicker(ui, {
    onFile: (file) => readAdventureFile(file, adventurePlaces),
    onBack: () => {
      history.replaceState(null, '', location.pathname);
      openTitle();
    },
  });
}

/** The home page has its own button to start with, so its visitors skip the title screen. */
if (location.hash === '#start') start();
else if (location.hash === '#przygoda') openAdventure();
else openTitle();
showMapSource(document.body);
watchForUpdates(() => {
  // Every step is saved, so whoever is playing goes on from the same place.
  if (playing) history.replaceState(null, '', '#start');
  location.reload();
});
