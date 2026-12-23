/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  const pad = (value) => String(value).padStart(2, '0');

  const getTodayKeys = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = pad(today.getMonth() + 1);
    const day = pad(today.getDate());
    return {
      exact: `${year}-${month}-${day}`,
      monthDay: `${month}-${day}`
    };
  };

  const normalizeAssetPath = (assetPath) => {
    if (!assetPath) return '';
    return assetPath.replace(/^(\.\.\/)+assets\//, 'assets/');
  };

  const findTodayMeryde = (records, { exact, monthDay }) => {
    return records.find((record) => record.date === exact)
      || records.find((record) => record.date && record.date.slice(5) === monthDay)
      || records.find((record) => record.date === monthDay);
  };

  const dismiss = (card) => {
    card.classList.add('is-leaving');
    window.setTimeout(() => card.remove(), 520);
  };

  const MOBILE_QUERY = '(max-width: 720px)';

  const renderMeryde = (record) => {
    if (!record || !record.meryde || !record.description) return;

    const card = document.createElement('aside');
    card.className = 'home-meryde-card';
    card.setAttribute('role', 'link');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `Méryde du jour : ${record.meryde}`);

    const image = normalizeAssetPath(record.image);
    // Rend uniquement les deux O consécutifs (ex. GRIDOO) en Cinzel standard,
    // sans changer la police décorative du reste du titre.
    const spacedName = String(record.meryde || '').replace(/([Oo])([Oo])/g, '<span class="meryde-o-gap">$1$2</span>');
    card.innerHTML = `
      <button class="home-meryde-close" type="button" aria-label="Fermer le Méryde du jour"></button>
      ${image ? `<img class="home-meryde-image" src="${image}" alt="" loading="eager" decoding="async">` : ''}
      <div class="home-meryde-copy">
        <span class="home-meryde-kicker">Méryde du jour</span>
        <strong>${spacedName}</strong>
        <blockquote>${record.description}</blockquote>
      </div>
    `;

    document.body.append(card);

    // Desktop : la carte s'affiche directement (comportement existant).
    // Mobile : elle est remplacée par un petit bouton flottant qui ouvre
    // la fiche en popup centrée.
    const mq = window.matchMedia(MOBILE_QUERY);
    let fab = null;

    const removeFab = () => {
      if (fab) {
        fab.remove();
        fab = null;
      }
    };

    const setFabOpen = (open) => {
      card.classList.toggle('is-fab-open', open);
      card.classList.toggle('is-visible', open);
      fab?.querySelector('.home-meryde-fab')?.setAttribute('aria-expanded', String(open));
    };

    const closeMeryde = () => {
      if (mq.matches) {
        setFabOpen(false);
      } else {
        dismiss(card);
      }
    };

    const ensureFab = () => {
      if (fab) return;
      fab = document.createElement('div');
      fab.className = 'home-meryde-fab-wrap';
      const button = document.createElement('button');
      button.className = 'home-meryde-fab';
      button.type = 'button';
      button.setAttribute('aria-label', 'Méryde du jour');
      button.setAttribute('aria-expanded', 'false');
      // L'image du Méryde du jour habille le bouton rond ; on garde ✦ en secours.
      if (image) {
        const fabImage = document.createElement('img');
        fabImage.className = 'home-meryde-fab-image';
        fabImage.src = image;
        fabImage.alt = '';
        fabImage.loading = 'eager';
        fabImage.decoding = 'async';
        button.append(fabImage);
      } else {
        button.textContent = '✦';
      }
      const label = document.createElement('span');
      label.className = 'home-meryde-fab-label';
      label.textContent = 'Méryde du jour';
      fab.append(button, label);
      document.body.append(fab);
      button.addEventListener('click', () => {
        setFabOpen(!card.classList.contains('is-fab-open'));
      });
    };

    const applyMode = () => {
      if (mq.matches) {
        // Mobile : bouton flottant, carte fermée par défaut.
        ensureFab();
        card.classList.remove('is-visible', 'is-fab-open');
      } else {
        // Desktop : carte affichée directement, bouton retiré.
        removeFab();
        card.classList.remove('is-fab-open');
        card.classList.add('is-visible');
      }
    };

    card.addEventListener('click', () => {
      window.location.href = 'pages/almanax/almanax';
    });
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        window.location.href = 'pages/almanax/almanax';
      }
    });
    card.querySelector('.home-meryde-close')?.addEventListener('click', (event) => {
      event.stopPropagation();
      closeMeryde();
    });

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', applyMode);
    }
    applyMode();
  };

  const loadMeryde = async (keys) => {
    // La date de l'accueil est celle du visiteur, même autour de minuit.
    try {
      const response = await fetch(`api/meryde?date=${keys.exact}`, {
        signal: window.AbortSignal?.timeout?.(4000)
      });
      if (response.ok) {
        const { ok, date, record } = await response.json();
        if (ok && date === keys.exact && (record === null || (record?.meryde && record?.description))) {
          return record;
        }
      }
    } catch {
      // Une copie statique ou un serveur plus ancien peut ne pas avoir l'API.
    }
    const response = await fetch('data/almanax/merydes.json', { cache: 'no-store' });
    if (response.ok) return findTodayMeryde(await response.json(), keys);
  };

  const init = async () => {
    try {
      renderMeryde(await loadMeryde(getTodayKeys()));
    } catch {
      // L'accueil reste consultable lorsque les deux sources sont indisponibles.
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
}());
