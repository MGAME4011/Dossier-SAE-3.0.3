// Affiche le nom du 1er plant de notre parcelle dans la zone #donnees (index.html).
// Fichier aussi chargé par dashboard.html, qui n'a pas de zone #donnees : on ne fait rien dans ce cas.
// Scripts nécessaires avant celui-ci : config_API.js

async function afficherNom() {
  const zone = document.querySelector('#donnees'); // la zone s'appelle #donnees dans index.html (#nom n'existe pas)
  if (!zone) return;
  try {
    // Ces 2 lignes étaient en dehors de la fonction : "await" n'y est pas permis dans un script classique
    const tracker = await lireApi('/ar/trackers/' + MON_TRACKER);
    const plants = await lirePlants(tracker.plants);
    // Variante qui ne lit que le 1er plant :
    // const plant = await lireApi('/plants/' + tracker.plants[0].code);
    const plant = plants[0];
    zone.textContent = plant.name;
  } catch (erreur) {
    zone.textContent = 'Erreur : ' + erreur.message;
  }
}

afficherNom();
