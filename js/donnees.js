// Données "métier" de Ground Checker, au-dessus de config_API.js (lireApi, lirePlants).
// Utilisé par : accueil.js (index.html), dashboard.js (dashboard.html), ar.js (ar.html)
// Mobile + desktop.
// À charger APRÈS config_API.js.

// Les 5 grandeurs de la sonde de sol, dans l'ordre de la maquette.
// Clé = "sensor" renvoyé par l'API, id = id de la <section> dans dashboard.html
const GRANDEURS = {
  soil_moisture:    { libelle: 'Humidité',                  id: 'humidite' },
  soil_temperature: { libelle: 'Température',               id: 'temperature' },
  soil_EC:          { libelle: 'Conductivité',              id: 'conductivite' },
  soil_pore_EC:     { libelle: "Conductivité de l'eau",     id: 'conductivite-eau' },
  epsilon:          { libelle: 'Permittivité diélectrique', id: 'permittivite' },
};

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
// [{ v: 2.9 }, { v: null }, { v: 3.1 }] → [2.9, 3.1]. Utilisée par dashboard.js (le plus bas et le plus haut d'une courbe)
function valeursSansTrous(points) {
  const valeurs = [];
  for (const point of points) {
    if (point.v !== null) valeurs.push(point.v);
  }
  return valeurs;
}

// La moyenne des valeurs d'une liste de points [{ t, v }, …] (les points sans valeur sont ignorés)
// Utilisée par dashboard.js, js/graphiques/evolution.js et js/graphiques/comparaison.js
function moyenne(points) {
  let total = 0;
  let nombre = 0;
  for (const point of points) {
    if (point.v !== null) {
      total = total + point.v;
      nombre = nombre + 1;
    }
  }
  return total / nombre;
}

// 15.2345 → "15,2" : arrondi à 1 chiffre après la virgule, avec une virgule à la française
// (sous 10 : 2 chiffres, 3.134 → "3,13" et 0.0912 → "0,09", sinon les petites variations disparaîtraient)
function enTexte(nombre) {
  let arrondi = Math.round(nombre * 10) / 10;
  if (nombre < 10) arrondi = Math.round(nombre * 100) / 100;
  return String(arrondi).replace('.', ',');
}

// Phrase affichée sur l'accueil et en AR : "Le sol va bien" / "Il faut continuer de l'entretenir !"
// Basée sur plant.soil_status (state : 'ok', 'dry', 'wet' ; min / max d'humidité)
function messageSol(soilStatus) {
  if (soilStatus.state === 'dry') return { titre: 'Le sol est sec', conseil: 'Pensez à arroser la parcelle !' };
  if (soilStatus.state === 'wet') return { titre: 'Le sol est trop humide', conseil: "Inutile d'arroser pour l'instant." };
  return { titre: 'Le sol va bien', conseil: "Il faut continuer de l'entretenir !" };
}

// L'état d'une mesure : "bien", "bof" ou "critique". Utilisé par dashboard.js pour la couleur des tuiles.
// limites = 4 nombres, du plus bas au plus haut : { tresBas, bas, haut, tresHaut }
//
//    critique  |   bof   |      bien      |   bof   |  critique
//           tresBas     bas              haut     tresHaut
//
// Ex. humidité { tresBas: 3, bas: 5, haut: 25, tresHaut: 30 } : 15 % → "bien", 4 % → "bof", 1 % → "critique"
function etatMesure(valeur, limites) {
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
