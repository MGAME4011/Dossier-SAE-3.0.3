// Réglages du groupe : ce sont les seules lignes à adapter
const API = 'https://web-mmi2.iutbeziers.fr/~damien.marill/jardin-api';
const MON_TRACKER = 't03-sud-centre'; // le slug du tracker de votre groupe
const PACK = 'jardin';     // le pack qui réunit les trackers du jardin

async function lireApi(chemin) {
  const reponse = await fetch(API + chemin);   // envoie la requête
  if (!reponse.ok) throw new Error(chemin + ' a répondu ' + reponse.status); // stoppe en cas d'erreur (404, 500…)
  const json = await reponse.json();           // transforme le texte en objet JS
  return json.data;                            // les données utiles sont dans "data"
}

// Lit la fiche de chaque plant d'une parcelle (ses dernières mesures), toutes en même temps.
// Utilisé par js/dashboard.js
function lirePlants(plants) {
  return Promise.all(plants.map((plant) => lireApi('/plants/' + plant.code)));
}

// Renvoie une mesure en texte prêt à afficher, ex. "13.2 °C" (ou "—" s'il n'y a pas de valeur).
// Utilisé par js/ar.js (bulles 3D)
function formater(mesure) {
  if (!mesure || mesure.v === null) return '—';
  return mesure.v + (mesure.unit ? ' ' + mesure.unit : '');
}
