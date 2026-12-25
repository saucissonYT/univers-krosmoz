/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

const storySections = Array.from(document.querySelectorAll('[data-story-era]'));
const compassLinks = Array.from(document.querySelectorAll('[data-compass-era]'));
const backToTop = document.querySelector('.back-to-top');
const eventPicker = document.querySelector('#story-event-picker');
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

if (eventPicker && eventOptions) {
  const label = eventPicker.querySelector('#story-event-label');

  for (const chapter of storySections) {
    const chapterLink = compassLinks.find((link) => link.dataset.compassEra === chapter.dataset.storyEra);
    const era = chapterLink.textContent.trim();
    const group = document.createElement('div');
    const heading = document.createElement('a');
    heading.className = 'nav-menu-item story-event-era';
    heading.href = '#' + chapter.id;
    heading.textContent = era;
    group.append(heading);

    for (const section of chapter.querySelectorAll('.story-event-continuation')) {
      const title = section.querySelector('h3');
      const link = document.createElement('a');
      link.className = 'nav-menu-item';
      link.href = '#' + title.id;
      const eventTitle = title.textContent.trim();
      const date = section.dataset.storyDate;
      link.dataset.label = (date || era) + ' - ' + eventTitle;
      if (date) {
        const period = document.createElement('span');
        period.className = 'story-event-period';
        period.textContent = date + ' - ';
        link.append(period);
      }
      link.append(eventTitle);
      group.append(link);
    }
    eventOptions.append(group);
  }

  eventOptions.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      label.textContent = link.dataset.label || link.textContent;
      eventPicker.open = false;
    }
  });

}

syncReadingState();
