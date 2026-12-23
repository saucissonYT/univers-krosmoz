// Une seule progression. La preuve du dernier état confirmé voyage avec la sauvegarde locale.
const compteBK = {
  enabled: false, user: null, suivi: false, classe: false, scores: null, message: '', blocage: '',
  choisir: choisirModeBK
};
const reseauBK = {
  dev: false, run: '', revision: 0, file: [], envoi: null, demande: false,
  reprise: false, bloque: false, changement: false, horloge: null, proof: null
};
const stockageBloqueBK = 'Impossible d’enregistrer la partie dans ce navigateur. Vérifie l’espace disponible et les autorisations de stockage.';

async function requeteBK(route, contenu, delai = 5000) {
  const controleur = new AbortController();
  const limite = setTimeout(() => controleur.abort(), delai);
  try {
    const options = { cache: 'no-store', signal: controleur.signal, mode: 'same-origin' };
    if (contenu !== undefined) {
      options.method = 'POST';
      options.headers = { 'Content-Type': 'application/json' };
      options.body = contenu;
      options.keepalive = route === 'sync';
    }
    const reponse = await fetch('/api/bankama/' + route, options);
    if (!reponse.ok) {
      const erreur = new Error('Requête Ban’Kama refusée');
      erreur.status = reponse.status;
      erreur.attente = Number(reponse.headers.get('Retry-After')) * 1000;
      throw erreur;
    }
    return await reponse.json();
  } finally {
    clearTimeout(limite);
  }
}

function ecrireSauvegardeBK(sauvegarde, archiver = false) {
  try {
    if (localStorage.getItem(cleLocale) !== dernierEtat) return conflit;
    if (archiver && dernierEtat !== null) {
      localStorage.setItem(cleLocale + ':secours:' + reseauBK.run, dernierEtat);
      compteBK.message = 'Ta sauvegarde de compte la plus récente a été reprise. Une copie de secours de la version locale est conservée dans ce navigateur. ';
    }
    const texte = JSON.stringify(sauvegarde);
    localStorage.setItem(cleLocale, texte);
    dernierEtat = texte;
    return '';
  } catch {
    return stockageBloqueBK;
  }
}

function confirmerSauvegardeBK(etat, son) {
  const jeu = etat.game;
  if (!jeu?.partie || !etat.proof || !etat.run || !Number.isSafeInteger(etat.revision)) {
    return 'La sauvegarde reçue est incomplète. La copie du navigateur a été conservée.';
  }
  // Ne pas recopier les progrès prédits par le client. Seuls les réglages audio sont locaux.
  Object.assign(jeu.partie, preferencesSon(son || jeu.partie));
  reseauBK.run = etat.run;
  const erreur = ecrireSauvegardeBK({
    version: 1, partie: jeu.partie, psFraction: jeu.psFraction,
    attenteSupport: jeu.attenteSupport, proof: etat.proof
  }, etat.conflict === true);
  if (erreur) return erreur;
  reseauBK.proof = etat.proof;
  reseauBK.revision = etat.revision;
  compteBK.scores = etat.scores;
  return '';
}

// Si l’onglet s’est fermé après l’envoi mais avant la réponse, le serveur a
// peut-être déjà avancé. Le même identifiant rend la reprise du lot idempotente.
async function reprendreLotBK(sauvegarde) {
  const { run, revision, id, events } = sauvegarde.pending;
  const contenu = JSON.stringify({ run, revision, id, events, proof: sauvegarde.proof });
  let retour;
  try {
    retour = await requeteBK('sync', contenu);
  } catch (erreur) {
    // Un lot refusé ne modifie pas la sauvegarde. /start vérifiera la preuve précédente.
    if ([409, 422].includes(erreur.status)) return sauvegarde.proof;
    throw erreur;
  }
  if (retour.run !== run || retour.revision !== revision + 1) throw Error();
  compteBK.blocage = confirmerSauvegardeBK(retour, sauvegarde.partie);
  return retour.proof;
}

