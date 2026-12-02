// Page de test (test.html) : ouvrir la console (F12).
// Vérifie que l'API répond et affiche les données brutes de notre parcelle.
// Script nécessaire avant celui-ci : config_API.js

async function testerApi() {
  const tracker = await lireApi('/ar/trackers/' + MON_TRACKER);
  console.log('Tracker :', tracker);

  const fiches = await lirePlants(tracker.plants);
  for (const fiche of fiches) {
    console.group(fiche.name + ' — ' + fiche.species.common_name);
    console.table(fiche.latest.map((m) => ({ grandeur: m.label, cle: m.sensor, valeur: m.v, unite: m.unit })));
    console.log('État du sol :', fiche.soil_status);
    console.groupEnd();
  }
}

testerApi().catch((erreur) => console.error('Test API échoué :', erreur));
