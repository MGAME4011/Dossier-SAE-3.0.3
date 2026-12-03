// Le mode AR : 3 écrans sur la même page (scan → tracker détecté → mesures), la caméra reste allumée

const scene = document.querySelector('a-scene');
const statut = document.querySelector('#statut');
const CONSIGNE = 'Capturez le tracker correspondant à votre parcelle';
const CONSEIL = 'Toujours rien ? Approchez-vous à 40-50 cm du tracker T03, avec assez de lumière, puis reculez doucement.';

// Une bulle par mesure : son icône, sa position et celle de son point sur le tracker (1 = largeur du tracker)
const BULLES = [
  { sensor: 'soil_temperature', icone: 'assets/icons/healthicons--thermometer.svg',       position: '1.3 1.1 -0.5',   point: '0.35 0.3 0' },
  { sensor: 'soil_moisture',    icone: 'assets/icons/uix-solid--rain-drop.svg',           position: '-1.3 0.8 -0.5',  point: '-0.35 0.3 0' },
  { sensor: 'soil_EC',          icone: 'assets/icons/energy-icons--wave-20-bold.svg',     position: '1.3 -0.2 -0.8',  point: '0.35 -0.3 0' },
  { sensor: 'soil_pore_EC',     icone: 'assets/icons/icone_conductivite.svg',             position: '-1.3 -0.2 -0.8', point: '-0.35 -0.3 0' },
  { sensor: 'epsilon',          icone: 'assets/icons/garden--lightning-bolt-fill-20.svg', position: '0.9 1.9 -0.6',   point: '0.2 0.4 0' },
];

// La bulle "Qualité du sol" n'est pas une mesure de la sonde : elle a ses propres réglages
const QUALITES = { ok: 'Bonne', dry: 'Sol sec', wet: 'Trop humide' };
const POSITION_QUALITE = '-0.9 1.9 -0.6';
const POINT_QUALITE = '-0.2 0.4 0';
const ICONE_QUALITE = 'assets/icons/at-icons--ground.svg';

let ancreT03 = null;
let visible = null;
let codePlant = null;

const scenePrete = new Promise((ok) => {
  if (scene.hasLoaded) ok();
  else scene.addEventListener('loaded', ok, { once: true });
});

// Passe d'un écran à l'autre : 'scan', 'detecte' ou 'donnees'
function changerEtat(etat) {
  document.body.classList.remove('etat-scan', 'etat-detecte', 'etat-donnees');
  document.body.classList.add('etat-' + etat);
  ancreT03.querySelector('.cadre').setAttribute('visible', etat === 'detecte');
  ancreT03.querySelector('.panneau').setAttribute('visible', etat !== 'scan');
  ancreT03.querySelector('.recherche').setAttribute('visible', etat === 'detecte');
  ancreT03.querySelector('.bulles').setAttribute('visible', etat === 'donnees');
}

// Prépare les trackers, allume la caméra, puis lit les mesures toutes les minutes
async function demarrerAR() {
  const pack = await lireApi('/ar/packs/' + PACK);
  await scenePrete;
  await document.fonts.load('700 20px "Bricolage Grotesque"');
  await document.fonts.load('800 20px "Bricolage Grotesque"');

  for (const cible of pack.targets) {
    scene.append(creerAncre(cible));
  }

  const systeme = scene.systems['mindar-image-system'];
  systeme.imageTargetSrc = pack.mind.file_url;
  systeme.start();
  statut.textContent = CONSIGNE;
  setTimeout(conseillerSiRienTrouve, 20 * 1000);

  const notre = pack.targets.find((cible) => cible.tracker.slug === MON_TRACKER);
  codePlant = notre.plants[0].code;
  await mettreAJourMesures();
  setInterval(mettreAJourMesures, 60 * 1000);
}