async function demarrerCompteBK(dev) {
  reseauBK.dev = dev;
  if (dev) return null;
  const url = new URL(location.href);
  const echec = url.searchParams.get('discord') === 'erreur';
  if (url.searchParams.has('classe') || echec) {
    url.searchParams.delete('classe');
    url.searchParams.delete('discord');
    history.replaceState(history.state, '', url);
  }
  if (echec) compteBK.message = 'La connexion à Discord a échoué. ';
  let sauvegarde, verification = false;
  try {
    dernierEtat = localStorage.getItem(cleLocale);
    if (dernierEtat !== null) {
      sauvegarde = JSON.parse(dernierEtat);
      if (sauvegarde?.version !== 1 || !sauvegarde.partie) throw Error();
    }
  } catch {
    // Sans accès au stockage, le jeu local affiche déjà son avertissement.
    if (dernierEtat !== null) compteBK.blocage = illisible;
    return null;
  }
  const signee = sauvegarde && Object.hasOwn(sauvegarde, 'proof');
  try {
    const session = await requeteBK('session');
    compteBK.enabled = session.enabled === true;
    compteBK.user = compteBK.enabled && typeof session.user?.name === 'string' ? session.user : null;
    verification = compteBK.enabled || session.verify === true;
    if (!verification) {
      if (signee) compteBK.blocage = 'La synchronisation est indisponible. Ta dernière sauvegarde est conservée.';
      return null;
    }
    let demande = {};
    if (signee) {
      demande = { proof: sauvegarde.pending && !compteBK.user
        ? await reprendreLotBK(sauvegarde) : sauvegarde.proof };
      if (compteBK.blocage) return null;
    } else if (sauvegarde) {
      const { version, partie, psFraction, attenteSupport } = sauvegarde;
      demande = { legacy: { version, partie, psFraction, attenteSupport } };
    }
    const etat = await requeteBK('start', JSON.stringify(demande));
    compteBK.blocage = confirmerSauvegardeBK(etat, sauvegarde?.partie);
    if (compteBK.blocage === stockageBloqueBK && !signee && !compteBK.user) {
      compteBK.blocage = '';
      compteBK.enabled = false;
      return null;
    }
    if (compteBK.blocage) return null;
    compteBK.suivi = true;
    compteBK.classe = !!compteBK.user;
    reseauBK.horloge = setInterval(synchroniserBK, 4000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) synchroniserBK(); });
    window.addEventListener('pagehide', synchroniserBK);
    window.addEventListener('storage', e => {
      if ((e.key === cleLocale || e.key === null) && e.newValue !== dernierEtat) bloquerCompteBK(conflit);
    });
    return etat.game;
  } catch (erreur) {
    if (erreur.status === 401) compteBK.user = null;
    if (erreur.status === 409 || erreur.status === 422) {
      compteBK.blocage = 'La sauvegarde de ce navigateur n’a pas pu être associée à cette session. Elle reste intacte.';
    } else if (signee || verification) {
      compteBK.blocage = 'Synchronisation indisponible. Ta dernière sauvegarde est conservée.';
    } else {
      compteBK.message = 'Serveur indisponible. Ta progression reste dans ce navigateur. ';
    }
    return null;
  }
}

function statutCompteBK() {
  if (reseauBK.bloque) return 'Synchronisation suspendue.';
  if (reseauBK.reprise) return 'Connexion interrompue. Nouvelle tentative de sauvegarde…';
  if (reseauBK.envoi || reseauBK.file.length) return compteBK.message + 'Synchronisation en cours…';
  return compteBK.message + (compteBK.classe
    ? 'Progression sauvegardée dans ce navigateur et synchronisée avec ton compte Discord.'
    : 'Progression sauvegardée automatiquement dans ce navigateur.');
}

function afficherStatutBK() {
  const statut = $('etatLocal');
  if (statut) statut.textContent = statutCompteBK();
}

function bloquerCompteBK(raison) {
  if (reseauBK.bloque) return;
  reseauBK.bloque = true;
  clearInterval(reseauBK.horloge);
  open('Synchronisation suspendue', '<p role="alert"></p><p>Seules les actions confirmées par le serveur sont enregistrées.</p>', true);
  body.querySelector('[role="alert"]').textContent = raison;
  modal.oncancel = e => e.preventDefault();
  modal.onclick = null;
  action('Recharger la partie', () => location.replace('/bankama'));
  if (compteBK.enabled && !compteBK.user) {
    action('Se connecter avec Discord', () => location.assign('/api/bankama/login'), 'secondary');
  } else if (compteBK.user) {
    action('Se déconnecter', async () => {
      try {
        await requeteBK('logout', '{}');
        location.replace('/bankama');
      } catch {
        body.querySelector('[role="alert"]').textContent = 'Déconnexion impossible pour le moment. Réessaie dans un instant.';
      }
    }, 'secondary');
  }
  action('Retour à Univers-Krosmoz', () => location.assign('/'), 'secondary');
}

function envoyerActionBK(evenement) {
  if (!compteBK.suivi || reseauBK.bloque || sessionDev || vueJoueur) return;
  const file = reseauBK.file;
  const dernier = file.at(-1);
  if (evenement[0] === 't' && dernier?.[0] === 't' && dernier[1] + evenement[1] <= 300) {
    dernier[1] += evenement[1];
    return;
  }
  file.push(evenement[0] === 't' ? ['t', evenement[1]] : evenement);
  if (file.length >= 512) synchroniserBK();
}

function prochainLotBK() {
  // La révision est unique pour cette session de jeu. Figer le lot avant toute attente réseau.
  const { run, revision, file } = reseauBK;
  const id = run + '.' + revision;
  let taille = 0, pas = 0;
  for (const evenement of file) {
    if (evenement[0] === 't') pas += evenement[1];
    if (taille === 512 || pas > 300) break;
    taille++;
  }
  while (taille) {
    const proof = compteBK.classe ? undefined : reseauBK.proof;
    const contenu = JSON.stringify({ run, revision, id, events: file.slice(0, taille), proof });
    if (new TextEncoder().encode(contenu).length <= 64 * 1024) {
      if (!compteBK.classe) {
        const copie = JSON.parse(dernierEtat);
        copie.pending = { run, revision, id, events: file.slice(0, taille) };
        const erreur = ecrireSauvegardeBK(copie);
        if (erreur) {
          bloquerCompteBK(erreur);
          return;
        }
      }
      file.splice(0, taille);
      return contenu;
    }
    taille = Math.floor(taille / 2);
  }
  throw Error('Action trop volumineuse');
}

