import { createGame } from './game/create-game';
import { showMapSource } from './ui/map-source';
import './ui/style.css';
import { showTitleScreen } from './ui/title-screen';

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html is missing the #${id} element`);
  return element;
}

const gameElement = requireElement('game');
const game = createGame(gameElement);

showTitleScreen(requireElement('ui'), () => {
  game.startWalk({
    onPlayerMoved: ({ x, y }) => {
      // Lets browser tests see where the player stands; the canvas itself says nothing.
      gameElement.dataset.player = `${String(x)},${String(y)}`;
    },
  });
});
showMapSource(document.body);
