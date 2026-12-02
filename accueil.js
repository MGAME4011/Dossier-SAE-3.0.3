// Logique de l'écran d'accueil (index.html) — mobile + desktop
// Maquette "Écran d'accueil" :
//   1. Titre GROUND CHECKER + "Retrouvez les données de la parcelle T03"
//   2. Grille des parcelles T01 → T10 (T03 en surbrillance)
//   3. "Retrouvez ces fleurs dans cette parcelle" : une carte par fleur
//   4. Bouton "Informations de la parcelle" → dashboard.html
// Scripts nécessaires avant celui-ci : config_API.js, js/donnees.js, js/composants.js

async function afficherAccueil() {
  // À FAIRE :
  // - lireParcelles()  → creerBoutonParcelle() dans la grille
  // - lireParcelle()   → creerCarteFleur() pour chaque espèce (sans doublon : 2 plants peuvent être la même fleur)
}

afficherAccueil();
