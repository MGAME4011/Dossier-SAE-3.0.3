// Les réglages de notre groupe et la lecture de l'API
const API = 'https://web-mmi2.iutbeziers.fr/~damien.marill/jardin-api';
const MON_TRACKER = 't03-sud-centre';
const PACK = 'jardin';

// Demande une adresse à l'API et renvoie ses données (erreur si l'API ne répond pas bien)
async function lireApi(chemin) {
  const reponse = await fetch(API + chemin);
  if (!reponse.ok) throw new Error(chemin + ' a répondu ' + reponse.status);
  const json = await reponse.json();
  return json.data;
}

// Lit la fiche de chaque plant en même temps
function lirePlants(plants) {
  return Promise.all(plants.map((plant) => lireApi('/plants/' + plant.code)));
}

// Transforme une mesure en texte, par exemple "13.2 °C", ou "—" s'il n'y a rien
function formater(mesure) {
  if (!mesure || mesure.v === null) return '—';
  return mesure.v + (mesure.unit ? ' ' + mesure.unit : '');
}
