// Mode AR (ar.html) : 3 écrans sur la MÊME page, la caméra reste allumée du début à la fin
//   etat-scan ──(tracker T03 vu)──▶ etat-detecte ──(1,5 s)──▶ etat-donnees
//       ▲─────────────────────(tracker perdu)──────────────────────┘
// Scripts nécessaires avant : config_API.js, js/donnees.js (GRANDEURS, messageSol),
// js/composants.js (creerPanneauEtat, creerCartePanneau, creerBulle, creerEtiquette)

const scene = document.querySelector('a-scene');
const statut = document.querySelector('#statut'); // la bulle verte de l'écran 1
const CONSIGNE = 'Capturez le tracker correspondant à votre parcelle';

// Où poser les bulles 3D, et leur icône (un emoji, comme sur la maquette).
// Repère du tracker : 1 = largeur du tracker, +Y vers le haut, +Z vers vous,
// -Z derrière le tracker (vers la parcelle). À régler sur place.
// Plus une bulle est LOIN du tracker, plus elle tremble : un petit tremblement du tracker
// devient un grand mouvement au bout du "bras". D'où des z entre -0.5 et -0.8.
const BULLES = [
  { sensor: 'soil_temperature', couleur: '#AECE85', icone: 'assets/icons/healthicons--thermometer.svg',  position: '1.3 1.1 -0.5',   point: '0.35 0.3 0' },
  { sensor: 'soil_moisture',    couleur: '#E7AB78', icone: 'assets/icons/uix-solid--rain-drop.svg',      position: '-1.3 0.8 -0.5',  point: '-0.35 0.3 0' },
  { sensor: 'soil_EC',          couleur: '#DC7571', icone: 'assets/icons/energy-icons--wave-20-bold.svg', position: '1.3 -0.2 -0.8',  point: '0.35 -0.3 0' },
  { sensor: 'soil_pore_EC',     couleur: '#F2D570', icone: 'assets/icons/icone_conductivite.svg',        position: '-1.3 -0.2 -0.8', point: '-0.35 -0.3 0' },
];
const POINT_QUALITE = '0 0.4 0';

// La qualité du sol n'est pas une mesure de capteur : elle a sa propre bulle
const QUALITES = { ok: 'Bonne', dry: 'Sol sec', wet: 'Trop humide' };
const POSITION_QUALITE = '0 1.8 -0.6';
const ICONE_QUALITE = 'assets/icons/at-icons--ground.svg';
const COULEUR_QUALITE = '#F2D570';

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

  // Les mesures de T03 : UNE seule requête, pendant que l'utilisateur vise
  // (tous les plants de T03 sont mesurés par la même sonde : le 1er suffit)
  const notre = pack.targets.find((cible) => cible.tracker.slug === MON_TRACKER);
  const plant = await lireApi('/plants/' + notre.plants[0].code); // 1. on déclare plant
  await remplir(plant);                                           // 2. puis on l'utilise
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
    // Les autres parcelles : une étiquette avec leur nom, au-dessus de leur tracker
    ancre.append(creerEtiquette(cible.tracker.group, '0 0.7 0'));
  }

  ancre.addEventListener('targetFound', () => trackerTrouve(cible));
  ancre.addEventListener('targetLost', () => trackerPerdu(cible));
  return ancre;
}

//PARTIE RESERVEE A LA MISE EN PLACE DES BULLES
function chargerImage(src) {
  return new Promise((ok, echec) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => echec(new Error('Icône introuvable : ' + src));
    img.src = src;
  });
}

// Repeint toutes les parties visibles de l'icône avec une seule couleur
function colorer(img, couleur) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, 256, 256);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = couleur;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

async function creerBulleAvecIcone(icone, couleur, libelle, valeur, position) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 260;
  const ctx = canvas.getContext('2d');

  // Fond arrondi
  ctx.fillStyle = 'rgba(46, 34, 28, 0.92)';
  ctx.beginPath();
  ctx.roundRect(0, 0, 640, 260, 40);
  ctx.fill();

  // Icône à gauche : (x, y, largeur, hauteur)
  const img = await chargerImage(icone);
  ctx.drawImage(colorer(img, couleur), 30, 60, 140, 140);

  // Titre et donnée à droite (le dernier nombre limite la largeur)
  ctx.fillStyle = '#f4d35e';
  ctx.font = '700 44px "Bricolage Grotesque"';
  ctx.fillText(libelle, 200, 105, 410);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 76px "Bricolage Grotesque"';
  ctx.fillText(valeur, 200, 195, 410);

  const bulle = document.createElement('a-image');
  bulle.setAttribute('src', canvas.toDataURL());
  bulle.setAttribute('width', 1.6);
  bulle.setAttribute('height', 0.65);
  bulle.setAttribute('position', position);
  bulle.setAttribute('material', 'transparent: true; shader: flat');
  return bulle;
}

// Un point noir fixé sur le tracker, relié par un trait au bas de sa bulle
function creerPointAncre(positionPoint, positionBulle) {
  const repere = document.createElement('a-entity');

  const point = document.createElement('a-sphere');
  point.setAttribute('radius', 0.05);
  point.setAttribute('color', '#000000');
  point.setAttribute('position', positionPoint);

  const [x, y, z] = positionBulle.split(' ').map(Number);
  const basBulle = x + ' ' + (y - 0.325) + ' ' + z; // 0.325 = moitié de la hauteur d'une bulle

  const trait = document.createElement('a-entity');
  trait.setAttribute('line', 'start: ' + positionPoint + '; end: ' + basBulle + '; color: #000000');

  repere.append(point, trait);
  return repere;
}

// Met les mesures dans le panneau 3D et dans les bulles 3D
 async function remplir(plant) {
  // Le panneau : on remplace la carte "Analyse du sol…" par une carte avec le vrai message
  const message = messageSol(plant.soil_status); // js/donnees.js
  const panneau = ancreT03.querySelector('.panneau');
  panneau.querySelector('.carte-panneau').remove();
  panneau.append(creerCartePanneau(message.titre, message.conseil));

    // Une bulle par mesure
  const groupe = ancreT03.querySelector('.bulles');
  for (const bulle of BULLES) {
    const mesure = plant.latest.find((m) => m.sensor === bulle.sensor);
    const valeur = formater(mesure).replace('.', ',');
    groupe.append(await creerBulleAvecIcone(bulle.icone, bulle.couleur, GRANDEURS[bulle.sensor].libelle, valeur, bulle.position));
    groupe.append(creerPointAncre(bulle.point, bulle.position));
  }

  // La qualité du sol : une seule bulle, APRÈS la boucle
  const qualite = QUALITES[plant.soil_status.state] ?? '-';
  groupe.append(await creerBulleAvecIcone(ICONE_QUALITE, COULEUR_QUALITE, 'Qualité du sol', qualite, POSITION_QUALITE));
  groupe.append(creerPointAncre(POINT_QUALITE, POSITION_QUALITE));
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
