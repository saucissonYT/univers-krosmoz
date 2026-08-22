/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

const storySections = Array.from(document.querySelectorAll('[data-story-era]'));
const compassLinks = Array.from(document.querySelectorAll('[data-compass-era]'));
const backToTop = document.querySelector('.back-to-top');
const eventSearch = document.querySelector('#story-event-search');
const eventOptions = document.querySelector('#story-event-options');

let currentEra = '';
let syncPending = false;

function setEra(era) {
  if (!era || era === currentEra) {
    return;
  }

  currentEra = era;
  document.body.dataset.era = era;

  compassLinks.forEach((link) => {
    link.classList.toggle('active', link.dataset.compassEra === era);
  });
}

function syncReadingState() {
  if (syncPending) {
    return;
  }

  syncPending = true;

  window.requestAnimationFrame(() => {
    syncPending = false;
    const activationPoint = window.innerHeight * 0.48;
    let activeSection = storySections[0];

    storySections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= activationPoint && rect.bottom >= activationPoint * 0.45) {
        activeSection = section;
      }
    });

    setEra(activeSection?.dataset.storyEra || 'krosmoz');

    if (backToTop) {
      backToTop.classList.toggle('is-visible', window.scrollY > 520);
    }
  });
}

window.addEventListener('scroll', syncReadingState, { passive: true });
window.addEventListener('resize', syncReadingState);
window.addEventListener('load', syncReadingState);

if (backToTop) {
  backToTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

function normalizeStoryValue(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('fr-FR');
}

function buildEventTargets() {
  return Array.from(document.querySelectorAll('.story-chapter h2, .story-event-continuation h3'))
    .map((title) => {
      const target = title.closest('.story-chapter, .story-event-continuation');
      const label = title.textContent.trim();

      return target && label ? {
        label,
        key: normalizeStoryValue(label),
        target
      } : null;
    })
    .filter(Boolean);
}

if (eventSearch && eventOptions) {
  const eventTargets = buildEventTargets();

  eventOptions.replaceChildren(...eventTargets.map((eventTarget) => {
    const option = document.createElement('option');
    option.value = eventTarget.label;
    return option;
  }));

  const scrollToEvent = (target) => {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const findEventTarget = (value, allowPartial = false) => {
    const searchKey = normalizeStoryValue(value);

    if (!searchKey) {
      return null;
    }

    return eventTargets.find((eventTarget) => eventTarget.key === searchKey)
      || (allowPartial ? eventTargets.find((eventTarget) => eventTarget.key.includes(searchKey)) : null);
  };

  eventSearch.addEventListener('change', () => {
    const eventTarget = findEventTarget(eventSearch.value, true);

    if (eventTarget) {
      scrollToEvent(eventTarget.target);
    }
  });

  eventSearch.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') {
      return;
    }

    const eventTarget = findEventTarget(eventSearch.value, true);

    if (eventTarget) {
      event.preventDefault();
      scrollToEvent(eventTarget.target);
    }
  });
}

syncReadingState();
