// Les données de Ground Checker : lire l'API, calculer, mettre en texte. Partagé par les 3 pages.
// Utilisé par : js/accueil.js (index.html), js/dashboard.js (dashboard.html), js/ar.js (ar.html)
// À charger APRÈS js/config_API.js (lireApi, lirePlants).

// Les 5 grandeurs de la sonde de sol, avec leur nom à l'écran (dashboard et bulles de l'AR).
// Clé = "sensor" renvoyé par l'API
const GRANDEURS = {
  soil_moisture:    { libelle: 'Humidité' },
  soil_temperature: { libelle: 'Température' },
  soil_EC:          { libelle: 'Conductivité' },
  soil_pore_EC:     { libelle: "Conductivité de l'eau" },
  epsilon:          { libelle: 'Permittivité' },
};

// Pour chaque fleur de la parcelle : son texte court (celui de la maquette, pour l'accueil)
// et le cadrage de sa photo (accueil ET dashboard : la même photo, cadrée pareil, sur les 2 pages).
// L'API donne le nom et la photo des fleurs, mais ses descriptions sont trop longues pour une petite carte.
// Clé = le slug de l'espèce dans l'API (plant.species.slug)
//
// cadrage = la partie de la photo qu'on garde dans le cadre (object-position en CSS) :
//   '50% 15%' = le milieu en largeur, et presque le haut en hauteur (0% = tout en haut, 100% = tout en bas).
//   Ciste et phlomis : les fleurs sont en haut de la photo. Euphorbe : un autre arbuste dépasse en haut, on descend
const FLEURS = {
  'euphorbia-characias-wulfenii': {
    texte: "L'euphorbe characias est une plante vivace buissonnante à feuillage persistant qui pousse naturellement dans les milieux secs et rocailleux du bassin méditerranéen.",
    cadrage: '50% 70%',
  },
  'cistus-creticus-bali': {
    texte: 'Le ciste de Crète est un arbrisseau méditerranéen persistant de la famille des Cistacées, reconnu pour sa floraison rose vif et sa grande résistance à la sécheresse.',
    cadrage: '50% 15%',
  },
  'phlomis-russeliana': {
    texte: 'Le phlomis de Russell est une plante vivace herbacée de la famille des Lamiacées, originaire de Turquie et de Syrie. Il forme une touffe dense qui couvre bien le sol.',
    cadrage: '50% 10%',
  },
};

// La fiche d'une espèce dans FLEURS. Une fleur qui n'y est pas (nouvelle plante dans l'API) :
// son nom scientifique comme texte, et la photo cadrée au milieu
function ficheFleur(espece) {
  return FLEURS[espece.slug] || { texte: espece.scientific_name, cadrage: '50% 50%' };
}

// Regroupe les plants par espèce : T03 a 2 plants de Ciste de Crète, on ne veut qu'UNE carte "Ciste de Crète".
// Renvoie une liste de groupes, dans l'ordre de l'API :
//   [{ espece: { slug: 'cistus-creticus-bali', … }, plants: [CIS-03, CIS-04] }, { espece: …, plants: [EUP-03] }, …]
// Utilisée par js/accueil.js (cartes des fleurs) et js/dashboard.js (cartes des plantes)
function regrouperParEspece(plants) {
  const groupes = [];
  for (const plant of plants) {
    // find = le 1er groupe qui a déjà cette espèce (undefined s'il n'y en a pas encore)
    const groupe = groupes.find((g) => g.espece.slug === plant.species.slug);
    if (groupe) groupe.plants.push(plant);                            // espèce déjà vue : on ajoute le plant à son groupe
    else groupes.push({ espece: plant.species, plants: [plant] });    // nouvelle espèce : un nouveau groupe
  }
  return groupes;
}

// L'API donne les dates en heure UTC (le "Z" à la fin : "2026-12-03T15:02:05Z").
// En France, c'est 1 h de plus en hiver et 2 h en été : on affiche toujours l'heure de Paris,
// quel que soit le réglage du téléphone ou de l'ordinateur
const FUSEAU = 'Europe/Paris';

// "2026-12-03T15:02:05Z" → "16:02" (heure de Paris)
function heureDeParis(dateIso) {
  return new Date(dateIso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: FUSEAU });
}

// Grille T01 → T10 de l'accueil : la liste des parcelles (trackers) du jardin
// API : GET /ar/trackers → [{ slug: 't01-sud-ouest', name: 'T01 · Sud-ouest', … }, … ] (10 parcelles)
async function lireParcelles() {
  const parcelles = await lireApi('/ar/trackers');
  // Rangées par slug, de T01 à T10 ('t01-…' avant 't02-…'). L'API les donne déjà dans l'ordre : on s'en assure
  parcelles.sort((a, b) => a.slug.localeCompare(b.slug));
  return parcelles;
}

// Notre parcelle (MON_TRACKER) avec ses plants et l'espèce de chaque plant (nom, photo)
// API : GET /ar/trackers/{slug}
//   → { name: 'T03 · Sud centre', plants: [{ code: 'CIS-03', species: { common_name: 'Ciste de Crète', photo: … } }, …] }
async function lireParcelle(slug = MON_TRACKER) {
  return lireApi('/ar/trackers/' + slug);
}

