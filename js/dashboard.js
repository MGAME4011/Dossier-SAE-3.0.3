// Tableau de bord (dashboard.html) : les données de notre parcelle, à partir de son slug (MON_TRACKER).
// Tout vient de l'API, rien n'est écrit en dur. Étapes :
//   1. lire la parcelle, puis la fiche de chacune de ses plantes
//   2. afficher toutes les plantes (une carte par espèce, avec son propre verdict)
//   3. remplacer les "—" par les dernières mesures et dessiner les graphiques
//   4. recommencer toutes les minutes, sans recharger la page
// Scripts nécessaires avant celui-ci : js/config_API.js, js/donnees.js, js/composants.js,
// Chart.js et les fichiers de js/graphiques/

const statutDonnees = document.querySelector('#statut-donnees');  // le message au-dessus des tuiles
const tuilesMesures = document.querySelectorAll('.tuile-mesure'); // les tuiles avec un gros chiffre
const onglets = document.querySelectorAll('.onglet');             // 24 h / 7 jours / 30 jours

// Les 3 tuiles "Évolution" : la grandeur de l'API, l'id de la tuile et l'unité
// (le nom de la grandeur est dans GRANDEURS, js/donnees.js)
const HISTORIQUES = [
  { sensor: 'soil_EC',      id: 'conductivite',     unite: 'mS/cm' },
  { sensor: 'soil_pore_EC', id: 'conductivite-eau', unite: 'mS/cm' },
  { sensor: 'epsilon',      id: 'permittivite',     unite: '' },      // sans unité
];

// Les limites de chaque grandeur, pour savoir si la mesure est "bien" (vert), "bof" (jaune) ou "critique" (rouge).
// Voir etatMesure dans js/donnees.js : entre bas et haut = bien, jusqu'à tresBas / tresHaut = bof, au-delà = critique.
// L'humidité et la température sont ajoutées plus bas avec les valeurs de l'API (afficherTableauDeBord).
// Les 3 autres : l'API ne donne pas de limites, ce sont des repères approximatifs (à ajuster si besoin)
const LIMITES = {
  // Les sels de l'eau du sol (mS/cm). Repère des sols : moins de 2 mS/cm = sol non salé.
  // L'eau du sol contient environ 2 fois plus de sel que ce repère : bien sous 4, critique au-dessus de 8
  soil_pore_EC: { tresBas: 0, bas: 0, haut: 4, tresHaut: 8 },
  // La conductivité de la terre entière (mS/cm) : toujours plus basse que celle de son eau
  soil_EC:      { tresBas: 0, bas: 0, haut: 2, tresHaut: 4 },
  // La permittivité suit l'eau du sol : 4 à 13 ≈ 5 à 25 % d'humidité (la zone idéale de l'humidité)
  epsilon:      { tresBas: 3, bas: 4, haut: 13, tresHaut: 16 },
};

// Ce que l'API doit renvoyer pour chaque onglet (voir lireHistorique dans js/donnees.js)
// et le nom court de la période (dans la phrase lue par les lecteurs d'écran)
const PERIODES = {
  jour:    { from: '-23h', interval: '1h', court: '24 h' },     // 24 points : 1 par heure
  semaine: { from: '-6d',  interval: '1d', court: '7 jours' },  // 7 points : 1 par jour
  mois:    { from: '-29d', interval: '1d', court: '30 jours' }, // 30 points : 1 par jour
};

// La sonde envoie une mesure toutes les 5 min : sans nouvelle depuis 30 min, on considère qu'elle a lâché
const SONDE_MUETTE_MINUTES = 30;

let periode = 'semaine';   // l'onglet choisi (7 jours au départ)
let sonde = null;          // l'identifiant de la sonde de la parcelle, connu après le 1er chargement
let derniereMesure = null; // l'heure de la dernière mesure déjà affichée

async function afficherTableauDeBord() {
  try {
    const parcelle = await lireParcelle();            // js/donnees.js : notre parcelle (MON_TRACKER) et la liste de ses plantes
    const plants = await lirePlants(parcelle.plants); // js/config_API.js : la fiche de CHAQUE plante, avec ses mesures

    afficherPlantes(plants);

    // Tous les plants de T03 sont mesurés par la même sonde : les mesures du 1er suffisent pour les tuiles
    const plante = plants[0];
    const heureMesure = plante.soil_status.measured_at;

    // La sonde n'envoie qu'une mesure toutes les 5 min : si c'est la même que la dernière fois,
    // on ne redessine rien (sinon les courbes se ré-animeraient toutes les minutes pour rien)
    if (heureMesure !== derniereMesure) {
      sonde = plante.device.device_id; // ex. "capteur-jardin-sol2"
      // La fiche de l'espèce de la plante, pour savoir quelle température du sol lui convient
      // API : GET /species/{slug} → care.soil_temperature_c = { min: 3, max: 35 }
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
      document.querySelector('.grille-mesures').setAttribute('aria-busy', 'false'); // chargement fini
      derniereMesure = heureMesure; // à la fin : si une étape plante, on réessaiera dans 1 minute
    }

    verifierSonde(heureMesure);
  } catch (erreur) {
    // L'API ne répond pas : on le dit (au lieu de laisser "Chargement…" ou une page vide).
    // Les dernières valeurs affichées restent à l'écran, et on réessaie à la prochaine minute
    afficherStatut('Impossible de lire les données du jardin (' + erreur.message + '). Nouvel essai dans 1 minute.');
  }
}