// Crée l'ancre d'un tracker : cadre, panneau et bulles pour T03, une étiquette pour les autres
function creerAncre(cible) {
  const notre = cible.tracker.slug === MON_TRACKER;

  const ancre = document.createElement('a-entity');
  ancre.setAttribute('mindar-image-target', 'targetIndex: ' + cible.target_index);

  if (notre) {
    ancreT03 = ancre;
    const cadre = document.createElement('a-ring');
    cadre.setAttribute('class', 'cadre');
    cadre.setAttribute('radius-inner', 0.78);
    cadre.setAttribute('radius-outer', 0.85);
    cadre.setAttribute('segments-theta', 4);
    cadre.setAttribute('theta-start', 45);
    cadre.setAttribute('color', '#c9d84e');
    cadre.setAttribute('visible', false);

    const panneau = creerPanneauEtat();
    panneau.setAttribute('position', '0 -1.2 0.2');
    panneau.setAttribute('visible', false);

    const bulles = document.createElement('a-entity');
    bulles.setAttribute('class', 'bulles');
    bulles.setAttribute('visible', false);

    ancre.append(cadre, panneau, bulles);
  } else {
    ancre.append(creerEtiquette(cible.tracker.group, '0 0.7 0'));
  }

  ancre.addEventListener('targetFound', () => trackerTrouve(cible));
  ancre.addEventListener('targetLost', () => trackerPerdu(cible));
  return ancre;
}

// Relit les mesures de T03 dans l'API et les affiche
async function mettreAJourMesures() {
  try {
    const plant = await lireApi('/plants/' + codePlant);
    await afficherMesuresAR(plant);
  } catch (erreur) {
    statut.textContent = "Les mesures n'ont pas pu être mises à jour : nouvel essai dans 1 minute.";
  }
}

// Remplace le panneau et toutes les bulles par les nouvelles mesures
async function afficherMesuresAR(plant) {
  const message = messageSol(plant.soil_status);
  const panneau = ancreT03.querySelector('.panneau');
  panneau.querySelector('.carte-panneau').remove();
  panneau.append(creerCartePanneau(message.titre, message.conseil));

  const nouvelles = [];
  for (const bulle of BULLES) {
    const mesure = plant.latest.find((m) => m.sensor === bulle.sensor);
    const valeur = formater(mesure).replace('.', ',');
    nouvelles.push(await creerBulleAvecIcone(bulle.icone, GRANDEURS[bulle.sensor].libelle, valeur, bulle.position));
    nouvelles.push(creerPointAncre(bulle.point, bulle.position));
  }

  const qualite = QUALITES[plant.soil_status.state] || '—';
  nouvelles.push(await creerBulleAvecIcone(ICONE_QUALITE, 'Qualité du sol', qualite, POSITION_QUALITE));
  nouvelles.push(creerPointAncre(POINT_QUALITE, POSITION_QUALITE));

  ancreT03.querySelector('.bulles').replaceChildren(...nouvelles);
}

// Un tracker est vu : si c'est T03, on montre le cadre puis les mesures
function trackerTrouve(cible) {
  visible = cible;
  if (cible.tracker.slug !== MON_TRACKER) {
    statut.textContent = 'Ça, c\'est ' + cible.tracker.name + ' : visez le tracker de la parcelle T03';
    return;
  }
  changerEtat('detecte');
  setTimeout(() => { if (visible === cible) changerEtat('donnees'); }, 1500);
}

// Le tracker est perdu : retour à l'écran de scan
function trackerPerdu(cible) {
  if (visible !== cible) return;
  visible = null;
  statut.textContent = CONSIGNE;
  changerEtat('scan');
}

// Donne un conseil si aucun tracker n'a été trouvé
function conseillerSiRienTrouve() {
  if (visible === null && document.body.classList.contains('etat-scan')) statut.textContent = CONSEIL;
}

// Arrête le cercle de chargement du viseur
function cacherChargement() {
  document.body.classList.remove('chargement');
}
scene.addEventListener('arReady', cacherChargement);

scene.addEventListener('arError', () => {
  cacherChargement();
  statut.textContent = 'Caméra inaccessible : autorisez-la et vérifiez que la page est en HTTPS.';
});

// Coupe la caméra quand on quitte la page
function couperCamera() {
  const video = scene.systems['mindar-image-system'].video;
  if (video && video.srcObject) {
    for (const piste of video.srcObject.getTracks()) piste.stop();
  }
}
window.addEventListener('pagehide', couperCamera);

// Retour avec le bouton "précédent" : on recharge pour rallumer la caméra
window.addEventListener('pageshow', (evenement) => {
  if (evenement.persisted) location.reload();
});

demarrerAR().catch((erreur) => {
  cacherChargement();
  statut.textContent = 'Impossible de lancer le mode AR (' + erreur.message + '). Vérifiez la connexion, puis rechargez la page.';
});
