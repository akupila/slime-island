// Phones keep an old copy of the game for a while. This checks the website for a newer
// version when the game opens (and when you come back to it), and reloads if there is one.
export function watchForUpdates() {
  if (import.meta.env.DEV) return; // not needed while making the game (Vite reloads by itself)
  const mine = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  if (!mine) return;
  const check = async () => {
    try {
      const page = await fetch(location.href.split('#')[0], { cache: 'no-store' });
      const html = await page.text();
      const latest = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/)?.[1];
      if (latest && latest !== mine) {
        // A new address (?v=...) so the phone can't use its old saved copy
        const url = new URL(location.href);
        if (url.searchParams.get('v') === latest) return; // already tried this one
        url.searchParams.set('v', latest);
        location.replace(url.toString());
      }
    } catch {
      // offline or not allowed here: just keep playing
    }
  };
  check();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
}
