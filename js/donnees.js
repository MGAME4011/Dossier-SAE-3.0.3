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

// Grille T01 → T10 de l'accueil : liste des trackers du jardin
// API : GET /ar/trackers
async function lireParcelles() {
  // À FAIRE : lireApi('/ar/trackers'), trier par nom (T01, T02…)
}

// Notre parcelle (MON_TRACKER) : fiche du tracker + fiches complètes de ses plants
// API : GET /ar/trackers/{slug} puis GET /plants/{code} pour chaque plant
async function lireParcelle(slug = MON_TRACKER) {
  // À FAIRE : renvoyer { tracker, plants }
}

// Historique d'une grandeur sur 7 jours, 1 point par jour → courbes j1 … j7 du dashboard
// API : GET /devices/{device}/measurements?metric=…&from=-7d&interval=1d
// device = plant.device.device_id (la sonde de la parcelle)
async function lireHistorique(device, metric) {
  // À FAIRE
}

// Phrase affichée sur l'accueil et en AR : "Le sol va bien" / "Il faut continuer de l'entretenir !"
// Basée sur plant.soil_status (state : 'ok', 'dry', 'wet' ; min / max d'humidité)
function messageSol(soilStatus) {
  if (soilStatus.state === 'dry') return { titre: 'Le sol est sec', conseil: 'Pensez à arroser la parcelle !' };
  if (soilStatus.state === 'wet') return { titre: 'Le sol est trop humide', conseil: "Inutile d'arroser pour l'instant." };
  return { titre: 'Le sol va bien', conseil: "Il faut continuer de l'entretenir !" };
}
