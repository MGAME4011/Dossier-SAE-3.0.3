// Tableau de bord : affiche les données de notre parcelle (MON_TRACKER).
// Étapes de principe
//   1. lire le tracker   2. lire ses plants   3. remplacer les "—" par les données
//   4. dessiner les graphiques (dashboard.html)   5. recommencer toutes les minutes
// Chargé par index.html (zone #donnees) ET par dashboard.html (tuiles .tuile-mesure + #statut-donnees).
// Scripts nécessaires avant celui-ci : config_API.js, js/donnees.js, js/composants.js (creerCarte)
// et, sur dashboard.html seulement : Chart.js + les fichiers de js/graphiques/

const zoneDonnees = document.querySelector('#donnees');           // index.html
const statutDonnees = document.querySelector('#statut-donnees');  // dashboard.html
const tuilesMesures = document.querySelectorAll('.tuile-mesure'); // dashboard.html : les 5 grandeurs
const onglets = document.querySelectorAll('.onglet');             // dashboard.html : 24 h / 7 jours / 30 jours

// Les 3 tuiles "Évolution" : la grandeur de l'API, la tuile, son nom, la couleur de la courbe
// (mêmes couleurs que css/variables.css : Chart.js ne sait pas lire les variables CSS) et l'unité
const HISTORIQUES = [
  { sensor: 'soil_EC',      id: 'conductivite',     nom: 'Conductivité',          couleur: '#f4d35e', unite: 'mS/cm' }, // --jaune
  { sensor: 'soil_pore_EC', id: 'conductivite-eau', nom: "Conductivité de l'eau", couleur: '#f4d35e', unite: 'mS/cm' }, // --jaune
  { sensor: 'epsilon',      id: 'permittivite',     nom: 'Permittivité',          couleur: '#e07a6f', unite: '' },      // --saumon (sans unité)
];

// Ce que l'API doit renvoyer pour chaque onglet (voir lireHistorique dans js/donnees.js)
// et le nom court de la période, écrit dans les tuiles ("+7 % sur 7 jours")
const PERIODES = {
  jour:    { from: '-23h', interval: '1h', court: '24 h' },     // 24 points : 1 par heure
  semaine: { from: '-6d',  interval: '1d', court: '7 jours' },  // 7 points : 1 par jour
  mois:    { from: '-29d', interval: '1d', court: '30 jours' }, // 30 points : 1 par jour
};

let periode = 'semaine';   // l'onglet choisi (7 jours au départ)
let sonde = null;          // l'identifiant de la sonde de la parcelle, connu après le 1er chargement
let derniereMesure = null; // l'heure de la dernière mesure déjà affichée

async function afficherTableauDeBord() {
  try {
    const tracker = await lireApi('/ar/trackers/' + MON_TRACKER);
    const plants = await lirePlants(tracker.plants);

    // index.html : une carte par plant (nom, espèce, dernières mesures), comme dans l'exemple
    const plante = plants[0]; // 0 = la 1re plante, 1 = la 2e, etc.
    if (zoneDonnees) {
      zoneDonnees.replaceChildren(creerCarte(plante));
    }

    // dashboard.html seulement (index.html n'a pas de tuiles, ni Chart.js).
    // La sonde n'envoie qu'une mesure toutes les 5 min : si c'est la même que la dernière fois,
    // on ne redessine rien (sinon les courbes se ré-animeraient toutes les minutes pour rien).
    // Tous les plants de T03 sont mesurés par la même sonde : le 1er plant suffit.
    const heureMesure = plante.soil_status.measured_at;
    if (tuilesMesures.length > 0 && heureMesure !== derniereMesure) {
      sonde = plante.device.device_id; // ex. "capteur-jardin-sol2"
      document.querySelector('#parcelle').textContent = tracker.name; // "T03 · Sud centre"
      afficherValeurs(plante);
      await preparerChartJs();
      afficherQualite(plante);
      afficherMesuresActuelles(plante);
      await afficherComparaison();
      await dessinerHistoriques();
      document.querySelector('.grille-mesures').setAttribute('aria-busy', 'false'); // chargement fini
      derniereMesure = heureMesure; // à la fin : si une étape plante, on réessaiera dans 1 minute
    }

    if (statutDonnees) statutDonnees.hidden = true;
  } catch (erreur) {
    // Sans ce catch, "Chargement…" resterait affiché pour toujours si l'API ne répond pas
    const message = 'Erreur : ' + erreur.message;
    if (zoneDonnees) zoneDonnees.textContent = message;
    if (statutDonnees) {
      statutDonnees.textContent = message;
      statutDonnees.hidden = false;
    }
  }
}

