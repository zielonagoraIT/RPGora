import {
  isAdventureFile,
  parseAdventure,
  parsePastedAdventure,
  type Adventure,
  type ParsedAdventure,
} from './core/adventure';
import type { AdventureGame } from './core/adventure-game';
import { LINK_START, openLink, signAdventure } from './core/adventure-link';
import type { SaveGame } from './core/save';
import { adventurePlaces, linkTexts, openProblems, signProblems } from './content/adventure';
import { createGame } from './game/create-game';
import { startPlay } from './play';
import { startAdventure } from './play-adventure';
import { downloadAdventure, readAdventureFile } from './storage/adventure-file';
import { createAdventureStore } from './storage/adventure-store';
import { downloadSave, readSaveFile } from './storage/save-file';
import { createSaveStore } from './storage/save-store';
import { loadTeacherKeys } from './storage/teacher-keys';
import { watchForUpdates } from './storage/updates';
import { showLinkProblem, showOpeningLink } from './ui/adventure-link-screen';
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
const adventures = createAdventureStore(() => window.localStorage, adventurePlaces);
/** Where the address leads after a reload in the middle of a game. */
let goOnAt: '#start' | '#przygoda-dalej' | undefined;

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
      play({ hero, stats, guided: true });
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
    onAdventure:
      unfinishedAdventure() &&
      (() => {
        openAdventure();
      }),
    onFile: async (file) => {
      const parsed = await readSaveFile(file);
      if (!parsed.ok) {
        if (parsed.problem !== 'not-a-save') return parsed.problem;
        const adventure = await readAdventureFile(file, adventurePlaces);
        if (!isAdventureFile(adventure)) return parsed.problem;
        openAdventure(undefined, adventure);
        return undefined;
      }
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
  goOnAt = '#start';
  startPlay({ save, saves, game, gameElement, ui });
}

function unfinishedAdventure(): AdventureGame | undefined {
  const saved = adventures.load();
  return saved && saved.done < saved.adventure.steps.length ? saved : undefined;
}

function openAdventure(linked?: Adventure, opened?: ParsedAdventure): void {
  const saved = unfinishedAdventure();
  showAdventurePicker(ui, {
    linked,
    opened,
    saved: saved
      ? {
          title: saved.adventure.title,
          onContinue: () => {
            playAdventure(saved);
          },
        }
      : undefined,
    onStart: (adventure, role) => {
      const begin = (player: SaveGame): void => {
        playAdventure({ adventure, role, done: 0, player });
      };
      const loaded = saves.load();
      if (loaded.kind === 'found') {
        begin(loaded.save);
        return;
      }
      // This hero lives only in the adventure, so nobody gets an ordinary game by surprise.
      showHeroCreator(ui, {
        onDone: (hero, stats) => {
          begin({ hero, stats });
        },
        onBack: () => {
          openAdventure(linked, opened);
        },
      });
    },
    onFile: (file) => readAdventureFile(file, adventurePlaces),
    onPaste: (text) => parsePastedAdventure(text, adventurePlaces),
    onSaveFile: (adventure) => {
      downloadAdventure(adventure, new Date());
    },
    onLink: async (adventure, code) => {
      const keys = await loadTeacherKeys();
      if (!keys) return { ok: false, problem: linkTexts.offline };
      const made = await signAdventure(adventure, code, keys);
      if (!made.ok) return { ok: false, problem: signProblems[made.problem] };
      return { ok: true, link: `${location.origin}${location.pathname}${made.hash}` };
    },
    onBack: leaveAdventure,
  });
}

function leaveAdventure(): void {
  history.replaceState(null, '', location.pathname);
  openTitle();
}

/** The address stays as it is, so reloading the page opens the same link again. */
async function openLinked(): Promise<void> {
  showOpeningLink(ui);
  const problem = (text: string): void => {
    showLinkProblem(ui, text, { onBack: leaveAdventure });
  };
  const keys = await loadTeacherKeys();
  if (!keys) {
    showLinkProblem(ui, linkTexts.offline, {
      onAgain: () => void openLinked(),
      onBack: leaveAdventure,
    });
    return;
  }
  const opened = await openLink(location.hash, keys);
  if (!opened.ok) {
    problem(openProblems[opened.problem]);
    return;
  }
  const parsed = parseAdventure(opened.text, adventurePlaces);
  if (parsed.ok) openAdventure(parsed.adventure);
  else problem(openProblems.broken);
}

function playAdventure(start: AdventureGame): void {
  goOnAt = '#przygoda-dalej';
  startAdventure({
    ...{ start, game, gameElement, ui },
    store: adventures,
    onEnd: () => {
      // A clean page is the surest way to leave nothing of the adventure behind.
      history.replaceState(null, '', location.pathname);
      location.reload();
    },
  });
}

/** After a new release the adventure goes on by itself. Later reloads ask first. */
function goOnWithAdventure(): void {
  history.replaceState(null, '', '#przygoda');
  const saved = adventures.load();
  if (saved) playAdventure(saved);
  else openAdventure();
}

/** The home page has its own button to start with, so its visitors skip the title screen. */
if (location.hash === '#start') start();
else if (location.hash === '#przygoda') openAdventure();
else if (location.hash === '#przygoda-dalej') goOnWithAdventure();
else if (location.hash.startsWith(LINK_START)) void openLinked();
else openTitle();
// A link opened in a tab that already shows the game changes only the end of the address.
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith(LINK_START)) location.reload();
});
showMapSource(document.body);
watchForUpdates(() => {
  // Every step is saved, so whoever is playing goes on from the same place.
  if (goOnAt) history.replaceState(null, '', goOnAt);
  location.reload();
});
