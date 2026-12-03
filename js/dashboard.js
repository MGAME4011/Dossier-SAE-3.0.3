// Le tableau de bord : les mesures de notre parcelle, mises à jour toutes les minutes

const statutDonnees = document.querySelector('#statut-donnees');
const tuilesMesures = document.querySelectorAll('.tuile-mesure');
const onglets = document.querySelectorAll('.onglet');

// Les 3 courbes "Évolution" : la mesure de l'API, l'id de sa tuile et son unité
const HISTORIQUES = [
  { sensor: 'soil_EC',      id: 'conductivite',     unite: 'mS/cm' },
  { sensor: 'soil_pore_EC', id: 'conductivite-eau', unite: 'mS/cm' },
  { sensor: 'epsilon',      id: 'permittivite',     unite: '' },
];

// Les limites de chaque mesure (l'humidité et la température sont ajoutées avec les données de l'API)
const LIMITES = {
  soil_pore_EC: { tresBas: 0, bas: 0, haut: 4, tresHaut: 8 },
  soil_EC:      { tresBas: 0, bas: 0, haut: 2, tresHaut: 4 },
  epsilon:      { tresBas: 3, bas: 4, haut: 13, tresHaut: 16 },
};

// Ce qu'on demande à l'API pour chaque onglet
const PERIODES = {
  jour:    { from: '-23h', interval: '1h', court: '24 h' },
  semaine: { from: '-6d',  interval: '1d', court: '7 jours' },
  mois:    { from: '-29d', interval: '1d', court: '30 jours' },
};

const SONDE_MUETTE_MINUTES = 30;

let periode = 'semaine';
let sonde = null;
let derniereMesure = null;

// Lit l'API puis remplit toute la page (rien n'est redessiné si la mesure n'a pas changé)
async function afficherTableauDeBord() {
  try {
    const parcelle = await lireParcelle();
    const plants = await lirePlants(parcelle.plants);
    afficherPlantes(plants);

    const plante = plants[0];
    const heureMesure = plante.soil_status.measured_at;

    if (heureMesure !== derniereMesure) {
      sonde = plante.device.device_id;
      const espece = await lireApi('/species/' + plante.species.slug);
      const temperature = espece.care.soil_temperature_c;
      LIMITES.soil_moisture = limitesHumidite(plante.soil_status);
      LIMITES.soil_temperature = { tresBas: temperature.min - 3, bas: temperature.min, haut: temperature.max, tresHaut: temperature.max + 5 };

      afficherValeurs(plante);
      await preparerChartJs();
      afficherQualite(plante);
      afficherMesuresActuelles(plante);
      await afficherComparaison();
      await dessinerHistoriques();
      document.querySelector('.grille-mesures').setAttribute('aria-busy', 'false');
      derniereMesure = heureMesure;
    }

    verifierSonde(heureMesure);
  } catch (erreur) {
    afficherStatut('Impossible de lire les données du jardin (' + erreur.message + '). Nouvel essai dans 1 minute.');
  }
}

// Affiche un message au-dessus des tuiles
function afficherStatut(message) {
  statutDonnees.textContent = message;
  statutDonnees.hidden = false;
}

// Prévient si la sonde n'a rien envoyé depuis plus de 30 minutes
function verifierSonde(heureMesure) {
  if (!heureMesure) {
    afficherStatut("La sonde n'a encore envoyé aucune mesure.");
    return;
  }
  const minutes = (Date.now() - new Date(heureMesure)) / 60000;
  if (minutes > SONDE_MUETTE_MINUTES) {
    const quand = new Date(heureMesure).toLocaleString('fr-FR',
      { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: FUSEAU });
    afficherStatut('La sonde ne répond plus depuis le ' + quand + ' : les valeurs affichées sont les dernières reçues.');
  } else {
    statutDonnees.hidden = true;
  }
}

// Calcule les limites d'humidité à partir de la zone idéale donnée par l'API
function limitesHumidite(sol) {
  return { tresBas: sol.min - 2, bas: sol.min, haut: sol.max, tresHaut: sol.max + 5 };
}

// Met l'état sur une tuile pour que le CSS la colore (vert, jaune ou rouge)
function mettreEtat(tuile, etat) {
  if (etat) tuile.dataset.etat = etat;
  else delete tuile.dataset.etat;
}

// Affiche une carte par espèce de la parcelle
function afficherPlantes(plants) {
  const cartes = [];
  for (const groupe of regrouperParEspece(plants)) {
    cartes.push(creerCartePlante(groupe));
  }
  document.querySelector('#liste-plantes').replaceChildren(...cartes);
}

// Écrit le gros chiffre de chaque tuile et lui donne la couleur de son état
function afficherValeurs(plante) {
  for (const tuile of tuilesMesures) {
    const mesure = plante.latest.find((m) => m.sensor === tuile.dataset.metric);

    if (!mesure || mesure.v === null) {
      tuile.querySelector('.nombre').textContent = '—';
      tuile.querySelector('.unite').textContent = '';
      mettreEtat(tuile, undefined);
      continue;
    }

    tuile.querySelector('.nombre').textContent = String(mesure.v).replace('.', ',');
    tuile.querySelector('.unite').textContent = mesure.unit || '';
    mettreEtat(tuile, etatMesure(mesure.v, LIMITES[tuile.dataset.metric]));
  }
}

// Renvoie la dernière valeur d'une mesure, ou null si la sonde ne l'a pas envoyée
function derniereValeur(plante, sensor) {
  const mesure = plante.latest.find((m) => m.sensor === sensor);
  if (!mesure) return null;
  return mesure.v;
}

// Efface un ancien graphique pour ne pas montrer une vieille mesure
function effacerGraphique(conteneur) {
  const ancien = Chart.getChart(conteneur.querySelector('canvas'));
  if (ancien) ancien.destroy();
}

