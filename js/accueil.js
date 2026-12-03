// La page d'accueil : la grille des parcelles et les fleurs de T03

// Affiche les 10 parcelles, la rangée Nord en haut et la rangée Sud en bas
async function afficherParcelles() {
  const parcelles = await lireParcelles();
  const nord = parcelles.filter((parcelle) => parcelle.name.includes('Nord'));
  const sud = parcelles.filter((parcelle) => !parcelle.name.includes('Nord'));

  const grille = document.querySelector('#parcelles');
  for (const parcelle of nord.concat(sud)) {
    grille.append(creerCaseParcelle(parcelle));
  }
}

// Affiche une carte par espèce de la parcelle
async function afficherFleurs() {
  const parcelle = await lireParcelle();
  const listeFleurs = document.querySelector('#fleurs');
  listeFleurs.replaceChildren();

  for (const groupe of regrouperParEspece(parcelle.plants)) {
    listeFleurs.append(creerCarteFleur(groupe.espece));
  }
}

// Lance l'accueil, avec un message si l'API ne répond pas
async function afficherAccueil() {
  try {
    await afficherParcelles();
    await afficherFleurs();
  } catch (erreur) {
    document.querySelector('#fleurs').textContent =
      "Impossible de charger les fleurs pour l'instant (" + erreur.message + '). Réessayez plus tard.';
  }
}

afficherAccueil();
