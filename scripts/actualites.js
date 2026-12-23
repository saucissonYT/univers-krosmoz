(() => {
  const grid = document.querySelector('[data-news-grid]');
  const status = document.querySelector('[data-news-status]');
  const retry = document.querySelector('[data-news-retry]');
  if (!grid || !status || !retry) return;

  const loadNews = async () => {
    grid.setAttribute('aria-busy', 'true');
    status.hidden = false;
    status.textContent = 'Chargement des actualités…';
    retry.hidden = true;
    try {
      const payload = await window.KROSMOZ_NEWS.load();
      const count = window.KROSMOZ_NEWS.render(grid, payload.items);
      status.hidden = count > 0 && !payload.stale;
      status.textContent = count === 0 ? 'Aucune actualité disponible.'
        : payload.stale ? 'Certaines sources sont indisponibles. Leurs dernières annonces restent affichées.' : '';
      retry.hidden = count > 0;
    } catch {
      status.textContent = 'Les actualités sont temporairement indisponibles. Réessayez dans quelques instants.';
      retry.hidden = false;
    } finally {
      grid.setAttribute('aria-busy', 'false');
    }
  };

  retry.addEventListener('click', loadNews);
  loadNews();
})();
