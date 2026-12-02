// Réglages du groupe : ce sont les seules lignes à adapter
const API = 'https://web-mmi2.iutbeziers.fr/~damien.marill/jardin-api';
const MON_TRACKER = 't03-sud-centre'; // le slug du tracker de votre groupe
const PACK = 't03-pack';     // le pack qui réunit les trackers du jardin

async function lireApi(chemin) {
  const reponse = await fetch(API + chemin);
  if (!reponse.ok) throw new Error(chemin + ' a répondu ' + reponse.status);
  const json = await reponse.json();
  return json.data;
}

// La fiche complète de chaque plant (dernières mesures, état du sol), en parallèle
function lirePlants(plants) {
  return Promise.all(plants.map((plant) => lireApi('/plants/' + plant.code)));
}

