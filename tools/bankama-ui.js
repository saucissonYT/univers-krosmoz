// Fragment intégré à banKama() par l’importeur. Les noms Discord restent du texte.
const trisClassement = {
  succes: ['award', 'Succès', 'Points', 'Points de succès sur ' + nums.format(catalogueSucces.reduce((n, a) => n + a.pts, 0))],
  bans: ['hammer', 'Bots bannis', 'Bans', 'Bots bannis au total'],
  fusions: ['fusion', 'Fusions', 'Fusions', 'Fusions réalisées'],
  songes: ['breche', 'Songes', 'Étage', 'Étage maximal terminé dans les Songes']
};

$('navClassement').onclick = ouvrirClassement;
$('navDiscord').innerHTML = ico('discord');
$('navDiscord').onclick = ouvrirCompte;

function boutonDiscord() {
  const { classe, enabled } = compteBK;
  const connecter = !classe && enabled;
  const bouton = action(classe ? 'Mon compte' : 'Se connecter à Discord',
    connecter ? () => compteBK.choisir('login') : ouvrirCompte, 'secondary bkDiscord');
  bouton.insertAdjacentHTML('afterbegin', icon('discord'));
}

function ouvrirCompte() {
  if (!partiePrete || fiche().controle || reseauBK.bloque) return;
  if (!modal.open) sauvegarderProgression();
  const { user, classe, enabled, scores } = compteBK;
  open('Mon compte', `<section class="bkCompte">
    <div class="bkIdentite">${icon(classe ? 'award' : 'save')}
      <div><small>${classe ? 'Connecté avec Discord' : 'Sauvegarde dans ce navigateur'}</small><strong></strong></div>
    </div>
    <div class="bkExplication"></div>
  </section>`);
  const compte = body.querySelector('.bkCompte');
  compte.querySelector('strong').textContent = user ? user.name : 'Invité';
  const info = compte.querySelector('.bkExplication');
  info.innerHTML = classe
    ? 'Ta progression est sauvegardée sur le serveur. Si tu te déconnectes, ton nom disparaît du classement et <b>tu continues la même partie dans ce navigateur.</b>'
    : '<b>Tu gardes ta progression.</b> Connecte-toi avec Discord pour sauvegarder ta partie sur le serveur et afficher ton pseudo et tes scores au classement.';
  if (patrouilleBK?.game.legacy) {
    info.insertAdjacentHTML('beforeend', '<p class="bkHistorique">Tes anciens progrès sont conservés. Le classement compte les résultats obtenus depuis la mise à jour, même en invité.</p>');
  }
  if (scores && (classe || Object.values(scores).some(Boolean))) {
    const stats = document.createElement('dl');
    stats.className = 'bkScores';
    for (const [cle, [picto, , titre, detail]] of Object.entries(trisClassement)) {
      const bloc = document.createElement('div');
      bloc.title = detail;
      bloc.innerHTML = `<dt>${icon(picto)}${titre}</dt><dd></dd>`;
      bloc.lastElementChild.textContent = nums.format(scores[cle]);
      bloc.dataset.score = cle;
      stats.append(bloc);
    }
    compte.append(stats);
    if (reseauBK.envoi) reseauBK.envoi.then(ok => {
      if (ok && compte.isConnected) for (const bloc of stats.children) {
        bloc.lastElementChild.textContent = nums.format(compteBK.scores[bloc.dataset.score]);
      }
    });
  }
  if (!classe && enabled) {
    boutonDiscord();
  } else if (!classe) {
    info.insertAdjacentHTML('beforeend', '<p class="bkHorsLigne">La connexion Discord est indisponible pour le moment.</p>');
  }
  action('Reprendre la partie', close, !classe && enabled ? 'secondary' : 'primary');
  const liens = document.createElement('div');
  liens.className = 'bkLiens';
  body.append(liens);
  liens.append(action('Voir le classement', ouvrirClassement, 'bkLien'));
  if (classe) liens.append(action('Se déconnecter', () => compteBK.choisir('logout'), 'bkLien'));
}

