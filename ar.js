// Mode AR (ar.html) : 3 écrans sur la MÊME page, la caméra reste allumée du début à la fin
//   etat-scan ──(tracker T03 vu)──▶ etat-detecte ──(1,5 s)──▶ etat-donnees
//       ▲─────────────────────(tracker perdu)──────────────────────┘
// Scripts nécessaires avant : config_API.js, js/donnees.js (GRANDEURS, messageSol),
// js/composants.js (creerPanneauEtat, creerBulleMesure, sansAccents)

const scene = document.querySelector('a-scene');
const statut = document.querySelector('#statut'); // la bulle verte de l'écran 1
const CONSIGNE = 'Capturez le tracker correspondant à votre parcelle';

// Où poser les 3 bulles 3D. Repère du tracker : 1 = largeur du tracker,
// +Y vers le haut, +Z vers vous, -Z derrière le tracker (vers la parcelle). À régler sur place.
const BULLES = [
  { sensor: 'soil_temperature', position: '1.3 1.2 -1' },
  { sensor: 'soil_moisture',    position: '-1.3 0.8 -1' },
  { sensor: 'soil_EC',          position: '1.2 -0.2 -1.5' },
  { sensor: 'soil_pore_EC',     position: '-1.2 -0.2 -1.5' }, // nouvelle
];

// La qualité du sol n'est pas une mesure de capteur : elle a sa propre bulle
const QUALITES = { ok: 'Bonne', dry: 'Sol sec', wet: 'Trop humide' };
const POSITION_QUALITE = '0 1.8 -1.2';

let ancreT03 = null; // l'ancre de NOTRE tracker (créée par creerAncre)
let visible = null;  // le tracker visé en ce moment

const scenePrete = new Promise((ok) => {
  if (scene.hasLoaded) ok();
  else scene.addEventListener('loaded', ok, { once: true });
});

// Changer d'écran : la classe du <body> cache/affiche l'écran 1 (HTML),
// "visible" cache/affiche les objets 3D accrochés au tracker (écrans 2 et 3)
function changerEtat(etat) {
  document.body.classList.remove('etat-scan', 'etat-detecte', 'etat-donnees');
  document.body.classList.add('etat-' + etat);
  ancreT03.querySelector('.cadre').setAttribute('visible', etat === 'detecte');
  ancreT03.querySelector('.panneau').setAttribute('visible', etat !== 'scan');
  ancreT03.querySelector('.recherche').setAttribute('visible', etat === 'detecte');
  ancreT03.querySelector('.bulles').setAttribute('visible', etat === 'donnees');
}

async function demarrerAR() {
  // Le pack : un seul .mind qui contient tous les trackers, et la liste des trackers
  // dans le même ordre (target_index 0, 1, 2…)
  const pack = await lireApi('/ar/packs/' + PACK);
  await scenePrete;

  for (const cible of pack.targets) {
    scene.append(creerAncre(cible));
  }

  const systeme = scene.systems['mindar-image-system'];
  systeme.imageTargetSrc = pack.mind.file_url;
  systeme.start(); // ← LA CAMÉRA S'ALLUME ICI (le navigateur demande l'autorisation)
  statut.textContent = CONSIGNE;

  // Les mesures de T03 : UNE seule requête, pendant que l'utilisateur vise
  // (tous les plants de T03 sont mesurés par la même sonde : le 1er suffit)
  const notre = pack.targets.find((cible) => cible.tracker.slug === MON_TRACKER);
  const plant = await lireApi('/plants/' + notre.plants[0].code);
  remplir(plant);
}