// Historique d'une grandeur → courbes et comparaison du dashboard
// API : GET /devices/{device}/measurements?metric=…&from=…&interval=…
// device = plant.device.device_id (la sonde de la parcelle)
// from : depuis quand ('-1d' = 1 jour, '-7d' = 7 jours, '-30d' = 30 jours)
// interval : un point par… ('1h' = heure, '1d' = jour) ; chaque point = la moyenne de cette heure / ce jour
// Sans from ni interval : les 7 derniers jours, 1 point par jour
async function lireHistorique(device, metric, from = '-7d', interval = '1d') {
  const historique = await lireApi('/devices/' + device + '/measurements?metric=' + metric + '&from=' + from + '&interval=' + interval);
  return historique.points; // un tableau : [{ t: "2026-11-27T00:00:00Z", v: 0.09 }, …] (t = date, v = valeur)
}

// Les valeurs d'une liste de points [{ t, v }, …], sans les trous (v = null : pas de mesure à ce moment-là)
// [{ v: 2.9 }, { v: null }, { v: 3.1 }] → [2.9, 3.1]. Utilisée par js/dashboard.js (le plus bas et le plus haut d'une courbe)
function valeursSansTrous(points) {
  const valeurs = [];
  for (const point of points) {
    if (point.v !== null) valeurs.push(point.v);
  }
  return valeurs;
}

// La moyenne des valeurs d'une liste de points [{ t, v }, …] (les points sans valeur sont ignorés).
// Aucune valeur (la sonde n'a rien envoyé) : renvoie null
// Utilisée par js/dashboard.js, js/graphiques/evolution.js et js/graphiques/comparaison.js
function calculerMoyenne(points) {
  let total = 0;
  let nombre = 0;
  for (const point of points) {
    if (point.v !== null) {
      total = total + point.v;
      nombre = nombre + 1;
    }
  }
  if (nombre === 0) return null;
  return total / nombre;
}

// 15.2345 → "15,2" : arrondi à 1 chiffre après la virgule, avec une virgule à la française
// (sous 10 : 2 chiffres, 3.134 → "3,13" et 0.0912 → "0,09", sinon les petites variations disparaîtraient)
// Pas de nombre (la sonde n'a rien envoyé) : un tiret "—", jamais "null" ni "NaN" à l'écran
function nombreEnTexte(nombre) {
  if (nombre === null || nombre === undefined || isNaN(nombre)) return '—';
  let arrondi = Math.round(nombre * 10) / 10;
  if (nombre < 10) arrondi = Math.round(nombre * 100) / 100;
  return String(arrondi).replace('.', ',');
}

// Phrase affichée sur le dashboard et en AR : "Le sol va bien" / "Il faut continuer de l'entretenir !"
// Basée sur plant.soil_status (state : 'ok', 'dry', 'wet' ; min / max d'humidité)
function messageSol(soilStatus) {
  if (soilStatus.state === 'ok') return { titre: 'Le sol va bien', conseil: "Il faut continuer de l'entretenir !" };
  if (soilStatus.state === 'dry') return { titre: 'Le sol est sec', conseil: 'Pensez à arroser la parcelle !' };
  if (soilStatus.state === 'wet') return { titre: 'Le sol est trop humide', conseil: "Inutile d'arroser pour l'instant." };
  // Autre cas : la sonde n'a pas envoyé d'humidité, on ne peut rien dire du sol
  return { titre: 'Pas de mesure', conseil: 'La sonde ne répond pas pour le moment.' };
}

// L'état d'une mesure : "bien", "bof" ou "critique". Utilisé par js/dashboard.js pour la couleur des tuiles.
// Pas de valeur : pas d'état (undefined), la tuile reste crème
// limites = 4 nombres, du plus bas au plus haut : { tresBas, bas, haut, tresHaut }
//
//    critique  |   bof   |      bien      |   bof   |  critique
//           tresBas     bas              haut     tresHaut
//
// Ex. humidité { tresBas: 3, bas: 5, haut: 25, tresHaut: 30 } : 15 % → "bien", 4 % → "bof", 1 % → "critique"
function etatMesure(valeur, limites) {
  if (valeur === null || valeur === undefined) return undefined;
  if (valeur < limites.tresBas || valeur > limites.tresHaut) return 'critique'; // très loin de la zone idéale
  if (valeur < limites.bas || valeur > limites.haut) return 'bof';              // un peu en dehors
  return 'bien';                                                                  // dans la zone idéale
}

// La couleur de chaque état, pour les graphiques (Chart.js ne sait pas lire les variables CSS) :
// les mêmes couleurs que css/dashboard.css (--vert-clair, --jaune, --saumon)
const COULEURS_ETAT = {
  bien: '#a9cf6e',     // vert
  bof: '#f4d35e',      // jaune
  critique: '#e07a6f', // rouge (le saumon de la maquette)
};
