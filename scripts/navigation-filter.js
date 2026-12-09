for (const filter of document.querySelectorAll('details.navigation-filter')) {
  filter.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && filter.open) {
      filter.open = false;
      filter.querySelector('summary').focus();
    }
  });
  filter.addEventListener('focusout', (event) => {
    if (event.relatedTarget && !filter.contains(event.relatedTarget)) filter.open = false;
  });
  document.addEventListener('click', (event) => {
    if (!filter.contains(event.target)) filter.open = false;
  });
}