// Repère d'une ancre : origine au centre du tracker, largeur du tracker = 1, +Z sort du bois
function creerAncre(cible) {
  const notre = cible.tracker.slug === MON_TRACKER;

  const ancre = document.createElement('a-entity');
  ancre.setAttribute('mindar-image-target', 'targetIndex: ' + cible.target_index);

  if (notre) {
    ancreT03 = ancre;

    // Écran 2 : cadre carré autour du tracker (un anneau à 4 côtés = un carré)
    const cadre = document.createElement('a-ring');
    cadre.setAttribute('class', 'cadre');
    cadre.setAttribute('radius-inner', 0.78);
    cadre.setAttribute('radius-outer', 0.85);
    cadre.setAttribute('segments-theta', 4);
    cadre.setAttribute('theta-start', 45);
    cadre.setAttribute('color', '#c9d84e'); // --anis
    cadre.setAttribute('visible', false);

    // Écrans 2 et 3 : le panneau d'information EN 3D, sous le tracker (js/composants.js)
    const panneau = creerPanneauEtat();
    panneau.setAttribute('position', '0 -1.2 0.2'); // sous le tracker, un peu vers vous
    panneau.setAttribute('visible', false);

    // Écran 3 : le groupe des bulles, rempli par remplir() quand les mesures arrivent
    const bulles = document.createElement('a-entity');
    bulles.setAttribute('class', 'bulles');
    bulles.setAttribute('visible', false);

    ancre.append(cadre, panneau, bulles);
  } else {
    // Les autres parcelles : un bandeau avec leur nom (comme dans le code d'origine)
    const bandeau = document.createElement('a-plane');
    bandeau.setAttribute('width', 1);
    bandeau.setAttribute('height', 0.25);
    bandeau.setAttribute('position', '0 0.65 0');
    bandeau.setAttribute('color', '#0e1512');
    bandeau.setAttribute('opacity', 0.85);

    const texte = document.createElement('a-text');
    texte.setAttribute('value', sansAccents(cible.tracker.group));
    texte.setAttribute('align', 'center');
    texte.setAttribute('width', 0.95);
    texte.setAttribute('wrap-count', 30);
    texte.setAttribute('position', '0 0.65 0.01');

    ancre.append(bandeau, texte);
  }

  ancre.addEventListener('targetFound', () => trackerTrouve(cible));
  ancre.addEventListener('targetLost', () => trackerPerdu(cible));
  return ancre;
}

// Met les mesures dans le panneau 3D et dans les bulles 3D
function remplir(plant) {
  const message = messageSol(plant.soil_status); // js/donnees.js
  ancreT03.querySelector('.titre-sol').setAttribute('value', sansAccents(message.titre));
  ancreT03.querySelector('.conseil-sol').setAttribute('value', sansAccents(message.conseil));
  const groupe = ancreT03.querySelector('.bulles');
  for (const bulle of BULLES) {
    const mesure = plant.latest.find((m) => m.sensor === bulle.sensor);
    groupe.append(creerBulleMesure(GRANDEURS[bulle.sensor].libelle, mesure, bulle.position));
    const qualite = QUALITES[plant.soil_status.state] ?? '-';
    groupe.append(creerBulle('Qualité du sol', qualite, POSITION_QUALITE));
  }
}

function trackerTrouve(cible) {
  visible = cible;
  if (cible.tracker.slug !== MON_TRACKER) { // un autre tracker du jardin : on reste sur l'écran 1
    statut.textContent = 'Ça, c\'est ' + cible.tracker.name + ' : visez le tracker de la parcelle T03';
    return;
  }
  changerEtat('detecte');                                                     // écran 2
  setTimeout(() => { if (visible === cible) changerEtat('donnees'); }, 1500); // écran 3
}

function trackerPerdu(cible) {
  if (visible !== cible) return;
  visible = null;
  statut.textContent = CONSIGNE;
  changerEtat('scan');                                                        // retour écran 1
}

// Le cercle de chargement du viseur (classe "chargement" du body) s'arrête
// quand MindAR est prêt à scanner… ou s'il y a une erreur
function finChargement() {
  document.body.classList.remove('chargement');
}
scene.addEventListener('arReady', finChargement);

scene.addEventListener('arError', () => {
  finChargement();
  statut.textContent = 'Caméra inaccessible : autorisez-la et vérifiez que la page est en HTTPS.';
});

demarrerAR().catch((erreur) => {
  finChargement();
  statut.textContent = 'Erreur : ' + erreur.message;
});
