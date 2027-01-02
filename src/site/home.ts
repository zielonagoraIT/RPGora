import { siteTexts } from '../content/site-texts';
import { randomLook, toLook } from '../core/hero';
import { createSaveStore } from '../storage/save-store';
import { prepareContactLinks } from './contact';
import { runMarket } from './market-scene';
import { fillPortraits, showLook } from './portraits';
import './style.css';

/** Everything here is an addition: without it the page can still be read and the game started. */

fillPortraits(document);
prepareContactLinks(document);

/** Unlike anybody on the market square. */
const guest = toLook({ skin: 'peach', hairStyle: 'long', hairColour: 'pink', top: 'yellow' });

const loaded = createSaveStore(() => window.localStorage).load();
const hero = loaded.kind === 'found' ? loaded.save.hero : undefined;
const play = document.getElementById('play');
const playNote = document.getElementById('play-note');
if (hero && play && playNote) {
  play.textContent = siteTexts.playOn;
  const other = document.createElement('a');
  other.href = './graj.html';
  other.textContent = siteTexts.otherSave;
  playNote.replaceChildren(siteTexts.playOnAs(hero.name), document.createElement('br'), other);
}

const market = document.getElementById('market');
if (market instanceof HTMLCanvasElement) runMarket(market, hero?.look ?? guest);

const change = document.getElementById('change-heroes');
if (change) {
  change.hidden = false;
  change.addEventListener('click', () => {
    for (const canvas of document.querySelectorAll<HTMLCanvasElement>('#heroes canvas')) {
      showLook(canvas, randomLook(Math.random));
    }
  });
}

const cellar = document.getElementById('cellar');
const light = document.getElementById('light');
if (cellar && light) {
  cellar.classList.add('unlit');
  cellar.addEventListener('pointermove', ({ clientX, clientY }) => {
    const { left, top } = cellar.getBoundingClientRect();
    cellar.style.setProperty('--x', `${String(clientX - left)}px`);
    cellar.style.setProperty('--y', `${String(clientY - top)}px`);
  });
  light.hidden = false;
  light.addEventListener('click', () => {
    const lit = !cellar.classList.toggle('unlit');
    light.textContent = lit ? siteTexts.underground.dark : siteTexts.underground.light;
    light.setAttribute('aria-pressed', String(lit));
  });
}