function ouvrirClassement() {
  if (!partiePrete || fiche().controle || reseauBK.bloque) return;
  const depuisJeu = !modal.open;
  if (depuisJeu) sauvegarderProgression();
  const tris = Object.entries(trisClassement);
  open('Classement', `<section class="bkClassement">
    <div class="bkTris" role="group" aria-label="Classer les joueurs par">
      ${tris.map(([cle, [picto, nom, , detail]]) =>
        `<button data-tri="${cle}" title="${detail}">${icon(picto)}${nom}</button>`).join('')}
    </div>
    <div class="bkCritere"><strong></strong><span>Top 50</span></div>
    <div class="bkListe">
      <table hidden>
        <thead><tr><th scope="col">Rang</th><th scope="col">Joueur</th>
          ${tris.map(([cle, [, , titre, detail]]) =>
            `<th scope="col" data-score="${cle}" title="${detail}">${titre}</th>`).join('')}
        </tr></thead>
        <tbody></tbody>
      </table>
      <div class="bkMessage" role="status"></div>
    </div>
    <div class="bkMaPlace" aria-live="polite"></div>
  </section>`);
  const section = body.querySelector('.bkClassement');
  const liste = section.querySelector('.bkListe');
  const table = liste.querySelector('table');
  const message = liste.querySelector('.bkMessage');
  const place = section.querySelector('.bkMaPlace');
  const boutons = section.querySelectorAll('[data-tri]');
  let requete;
  function ligne(joueur, tri) {
    const tr = document.createElement('tr');
    tr.classList.toggle('bkMoi', joueur.me);
    tr.innerHTML = '<td><span></span></td><th scope="row"><bdi></bdi></th>';
    tr.dataset.rang = joueur.rank;
    tr.querySelector('span').textContent = nums.format(joueur.rank);
    tr.querySelector('bdi').textContent = joueur.name;
    tr.querySelector('th').title = joueur.name;
    for (const [cle] of tris) {
      const td = tr.insertCell();
      td.dataset.score = cle;
      td.classList.toggle('bkTriActif', cle === tri);
      td.textContent = nums.format(joueur[cle]);
    }
    return tr;
  }
  async function charger(tri) {
    requete?.abort();
    requete = new AbortController();
    const { signal } = requete;
    for (const b of boutons) b.setAttribute('aria-pressed', b.dataset.tri === tri);
    for (const th of table.querySelectorAll('th[data-score]')) {
      th.classList.toggle('bkTriActif', th.dataset.score === tri);
      if (th.dataset.score === tri) th.setAttribute('aria-sort', 'descending');
      else th.removeAttribute('aria-sort');
    }
    section.querySelector('.bkCritere strong').textContent = trisClassement[tri][3];
    // Garder les boutons à leur place pendant la requête de tri.
    if (!table.hidden) liste.style.minHeight = liste.offsetHeight + 'px';
    place.textContent = 'Mise à jour du classement…';
    table.hidden = true;
    message.hidden = false;
    message.textContent = 'Chargement du classement…';
    try {
      if (reseauBK.envoi && !await reseauBK.envoi) return;
      if (signal.aborted || !section.isConnected) return;
      const res = await fetch('/api/bankama/ladder?sort=' + tri, { signal, cache: 'no-store' });
      if (!res.ok) throw Error();
      const { rows, me } = await res.json();
      if (signal.aborted || !section.isConnected || !modal.open) return;
      if (!Array.isArray(rows)) throw Error();
      if (rows.length) {
        table.tBodies[0].replaceChildren(...rows.map(joueur => ligne(joueur, tri)));
        table.hidden = false;
        message.hidden = true;
        liste.scrollTop = 0;
      } else {
        message.innerHTML = icon('award') + '<strong>Le podium est libre !</strong>Personne n’est encore classé dans cette catégorie.';
      }
      if (me) {
        place.innerHTML = `${icon('award')} Ton rang <strong></strong><span></span>`;
        place.querySelector('strong').textContent = '№ ' + nums.format(me.rank);
        place.querySelector('span').textContent = trisClassement[tri][2] + ' · ' + nums.format(me[tri]);
      } else if (compteBK.classe) {
        place.textContent = 'Tu n’es pas encore classé dans cette catégorie.';
      } else {
        place.textContent = compteBK.enabled ? 'Connecte-toi avec Discord pour afficher tes scores ici.' :
          'Connecte-toi avec Discord pour apparaître ici. La connexion est temporairement indisponible.';
      }
    } catch {
      if (signal.aborted || !section.isConnected || !modal.open) return;
      table.hidden = true;
      place.textContent = '';
      message.hidden = false;
      message.innerHTML = 'Le classement est indisponible.<button class="bkLien">Réessayer</button>';
      message.querySelector('button').onclick = () => charger(tri);
    } finally {
      if (!signal.aborted) liste.style.minHeight = '';
    }
  }
  for (const b of boutons) b.onclick = () => charger(b.dataset.tri);
  const actions = document.createElement('div');
  actions.className = 'bkActions';
  body.append(actions);
  actions.append(depuisJeu ? action('Reprendre', close, 'secondary') : action('Retour', pause, 'secondary'));
  const inviter = compteBK.enabled && !compteBK.user;
  actions.append(action(inviter ? 'Connexion Discord' : 'Mon compte', ouvrirCompte,
    inviter ? 'secondary bkDiscord' : 'primary'));
  charger('succes');
}