// La dernière valeur de chaque grandeur, en gros dans sa tuile (data-metric = la clé "sensor" de l'API)
function afficherValeurs(plante) {
  for (const tuile of tuilesMesures) {
    const mesure = plante.latest.find((m) => m.sensor === tuile.dataset.metric);
    tuile.querySelector('.valeur').textContent = formater(mesure).replace('.', ','); // 15.2 % → 15,2 %
  }
}

// Réglages communs à tous les graphiques Chart.js
async function preparerChartJs() {
  // Les graphiques sont des dessins (canvas) : la police doit être chargée AVANT de dessiner
  await document.fonts.load('600 14px "Bricolage Grotesque"');

  Chart.defaults.font.family = '"Bricolage Grotesque", system-ui, sans-serif';
  Chart.defaults.font.weight = 600;
  Chart.defaults.color = '#f5efe6';  // --texte-clair
  Chart.defaults.locale = 'fr-FR';   // nombres à la française sur les axes : "3,1" et pas "3.1"

  // Taille du texte des graphiques : un "breakpoint" en JS, comme les @media du CSS
  // (le CSS ne peut pas changer le texte dessiné DANS un canvas)
  Chart.defaults.font.size = 14;                                // ordinateur, tablette
  if (window.innerWidth < 768) Chart.defaults.font.size = 12;   // téléphone : un peu plus petit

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

// Tuile "Qualité du sol" : le message (comme en AR) + le schéma en 3 zones
function afficherQualite(plante) {
  const etatSol = plante.soil_status; // { state: 'ok', moisture: 15.2, min: 5, max: 25, … }
  const message = messageSol(etatSol);  // js/donnees.js : "Le sol va bien" / "Il faut continuer…"

  document.querySelector('#qualite-titre').textContent = message.titre;
  document.querySelector('#qualite-conseil').textContent = message.conseil;
  document.querySelector('#qualite-detail').textContent =
    'Humidité : ' + enTexte(etatSol.moisture) + ' %, idéale entre ' + etatSol.min + ' et ' + etatSol.max + ' %';

  dessinerQualiteSol(document.querySelector('#qualite .schema-qualite'), etatSol); // js/graphiques/qualite-sol.js
}

// L'heure de la dernière mesure, l'humidité (3 lignes) et la température (jauge)
function afficherMesuresActuelles(plante) {
  const date = new Date(plante.soil_status.measured_at);
  document.querySelector('#mise-a-jour').textContent =
    'Dernière mesure à ' + date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); // "09:42"

  const humidite = plante.latest.find((m) => m.sensor === 'soil_moisture');
  dessinerBarreHumidite(document.querySelector('#humidite .graphique'),
    humidite.v, plante.soil_status.min, plante.soil_status.max);

  const temperature = plante.latest.find((m) => m.sensor === 'soil_temperature');
  dessinerJaugeTemperature(document.querySelector('#temperature .graphique'), temperature.v);
}

// Les 3 courbes "Évolution", sur la période de l'onglet choisi, avec leur résumé
async function dessinerHistoriques() {
  const reglage = PERIODES[periode]; // ex. { from: '-6d', interval: '1d', court: '7 jours' }
  const evolution = document.querySelector('#evolution');
  evolution.setAttribute('aria-busy', 'true'); // les courbes pâlissent pendant le chargement (CSS)

  for (const historique of HISTORIQUES) {
    const points = await lireHistorique(sonde, historique.sensor, reglage.from, reglage.interval);

    // On a cliqué sur un autre onglet pendant le chargement : on s'arrête là,
    // c'est le nouveau clic qui dessine (sinon les tuiles mélangeraient 2 périodes)
    if (PERIODES[periode] !== reglage) return;

    const tuile = document.querySelector('#' + historique.id);
    dessinerEvolution(tuile.querySelector('.graphique'), points, historique.couleur, historique.unite, periode); // js/graphiques/evolution.js
    afficherResume(tuile, points, historique, reglage);
  }

  evolution.setAttribute('aria-busy', 'false');
}

