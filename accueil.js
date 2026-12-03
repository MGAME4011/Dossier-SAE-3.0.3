// Logique de l'écran d'accueil (index.html) : téléphone, tablette et ordinateur
// Maquette "Écran d'accueil" :
//   1. Titre GROUND CHECKER + "Retrouvez les données de la parcelle T03" (écrits dans le HTML)
//   2. Grille des parcelles T01 → T10, rangées comme dans le jardin (T03 en saumon)
//   3. "Retrouvez ces fleurs dans cette parcelle" : une carte par fleur
//   4. Boutons "Informations de la parcelle" (→ dashboard.html) et "Réalité Augmentée" (→ ar.html), dans le HTML
// Scripts nécessaires avant celui-ci : config_API.js, js/donnees.js, js/composants.js

// Le texte court de chaque fleur (celui de la maquette). L'API donne le nom et la photo des fleurs,
// mais ses descriptions sont trop longues pour une petite carte.
// Clé = le slug de l'espèce dans l'API (plant.species.slug)
const DESCRIPTIONS_FLEURS = {
  'euphorbia-characias-wulfenii': "L'euphorbe characias est une plante vivace buissonnante à feuillage persistant qui pousse naturellement dans les milieux secs et rocailleux du bassin méditerranéen.",
  'cistus-creticus-bali': 'Le ciste de Crète est un arbrisseau méditerranéen persistant de la famille des Cistacées, reconnu pour sa floraison rose vif et sa grande résistance à la sécheresse.',
  'phlomis-russeliana': 'Le phlomis de Russell est une plante vivace herbacée de la famille des Lamiacées, originaire de Turquie et de Syrie. Il forme une touffe dense qui couvre bien le sol.',
};

// 2. La grille des parcelles
async function afficherParcelles() {
  const parcelles = await lireParcelles(); // T01 → T10 (js/donnees.js)

  // Comme dans le jardin : la rangée Nord en haut (T06 → T10), la rangée Sud en bas (T01 → T05).
  // On le sait grâce au nom de la parcelle : 'T08 · Nord centre' contient "Nord", 'T03 · Sud centre' non
  const nord = parcelles.filter((parcelle) => parcelle.name.includes('Nord'));
  const sud = parcelles.filter((parcelle) => !parcelle.name.includes('Nord'));

  const grille = document.querySelector('#parcelles');
  for (const parcelle of nord.concat(sud)) { // concat = la liste Nord, puis la liste Sud à la suite
    grille.append(creerCaseParcelle(parcelle)); // js/composants.js
  }
}

// 3. Les fleurs de notre parcelle : une carte par espèce
async function afficherFleurs() {
  const parcelle = await lireParcelle(); // T03 et ses plants (js/donnees.js)
  const listeFleurs = document.querySelector('#fleurs');
  listeFleurs.replaceChildren(); // on enlève "Chargement des fleurs…"

  // Une seule carte par fleur : T03 a 2 plants de Ciste de Crète, mais on n'affiche qu'une carte "Ciste de Crète".
  // dejaAffichees = la liste des espèces qui ont déjà leur carte
  const dejaAffichees = [];
  for (const plant of parcelle.plants) {
    const espece = plant.species;
    if (!dejaAffichees.includes(espece.slug)) {
      dejaAffichees.push(espece.slug);
      // Le texte de la maquette ; pour une fleur qui n'y est pas, son nom scientifique
      const description = DESCRIPTIONS_FLEURS[espece.slug] || espece.scientific_name;
      listeFleurs.append(creerCarteFleur(espece, description)); // js/composants.js
    }
  }
}

async function afficherAccueil() {
  try {
    await afficherParcelles();
    await afficherFleurs();
  } catch (erreur) {
    // L'API ne répond pas : un message à la place des fleurs (sinon "Chargement…" resterait pour toujours)
    document.querySelector('#fleurs').textContent = "Impossible de charger les fleurs pour l'instant. Réessayez plus tard.";
    console.error(erreur);
  }
}

afficherAccueil();
