import { texts } from '../content/pl';

/** The map licence requires this credit to stay visible, also during the game. */
export function showMapSource(root: HTMLElement): void {
  const link = document.createElement('a');
  link.className = 'map-source';
  link.href = 'https://www.openstreetmap.org/copyright';
  link.target = '_blank';
  link.rel = 'noopener';
  link.textContent = texts.mapSource;
  root.append(link);
}
