const tracker = await lireApi('/ar/trackers/' + MON_TRACKER);
const plants = await lirePlants(tracker.plants);

async function afficherNom() {
      const zone = document.querySelector('#nom');
      try {
        const tracker = await lireApi('/ar/trackers/' + MON_TRACKER);
        const plant = await lireApi('/plants/' + tracker.plants[0].code);
        zone.textContent = plant.name;
      } catch (erreur) {
        zone.textContent = 'Erreur : ' + erreur.message;
      }
    }
    
afficherNom();