// Un message au-dessus des tuiles (chargement, erreur, sonde muette).
// role="status" dans le HTML : les lecteurs d'écran le lisent aussi
function afficherStatut(message) {
  statutDonnees.textContent = message;
  statutDonnees.hidden = false;
}

// La sonde a-t-elle lâché ? Si oui, on le dit : les valeurs affichées sont alors les dernières reçues
function verifierSonde(heureMesure) {
  if (!heureMesure) {
    afficherStatut("La sonde n'a encore envoyé aucune mesure.");
    return;
  }
  const minutes = (Date.now() - new Date(heureMesure)) / 60000; // l'âge de la dernière mesure, en minutes
  if (minutes > SONDE_MUETTE_MINUTES) {
    const quand = new Date(heureMesure).toLocaleString('fr-FR',
      { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: FUSEAU }); // "3 décembre à 16:02"
    afficherStatut('La sonde ne répond plus depuis le ' + quand + ' : les valeurs affichées sont les dernières reçues.');
  } else {
    statutDonnees.hidden = true; // tout va bien : pas de message
  }
}

// Les limites de l'humidité d'une plante : sa zone idéale vient de l'API (soil_status.min et max),
// et quelques points en dessous ou au-dessus, c'est critique. Ex. { min: 5, max: 25 } → 3 | 5 | 25 | 30
function limitesHumidite(sol) {
  return { tresBas: sol.min - 2, bas: sol.min, haut: sol.max, tresHaut: sol.max + 5 };
}

// Met l'état d'une mesure sur une tuile (data-etat) : le CSS colore son chiffre en vert, jaune ou rouge.
// Pas d'état (pas de mesure) : on l'enlève, la tuile reste crème
function mettreEtat(tuile, etat) {
  if (etat) tuile.dataset.etat = etat;
  else delete tuile.dataset.etat;
}

// Tuile "Les plantes de la parcelle" : toutes les plantes renvoyées par l'API, une carte par espèce
// (T03 : 4 plants mais 3 espèces, les 2 Cistes de Crète sont sur la même carte, comme sur l'accueil).
// Chaque espèce a sa propre zone d'humidité idéale : le verdict et sa couleur changent d'une espèce à l'autre
function afficherPlantes(plants) {
  const cartes = [];
  for (const groupe of regrouperParEspece(plants)) {  // js/donnees.js
    const sol = groupe.plants[0].soil_status;          // même sonde et même zone pour les plants d'une espèce
    const etat = etatMesure(sol.moisture, limitesHumidite(sol));
    cartes.push(creerCartePlante(groupe, etat));       // js/composants.js : la même fonction pour toutes les espèces
  }
  document.querySelector('#liste-plantes').replaceChildren(...cartes); // remplace les anciennes cartes
}

// La dernière valeur de chaque grandeur, en gros sous le titre de sa tuile (data-metric = la clé "sensor" de l'API),
// et l'état de la mesure sur la tuile : le CSS colore le chiffre en vert, jaune ou rouge
function afficherValeurs(plante) {
  for (const tuile of tuilesMesures) {
    const mesure = plante.latest.find((m) => m.sensor === tuile.dataset.metric);

    // La sonde n'a rien envoyé pour cette grandeur : un tiret, sans unité ni couleur
    if (!mesure || mesure.v === null) {
      tuile.querySelector('.nombre').textContent = '—';
      tuile.querySelector('.unite').textContent = '';
      mettreEtat(tuile, undefined);
      continue; // on passe à la tuile suivante
    }

    // Le nombre et l'unité dans 2 balises : l'unité est écrite plus petite (CSS .unite)
    tuile.querySelector('.nombre').textContent = String(mesure.v).replace('.', ','); // 15.2 → "15,2"
    tuile.querySelector('.unite').textContent = mesure.unit || '';                   // "%", "mS/cm" (rien pour la permittivité)
    mettreEtat(tuile, etatMesure(mesure.v, LIMITES[tuile.dataset.metric]));          // "bien", "bof" ou "critique"
  }
}

