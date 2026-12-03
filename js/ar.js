// Mode AR (ar.html) : 3 écrans sur la MÊME page, la caméra reste allumée du début à la fin
//   etat-scan ──(tracker T03 vu)──▶ etat-detecte ──(1,5 s)──▶ etat-donnees
//       ▲─────────────────────(tracker perdu)──────────────────────┘
// Les mesures sont relues toutes les minutes, comme sur le dashboard.
// Scripts nécessaires avant : js/config_API.js (lireApi, formater), js/donnees.js (GRANDEURS, messageSol),
// js/ar-3d.js (les objets 3D : panneau, bulles, étiquettes)

const scene = document.querySelector('a-scene');
const statut = document.querySelector('#statut'); // la bulle verte de l'écran 1
const CONSIGNE = 'Capturez le tracker correspondant à votre parcelle';
const CONSEIL = 'Toujours rien ? Approchez-vous à 40-50 cm du tracker T03, avec assez de lumière, puis reculez doucement.';

// Une bulle 3D par mesure de la sonde (les mêmes mesures que le dashboard) : son icône (un fichier SVG),
// la couleur de l'icône, sa position, et la position du point noir posé sur le tracker (relié à la bulle par un trait).
// Repère du tracker : 1 = largeur du tracker, +Y vers le haut, +Z vers vous,
// -Z derrière le tracker (vers la parcelle). À régler sur place.
// Plus une bulle est LOIN du tracker, plus elle tremble : un petit tremblement du tracker
// devient un grand mouvement au bout du "bras". D'où des z entre -0.5 et -0.8.
const BULLES = [
  { sensor: 'soil_temperature', couleur: '#AECE85', icone: 'assets/icons/healthicons--thermometer.svg',          position: '1.3 1.1 -0.5',   point: '0.35 0.3 0' },
  { sensor: 'soil_moisture',    couleur: '#E7AB78', icone: 'assets/icons/uix-solid--rain-drop.svg',              position: '-1.3 0.8 -0.5',  point: '-0.35 0.3 0' },
  { sensor: 'soil_EC',          couleur: '#DC7571', icone: 'assets/icons/energy-icons--wave-20-bold.svg',        position: '1.3 -0.2 -0.8',  point: '0.35 -0.3 0' },
  { sensor: 'soil_pore_EC',     couleur: '#F2D570', icone: 'assets/icons/icone_conductivite.svg',                position: '-1.3 -0.2 -0.8', point: '-0.35 -0.3 0' },
  { sensor: 'epsilon',          couleur: '#E07A6F', icone: 'assets/icons/garden--lightning-bolt-fill-20.svg',    position: '0.9 1.9 -0.6',   point: '0.2 0.4 0' },
];

// La qualité du sol n'est pas une mesure de capteur : elle a sa propre bulle (en haut à gauche)
const QUALITES = { ok: 'Bonne', dry: 'Sol sec', wet: 'Trop humide' };
const POSITION_QUALITE = '-0.9 1.9 -0.6';
const POINT_QUALITE = '-0.2 0.4 0';
const ICONE_QUALITE = 'assets/icons/at-icons--ground.svg';
const COULEUR_QUALITE = '#F2D570';

let ancreT03 = null;  // l'ancre de NOTRE tracker (créée par creerAncre)
let visible = null;   // le tracker visé en ce moment
let codePlant = null; // le code du 1er plant de T03 (ex. "CIS-03") : on relit ses mesures toutes les minutes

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
  const pack = await lireApi('/ar/packs/' + PACK);
  await scenePrete;

  // Les cartes 3D sont dessinées avec la police du site : elle doit être chargée AVANT
  // de dessiner, sinon le canvas prend une police par défaut (et ne se redessine pas)
  await document.fonts.load('700 20px "Bricolage Grotesque"');
  await document.fonts.load('800 20px "Bricolage Grotesque"');

  for (const cible of pack.targets) {
    scene.append(creerAncre(cible));
  }

  const systeme = scene.systems['mindar-image-system'];
  systeme.imageTargetSrc = pack.mind.file_url;
  systeme.start(); // ← LA CAMÉRA S'ALLUME ICI (le navigateur demande l'autorisation)
  statut.textContent = CONSIGNE;
  setTimeout(conseillerSiRienTrouve, 20 * 1000); // au bout de 20 s sans tracker : un conseil

  // Les mesures de T03, pendant que l'utilisateur vise, puis toutes les minutes
  // (tous les plants de T03 sont mesurés par la même sonde : le 1er suffit)
  const notre = pack.targets.find((cible) => cible.tracker.slug === MON_TRACKER);
  codePlant = notre.plants[0].code;
  await mettreAJourMesures();
  setInterval(mettreAJourMesures, 60 * 1000);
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

    // Écrans 2 et 3 : le panneau d'information EN 3D, sous le tracker (js/ar-3d.js)
    const panneau = creerPanneauEtat();
    panneau.setAttribute('position', '0 -1.2 0.2'); // sous le tracker, un peu vers vous
    panneau.setAttribute('visible', false);

    // Écran 3 : le groupe des bulles, rempli par afficherMesuresAR quand les mesures arrivent
    const bulles = document.createElement('a-entity');
    bulles.setAttribute('class', 'bulles');
    bulles.setAttribute('visible', false);

    ancre.append(cadre, panneau, bulles);
  } else {
    // Les autres parcelles : une étiquette avec leur nom, au-dessus de leur tracker
    ancre.append(creerEtiquette(cible.tracker.group, '0 0.7 0'));
  }

  ancre.addEventListener('targetFound', () => trackerTrouve(cible));
  ancre.addEventListener('targetLost', () => trackerPerdu(cible));
  return ancre;
}

