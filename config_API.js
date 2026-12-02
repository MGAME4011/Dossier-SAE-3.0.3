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

// Permet de lire l'API qui correspond aux plantes (ne permet pas encore d'exploiter leurs données)
function lirePlants(plants) {
  return Promise.all(plants.map((plant) => lireApi('/plants/' + plant.code)));
}


// Renvoie la mesure portant ce label, ou undefined si elle n'existe pas
function trouverMesure(plant, label) {
  return plant.latest.find((mesure) => mesure.label === label);
}

// Renvoie un texte prêt à afficher
function formater(mesure) {
  if (!mesure || mesure.v === null) return '—';
  return mesure.v + (mesure.unit ? ' ' + mesure.unit : '');
}

// Exemple mis en commentaire (pas supprimé) : `plants` et `zone` n'existent pas dans ce fichier,
// ces 2 lignes provoquaient une erreur au chargement de toutes les pages.
// À réutiliser dans le script d'une page, une fois les plants lus avec lirePlants() :
// const mesure = plants[0].latest[0]; // 1er plant, 1re mesure
// zone.textContent = `${mesure.label} : ${mesure.v ?? '—'} ${mesure.unit ?? ''}`;