// La dernière valeur d'une grandeur ('soil_moisture'…), ou null si la sonde ne l'a pas envoyée
function derniereValeur(plante, sensor) {
  const mesure = plante.latest.find((m) => m.sensor === sensor);
  if (!mesure) return null;
  return mesure.v;
}

// Plus de valeur : on efface l'ancien graphique, sinon il montrerait une vieille mesure
function effacerGraphique(conteneur) {
  const ancien = Chart.getChart(conteneur.querySelector('canvas'));
  if (ancien) ancien.destroy();
}

// Réglages communs à tous les graphiques Chart.js
async function preparerChartJs() {
  // Les graphiques sont des dessins (canvas) : la police doit être chargée AVANT de dessiner
  await document.fonts.load('600 16px "Bricolage Grotesque"');

  Chart.defaults.font.family = '"Bricolage Grotesque", system-ui, sans-serif';
  Chart.defaults.font.weight = 600;
  Chart.defaults.color = '#f5efe6';  // --texte-clair
  Chart.defaults.locale = 'fr-FR';   // nombres à la française sur les axes : "3,1" et pas "3.1"

  // Taille du texte des graphiques : un "breakpoint" en JS, comme les @media du CSS
  // (le CSS ne peut pas changer le texte dessiné DANS un canvas)
  Chart.defaults.font.size = 16;                                // ordinateur, tablette
  if (window.innerWidth < 768) Chart.defaults.font.size = 14;   // téléphone : un peu plus petit

  // Les infobulles (quand on survole ou touche une courbe) aux couleurs du site :
  // fond crème, texte brun, coins arrondis, et la valeur en gros
  const infobulle = Chart.defaults.plugins.tooltip;
  infobulle.backgroundColor = '#f5efe6';     // --texte-clair
  infobulle.titleColor = '#2e221c';          // --brun
  infobulle.bodyColor = '#2e221c';
  infobulle.titleFont = { weight: 600 };
  infobulle.bodyFont = { size: 16, weight: 800 };
  infobulle.padding = 12;
  infobulle.cornerRadius = 12;
  infobulle.displayColors = false;           // pas de petit carré de couleur : le texte suffit

  // Accessibilité : pas d'animation si la personne l'a demandé dans les réglages de son appareil
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) Chart.defaults.animation = false;
}

// Tuile "Qualité du sol" : le verdict (comme en AR) + le schéma en 3 zones
// (le gros chiffre, l'humidité exacte, et sa couleur sont déjà faits par afficherValeurs)
function afficherQualite(plante) {
  const etatSol = plante.soil_status; // { state: 'ok', moisture: 15.2, min: 5, max: 25, … }
  document.querySelector('#qualite-titre').textContent = messageSol(etatSol).titre; // js/donnees.js : "Le sol va bien"
  if (etatSol.moisture === null) return; // pas d'humidité : pas de curseur à placer sur le schéma
  // Le schéma prend les mêmes limites que la couleur du chiffre : rouge, jaune, vert (js/graphiques/qualite-sol.js)
  dessinerQualiteSol(document.querySelector('#qualite .schema-qualite'), etatSol, LIMITES.soil_moisture);
}

// L'heure de la dernière mesure, l'humidité (3 lignes) et la température (jauge)
function afficherMesuresActuelles(plante) {
  // L'API donne l'heure UTC : heureDeParis (js/donnees.js) la met à l'heure française, ex. "16:02"
  document.querySelector('#mise-a-jour').textContent = 'Dernière mesure à ' + heureDeParis(plante.soil_status.measured_at);

  // La ligne de l'humidité actuelle prend la couleur de son état (data-etat, mis par afficherValeurs)
  const humidite = derniereValeur(plante, 'soil_moisture');
  const grapheHumidite = document.querySelector('#humidite .graphique');
  if (humidite === null) {
    effacerGraphique(grapheHumidite);
  } else {
    const couleurHumidite = COULEURS_ETAT[document.querySelector('#humidite').dataset.etat];
    dessinerBarreHumidite(grapheHumidite, humidite, plante.soil_status.min, plante.soil_status.max, couleurHumidite);
  }

  // La jauge est coupée en zones avec les limites de la plante (rouge, jaune, vert : comme le gros chiffre)
  const temperature = derniereValeur(plante, 'soil_temperature');
  const jauge = document.querySelector('#temperature .graphique');
  if (temperature === null) {
    effacerGraphique(jauge);
    jauge.querySelector('.jauge-valeur').textContent = '—';
  } else {
    dessinerJaugeTemperature(jauge, temperature, LIMITES.soil_temperature);
  }
}