// Règle une fois pour toutes la police, les couleurs et les infobulles des graphiques
async function preparerChartJs() {
  await document.fonts.load('600 16px "Bricolage Grotesque"');

  Chart.defaults.font.family = '"Bricolage Grotesque", system-ui, sans-serif';
  Chart.defaults.font.weight = 600;
  Chart.defaults.color = '#f5efe6';
  Chart.defaults.locale = 'fr-FR';
  Chart.defaults.font.size = 16;
  if (window.innerWidth < 768) Chart.defaults.font.size = 14;

  const infobulle = Chart.defaults.plugins.tooltip;
  infobulle.backgroundColor = '#f5efe6';
  infobulle.titleColor = '#2e221c';
  infobulle.bodyColor = '#2e221c';
  infobulle.titleFont = { weight: 600 };
  infobulle.bodyFont = { size: 16, weight: 800 };
  infobulle.padding = 12;
  infobulle.cornerRadius = 12;
  infobulle.displayColors = false;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) Chart.defaults.animation = false;
}

// Remplit la tuile "Qualité du sol" : la phrase et le schéma en 3 zones
function afficherQualite(plante) {
  const etatSol = plante.soil_status;
  document.querySelector('#qualite-titre').textContent = messageSol(etatSol).titre;
  if (etatSol.moisture === null) return;
  dessinerQualiteSol(document.querySelector('#qualite .schema-qualite'), etatSol, LIMITES.soil_moisture);
}

// Affiche l'heure de la mesure, la barre d'humidité et la jauge de température
function afficherMesuresActuelles(plante) {
  document.querySelector('#mise-a-jour').textContent = 'Dernière mesure à ' + heureDeParis(plante.soil_status.measured_at);

  const humidite = derniereValeur(plante, 'soil_moisture');
  const grapheHumidite = document.querySelector('#humidite .graphique');
  if (humidite === null) {
    effacerGraphique(grapheHumidite);
  } else {
    const couleurHumidite = COULEURS_ETAT[document.querySelector('#humidite').dataset.etat];
    dessinerBarreHumidite(grapheHumidite, humidite, plante.soil_status.min, plante.soil_status.max, couleurHumidite);
  }

  const temperature = derniereValeur(plante, 'soil_temperature');
  const jauge = document.querySelector('#temperature .graphique');
  if (temperature === null) {
    effacerGraphique(jauge);
    jauge.querySelector('.jauge-valeur').textContent = '—';
  } else {
    dessinerJaugeTemperature(jauge, temperature, LIMITES.soil_temperature);
  }
}

// Dessine les 3 courbes "Évolution" sur la période de l'onglet choisi
async function dessinerHistoriques() {
  const reglage = PERIODES[periode];
  const evolution = document.querySelector('#evolution');
  evolution.setAttribute('aria-busy', 'true');

  for (const historique of HISTORIQUES) {
    const points = await lireHistorique(sonde, historique.sensor, reglage.from, reglage.interval);

    // Si on a cliqué sur un autre onglet entre-temps, c'est ce nouveau clic qui dessine
    if (PERIODES[periode] !== reglage) return;

    const tuile = document.querySelector('#' + historique.id);
    const couleur = COULEURS_ETAT[tuile.dataset.etat] || '#f5efe6';
    const graphique = tuile.querySelector('.graphique');
    dessinerEvolution(graphique, points, couleur, historique.unite, periode);

    const valeurs = valeursSansTrous(points);
    if (valeurs.length > 0) {
      graphique.setAttribute('aria-label', GRANDEURS[historique.sensor].libelle + ' sur ' + reglage.court +
        ' : entre ' + nombreEnTexte(Math.min(...valeurs)) + ' et ' + nombreEnTexte(Math.max(...valeurs)) + ' ' + historique.unite);
    }
  }

  evolution.setAttribute('aria-busy', 'false');
}

// Compare l'humidité moyenne de cette semaine avec celle de la semaine dernière
async function afficherComparaison() {
  const points = await lireHistorique(sonde, 'soil_moisture', '-14d', '1d');
  const maintenant = points.slice(-7);
  const avant = points.slice(-14, -7);

  const moyenneAvant = calculerMoyenne(avant);
  const moyenneMaintenant = calculerMoyenne(maintenant);

  let titre = 'Sol aussi humide que la semaine dernière';
  if (moyenneMaintenant > moyenneAvant + 0.5) titre = 'Sol plus humide que la semaine dernière';
  if (moyenneMaintenant < moyenneAvant - 0.5) titre = 'Sol plus sec que la semaine dernière';
  if (moyenneAvant === null || moyenneMaintenant === null) titre = 'Pas assez de mesures pour comparer';

  document.querySelector('#comparaison-titre').textContent = titre;
  document.querySelector('#moyenne-avant').textContent = nombreEnTexte(moyenneAvant);
  document.querySelector('#moyenne-maintenant').textContent = nombreEnTexte(moyenneMaintenant);

  const tuile = document.querySelector('#comparaison');
  const etat = etatMesure(moyenneMaintenant, LIMITES.soil_moisture);
  mettreEtat(tuile, etat);
  dessinerComparaison(tuile.querySelector('.graphique'), avant, maintenant, COULEURS_ETAT[etat] || '#f5efe6');
}

// Au clic sur un onglet : on le marque comme choisi et on redessine les courbes
for (const onglet of onglets) {
  onglet.addEventListener('click', () => {
    periode = onglet.dataset.periode;
    for (const autre of onglets) {
      autre.setAttribute('aria-pressed', autre === onglet);
    }
    if (sonde) dessinerHistoriques();
  });
}

afficherTableauDeBord();
setInterval(afficherTableauDeBord, 60 * 1000);
