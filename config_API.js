// Réglages du groupe : ce sont les seules lignes à adapter
const API = 'https://web-mmi2.iutbeziers.fr/~damien.marill/jardin-api';
const MON_TRACKER = 't03-sud-centre'; // le slug du tracker de votre groupe
const PACK = 'jardin';     // le pack qui réunit les trackers du jardin

async function lireApi(chemin) {
  const reponse = await fetch(API + chemin);   // envoie la requête
  if (!reponse.ok) throw new Error();       // stoppe en cas d'erreur (404, 500…)
  const json = await reponse.json();           // transforme le texte en objet JS
  return json.data;                            // les données utiles sont dans "data"
}

function lirePlants(plants) {
  return Promise.all(plants.map((plant) => lireApi('/plants/' + plant.code)));
}