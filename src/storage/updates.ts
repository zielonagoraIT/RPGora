const TRIED_KEY = 'rpgora.update';

/**
 * The hosting sends no rules for caching, so a browser may show an old page for hours, and a phone
 * keeps an open tab for days. `onUpdate` is called when the server has a newer release than the
 * one that is running, at the start and whenever the player comes back to the tab.
 */
export function watchForUpdates(onUpdate: () => void): void {
  const files = [
    ...document.querySelectorAll('script[type="module"][src], link[rel="stylesheet"][href]'),
  ].map((file) => file.getAttribute('src') ?? file.getAttribute('href') ?? '');

  const check = async (): Promise<void> => {
    try {
      // Goes to the server and replaces the old page in the cache, so that reloading shows the new.
      const response = await fetch(location.pathname, { cache: 'reload' });
      const page = await response.text();
      // A hotel network, for example, answers with a page of its own.
      const isGame = response.ok && page.includes('id="game"');
      if (!isGame || files.every((file) => page.includes(file))) return;
      // Once for each release: reloading again and again would be worse than an old version. Where
      // the browser refuses to remember this, it refuses to save the game too, so nothing reloads.
      if (sessionStorage.getItem(TRIED_KEY) === page) return;
      sessionStorage.setItem(TRIED_KEY, page);
      onUpdate();
    } catch {
      // No connection. The running version is good enough.
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void check();
  });
  void check();
}
