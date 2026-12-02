// Tableau de bord : affiche les données de notre parcelle (MON_TRACKER).
//Etapes de principe
//   1. lire le tracker   2. lire ses plants   3. remplacer "Chargement…" par les données
//   4. recommencer toutes les minutes
// Chargé par index.html (zone #donnees) ET par dashboard.html (cartes .carte-mesure + #statut-donnees).
// Scripts nécessaires avant celui-ci : config_API.js, js/composants.js (creerCarte)

const zoneDonnees = document.querySelector('#donnees');           // index.html
const statutDonnees = document.querySelector('#statut-donnees');  // dashboard.html
const cartesMesures = document.querySelectorAll('.carte-mesure'); // dashboard.html

async function afficherTableauDeBord() {
  try {
    const tracker = await lireApi('/ar/trackers/' + MON_TRACKER);
    const plants = await lirePlants(tracker.plants);

    // index.html : une carte par plant (nom, espèce, dernières mesures), comme dans l'exemple
    const plante = plants[0]; // 0 = la 1re plante, 1 = la 2e, etc.
    if (zoneDonnees){
      zoneDonnees.replaceChildren(creerCarte(plante));
    }

    // dashboard.html : la dernière valeur de chaque grandeur (data-metric = clé "sensor" de l'API).
    // Tous les plants de T03 sont mesurés par la même sonde : le 1er plant suffit.
    for (const carte of cartesMesures) {
      const mesure = plants[0].latest.find((m) => m.sensor === carte.dataset.metric);
      carte.querySelector('.valeur').textContent = formater(mesure); // formater() : config_API.js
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

afficherTableauDeBord();
// La sonde envoie toutes les 5 min et l'API garde ses réponses 60 s en cache : inutile de recharger plus souvent
setInterval(afficherTableauDeBord, 60 * 1000);