// Le résumé d'une courbe, en mots et en chiffres (comme l'appli Santé) :
//   - la tendance : "↗ +7 % sur 7 jours", "↘ −5 % sur 7 jours" ou "→ Stable sur 7 jours"
//   - le plus bas, la moyenne et le plus haut de la période
function afficherResume(tuile, points, historique, reglage) {
  const valeurs = valeursSansTrous(points); // js/donnees.js
  if (valeurs.length === 0) return;         // aucune mesure sur la période : on laisse les "—"

  // La tendance : de combien de % la valeur a changé entre le début et la fin de la période
  const premiere = valeurs[0];
  const derniere = valeurs[valeurs.length - 1];
  let changement = 0; // si la 1re valeur vaut 0, on ne peut pas diviser par 0 : on reste à "Stable"
  if (premiere !== 0) changement = (derniere - premiere) / premiere * 100;

  let fleche = '→';
  let texte = 'Stable';                                      // moins de 2 % de changement : stable
  if (changement >= 2) {
    fleche = '↗';
    texte = '+' + Math.round(changement) + ' %';             // "+7 %"
  }
  if (changement <= -2) {
    fleche = '↘';
    texte = '−' + Math.round(-changement) + ' %';            // "−5 %"
  }
  tuile.querySelector('.fleche').textContent = fleche;
  tuile.querySelector('.tendance-texte').textContent = texte + ' sur ' + reglage.court;

  // Math.min(...valeurs) = la plus petite valeur du tableau (les "..." étalent le tableau)
  const min = Math.min(...valeurs);
  const max = Math.max(...valeurs);
  tuile.querySelector('.stat-min').textContent = enTexte(min);
  tuile.querySelector('.stat-moyenne').textContent = enTexte(moyenne(points));
  tuile.querySelector('.stat-max').textContent = enTexte(max);

  // Pour les lecteurs d'écran (qui ne "voient" pas le canvas) : une phrase qui résume la courbe
  tuile.querySelector('.graphique').setAttribute('aria-label',
    historique.nom + ' sur ' + reglage.court + ' : entre ' + enTexte(min) + ' et ' + enTexte(max) + ' ' + historique.unite);
}

// Tuile "Cette semaine" : humidité moyenne de cette semaine contre la semaine dernière
async function afficherComparaison() {
  // Les 14 derniers jours d'humidité, 1 point par jour (+ aujourd'hui)
  const points = await lireHistorique(sonde, 'soil_moisture', '-14d', '1d');
  // slice avec des nombres négatifs = en partant de la fin du tableau
  const maintenant = points.slice(-7);   // les 7 derniers jours
  const avant = points.slice(-14, -7);   // les 7 jours d'avant

  const moyenneAvant = moyenne(avant);
  const moyenneMaintenant = moyenne(maintenant);

  // Le titre, comme "En avance de 7370 pas" : on compare les 2 moyennes
  // (moins de 0,5 % d'écart : on considère que c'est pareil)
  let titre = 'Sol aussi humide que la semaine dernière';
  if (moyenneMaintenant > moyenneAvant + 0.5) titre = 'Sol plus humide que la semaine dernière';
  if (moyenneMaintenant < moyenneAvant - 0.5) titre = 'Sol plus sec que la semaine dernière';

  document.querySelector('#comparaison-titre').textContent = titre;
  document.querySelector('#moyenne-avant').textContent = enTexte(moyenneAvant) + ' %';
  document.querySelector('#moyenne-maintenant').textContent = enTexte(moyenneMaintenant) + ' %';

  dessinerComparaison(document.querySelector('#comparaison .graphique'), avant, maintenant); // js/graphiques/comparaison.js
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