// Relit les dernières mesures de T03 dans l'API et les affiche en 3D
async function mettreAJourMesures() {
  try {
    const plant = await lireApi('/plants/' + codePlant);
    await afficherMesuresAR(plant);
  } catch (erreur) {
    // L'API ne répond pas : on garde les dernières valeurs affichées, et on réessaie dans 1 minute
    statut.textContent = "Les mesures n'ont pas pu être mises à jour : nouvel essai dans 1 minute.";
  }
}

// Met les mesures dans le panneau 3D et dans les bulles 3D
async function afficherMesuresAR(plant) {
  // Le panneau : on remplace l'ancienne carte par une carte avec le message du moment
  const message = messageSol(plant.soil_status); // js/donnees.js
  const panneau = ancreT03.querySelector('.panneau');
  panneau.querySelector('.carte-panneau').remove();
  panneau.append(creerCartePanneau(message.titre, message.conseil));

  // Les bulles : d'abord toutes préparées (dessiner les icônes prend un peu de temps)…
  const nouvelles = [];
  for (const bulle of BULLES) {
    const mesure = plant.latest.find((m) => m.sensor === bulle.sensor);
    const valeur = formater(mesure).replace('.', ','); // js/config_API.js : "11.9 °C" → "11,9 °C", "—" si pas de mesure
    nouvelles.push(await creerBulleAvecIcone(bulle.icone, bulle.couleur, GRANDEURS[bulle.sensor].libelle, valeur, bulle.position));
    nouvelles.push(creerPointAncre(bulle.point, bulle.position));
  }

  // La qualité du sol : une seule bulle, APRÈS la boucle
  const qualite = QUALITES[plant.soil_status.state] || '—';
  nouvelles.push(await creerBulleAvecIcone(ICONE_QUALITE, COULEUR_QUALITE, 'Qualité du sol', qualite, POSITION_QUALITE));
  nouvelles.push(creerPointAncre(POINT_QUALITE, POSITION_QUALITE));

  // … puis elles remplacent les anciennes d'un seul coup : pas de bulles en double, pas de clignotement
  ancreT03.querySelector('.bulles').replaceChildren(...nouvelles);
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

// Le tracker n'a toujours pas été trouvé : on explique quoi faire (au lieu de laisser la même phrase)
function conseillerSiRienTrouve() {
  if (visible === null && document.body.classList.contains('etat-scan')) statut.textContent = CONSEIL;
}

// Le cercle de chargement du viseur (classe "chargement" du body) s'arrête
// quand MindAR est prêt à scanner… ou s'il y a une erreur
function cacherChargement() {
  document.body.classList.remove('chargement');
}
scene.addEventListener('arReady', cacherChargement);

// Caméra refusée ou introuvable : on dit quoi faire
scene.addEventListener('arError', () => {
  cacherChargement();
  statut.textContent = 'Caméra inaccessible : autorisez-la et vérifiez que la page est en HTTPS.';
});

// On quitte la page (bouton retour, autre lien, onglet fermé) : on coupe la caméra.
// Chaque "piste" de la vidéo est un flux de la caméra : on les arrête toutes
function couperCamera() {
  const video = scene.systems['mindar-image-system'].video; // la vidéo de la caméra, créée par MindAR
  if (video && video.srcObject) {
    for (const piste of video.srcObject.getTracks()) piste.stop();
  }
}
window.addEventListener('pagehide', couperCamera);

// Retour sur la page avec le bouton "précédent" du navigateur : la page revient de la mémoire
// avec la caméra coupée. On la recharge pour rallumer la caméra
window.addEventListener('pageshow', (evenement) => {
  if (evenement.persisted) location.reload();
});

demarrerAR().catch((erreur) => {
  cacherChargement();
  statut.textContent = 'Impossible de lancer le mode AR (' + erreur.message + '). Vérifiez la connexion, puis rechargez la page.';
});