// Les 3 courbes "Évolution", sur la période de l'onglet choisi
async function dessinerHistoriques() {
  const reglage = PERIODES[periode]; // ex. { from: '-6d', interval: '1d', court: '7 jours' }
  const evolution = document.querySelector('#evolution');
  evolution.setAttribute('aria-busy', 'true'); // les courbes pâlissent pendant le chargement (CSS)

  for (const historique of HISTORIQUES) {
    const points = await lireHistorique(sonde, historique.sensor, reglage.from, reglage.interval);

    // On a cliqué sur un autre onglet pendant le chargement : on s'arrête là,
    // c'est le nouveau clic qui dessine (sinon les tuiles mélangeraient 2 périodes)
    if (PERIODES[periode] !== reglage) return;

    // La courbe prend la couleur de l'état de la dernière mesure (data-etat, mis par afficherValeurs) :
    // vert, jaune ou rouge. Crème s'il n'y a pas de mesure
    const tuile = document.querySelector('#' + historique.id);
    const couleur = COULEURS_ETAT[tuile.dataset.etat] || '#f5efe6';

    const graphique = tuile.querySelector('.graphique');
    dessinerEvolution(graphique, points, couleur, historique.unite, periode); // js/graphiques/evolution.js

    // Pour les lecteurs d'écran (qui ne "voient" pas le canvas) : une phrase qui résume la courbe.
    // Math.min(...valeurs) = la plus petite valeur du tableau (les "..." étalent le tableau)
    const valeurs = valeursSansTrous(points); // js/donnees.js
    if (valeurs.length > 0) {
      graphique.setAttribute('aria-label', GRANDEURS[historique.sensor].libelle + ' sur ' + reglage.court +
        ' : entre ' + nombreEnTexte(Math.min(...valeurs)) + ' et ' + nombreEnTexte(Math.max(...valeurs)) + ' ' + historique.unite);
    }
  }

  evolution.setAttribute('aria-busy', 'false');
}

// Tuile "Cette semaine" : humidité moyenne de cette semaine contre la semaine dernière
async function afficherComparaison() {
  // Les 14 derniers jours d'humidité, 1 point par jour (+ aujourd'hui)
  const points = await lireHistorique(sonde, 'soil_moisture', '-14d', '1d');
  // slice avec des nombres négatifs = en partant de la fin du tableau
  const maintenant = points.slice(-7);   // les 7 derniers jours
  const avant = points.slice(-14, -7);   // les 7 jours d'avant

  const moyenneAvant = calculerMoyenne(avant);         // null si la sonde n'a rien envoyé
  const moyenneMaintenant = calculerMoyenne(maintenant);

  // Le verdict, comme "En avance de 7370 pas" dans les applis de sport : on compare les 2 moyennes
  // (moins de 0,5 % d'écart : on considère que c'est pareil)
  let titre = 'Sol aussi humide que la semaine dernière';
  if (moyenneMaintenant > moyenneAvant + 0.5) titre = 'Sol plus humide que la semaine dernière';
  if (moyenneMaintenant < moyenneAvant - 0.5) titre = 'Sol plus sec que la semaine dernière';
  if (moyenneAvant === null || moyenneMaintenant === null) titre = 'Pas assez de mesures pour comparer';

  document.querySelector('#comparaison-titre').textContent = titre;
  document.querySelector('#moyenne-avant').textContent = nombreEnTexte(moyenneAvant);         // "—" s'il n'y a rien
  document.querySelector('#moyenne-maintenant').textContent = nombreEnTexte(moyenneMaintenant);

  // La moyenne de cette semaine et sa courbe prennent la couleur de son état (avec les limites de l'humidité)
  const tuile = document.querySelector('#comparaison');
  const etat = etatMesure(moyenneMaintenant, LIMITES.soil_moisture);
  mettreEtat(tuile, etat);
  dessinerComparaison(tuile.querySelector('.graphique'), avant, maintenant, COULEURS_ETAT[etat] || '#f5efe6'); // js/graphiques/comparaison.js
}

// Clic sur un onglet : on le marque comme choisi, puis on redessine les 3 courbes
for (const onglet of onglets) {
  onglet.addEventListener('click', () => {
    periode = onglet.dataset.periode; // 'jour', 'semaine' ou 'mois' (attribut data-periode du HTML)
    for (const autre of onglets) {
      autre.setAttribute('aria-pressed', autre === onglet); // true pour l'onglet cliqué, false pour les autres
    }
    if (sonde) dessinerHistoriques(); // seulement si les données sont déjà chargées (sinon le chargement s'en charge)
  });
}

afficherTableauDeBord();
// La sonde envoie toutes les 5 min et l'API garde ses réponses 60 s en cache : inutile de recharger plus souvent
setInterval(afficherTableauDeBord, 60 * 1000);
