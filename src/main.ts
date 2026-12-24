import { createGame } from './game/create-game';
import './ui/style.css';
import { showTitleScreen } from './ui/title-screen';

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`index.html is missing the #${id} element`);
  return element;
}

showTitleScreen(requireElement('ui'));
createGame(requireElement('game'));