async function confirmerLotBK(contenu) {
  const limite = Date.now() + 15000;
  let attente = 800;
  while (!reseauBK.bloque && Date.now() < limite) {
    try {
      const retour = await requeteBK('sync', contenu, Math.min(5000, limite - Date.now()));
      if (retour.run !== reseauBK.run || retour.revision !== reseauBK.revision + 1) {
        return bloquerCompteBK('La sauvegarde reçue ne correspond plus à cette partie.');
      }
      if (reseauBK.bloque) return;
      const erreur = confirmerSauvegardeBK(retour, st);
      if (erreur) return bloquerCompteBK(erreur);
      reseauBK.reprise = false;
      return;
    } catch (erreur) {
      if (erreur.status === 401) {
        compteBK.user = null;
        compteBK.classe = false;
        return bloquerCompteBK('Ta session Discord a expiré.');
      }
      if (erreur.status === 409) return bloquerCompteBK('La partie a été reprise ailleurs ou modifiée dans un autre onglet.');
      if (erreur.status >= 400 && erreur.status < 500 && ![408, 429].includes(erreur.status)) {
        return bloquerCompteBK('Le serveur n’a pas pu valider tes dernières actions.');
      }
      // Une réponse peut se perdre après l’écriture. Réessayer à l’identique, sans doubler les gains.
      reseauBK.reprise = true;
      afficherStatutBK();
      const pause = Math.min(limite - Date.now(), Math.max(attente, erreur.attente || 0));
      if (pause > 0) await new Promise(resolve => setTimeout(resolve, pause));
      attente = Math.min(4000, attente * 2);
    }
  }
  bloquerCompteBK('Le serveur ne répond plus depuis 15 secondes.');
}

function synchroniserBK() {
  if (reseauBK.bloque) return Promise.resolve(false);
  if (!compteBK.suivi || sessionDev || vueJoueur) return Promise.resolve(true);
  if (!reseauBK.file.length) {
    if (reseauBK.envoi) return reseauBK.envoi;
    // Changer le volume dans le menu Pause n’émet pas de commande de jeu.
    if (partiePrete) {
      const son = preferencesSon(st), copie = JSON.parse(dernierEtat);
      if (Object.keys(son).some(cle => son[cle] !== copie.partie[cle])) {
        Object.assign(copie.partie, son);
        const erreur = ecrireSauvegardeBK(copie);
        if (erreur) bloquerCompteBK(erreur);
      }
    }
    return Promise.resolve(!reseauBK.bloque);
  }
  // Les appels concurrents partagent le même envoi. Un clic de pause pendant un
  // envoi demande aussi la confirmation des actions reçues depuis son départ.
  reseauBK.demande = true;
  if (reseauBK.envoi) return reseauBK.envoi;
  reseauBK.envoi = (async () => {
    try {
      while (reseauBK.demande && !reseauBK.bloque) {
        const contenu = prochainLotBK();
        if (reseauBK.bloque) return false;
        reseauBK.demande = reseauBK.file.length > 0;
        await confirmerLotBK(contenu);
      }
      return !reseauBK.bloque;
    } catch {
      bloquerCompteBK('La synchronisation des actions a échoué.');
      return false;
    } finally {
      reseauBK.envoi = null;
      afficherStatutBK();
    }
  })();
  afficherStatutBK();
  return reseauBK.envoi;
}

async function choisirModeBK(mode) {
  if (!['login', 'logout'].includes(mode) || reseauBK.dev || sessionDev || vueJoueur ||
      reseauBK.bloque || reseauBK.changement) return;
  reseauBK.changement = true;
  const { oncancel, onclick } = modal;
  try {
    // Garder le jeu suspendu jusqu’à la confirmation du dernier lot ou de la déconnexion.
    if (compteBK.suivi) {
      open('Mon compte', '<p role="status">Synchronisation de ta progression…</p>', true);
      modal.oncancel = e => e.preventDefault();
      modal.onclick = null;
      if (!await synchroniserBK()) return;
    } else {
      sauvegarderProgression();
    }
    if (mode === 'login') return location.assign('/api/bankama/login');
    await requeteBK('logout', '{}');
    location.replace('/bankama');
  } catch {
    modal.oncancel = oncancel;
    modal.onclick = onclick;
    open('Mon compte', '<p>Impossible de changer de compte. Réessaie dans un instant.</p>');
    action('Retour', ouvrirCompte);
  } finally {
    reseauBK.changement = false;
  }
}
