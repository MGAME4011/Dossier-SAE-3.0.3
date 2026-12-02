// Morceaux d'interface réutilisés par plusieurs pages (création d'éléments HTML).
// Utilisé par : accueil.js, dashboard.js, ar.js
// Mobile + desktop. À charger APRÈS config_API.js et js/donnees.js.

// Accueil : un bouton de la grille T01 → T10 (T03 = notre parcelle, en surbrillance)
function creerBoutonParcelle(tracker) {
  // À FAIRE : <button class="parcelle"> ; ajouter la classe "active" si tracker.slug === MON_TRACKER
}

// Accueil : carte d'une fleur (photo + nom + description)
// "Retrouvez ces fleurs dans cette parcelle"
function creerCarteFleur(plant) {
  // À FAIRE : <article class="carte-fleur"> avec <img>, <h3>, <p>
  // Photo : assets/images/plantes/ ou GET /species/{slug}/media
}

// AR : panneau du bas "Parcelle T03 / Le sol va bien / Il faut continuer de l'entretenir !"
function creerPanneauEtat(tracker, plants) {
  // À FAIRE : utilise messageSol() de js/donnees.js
}

// AR : bulle de donnée posée sur la caméra (Température, Humidité, Conductivité)
function creerBulleMesure(mesure) {
  // À FAIRE : <div class="bulle-mesure"> icône + libellé + valeur (formater() de config_API.js)
}

// AR : ar.js appelle creerCarte(plant) pour remplir #panneau ;
// cette fonction n'existe plus depuis la suppression de commun.js.
// Version minimale (nom du plant + dernières mesures) pour que le mode AR fonctionne,
// à remplacer par le rendu de la maquette (creerBulleMesure / creerPanneauEtat).
function creerCarte(plant) {
  const carte = document.createElement('article');
  carte.className = 'carte';

  const titre = document.createElement('h3');
  titre.textContent = plant.name + ' · ' + plant.species.common_name;
  carte.append(titre);

  for (const grandeur of plant.latest) {
    const ligne = document.createElement('p');
    ligne.textContent = grandeur.label + ' : ' + formater(grandeur); // formater() : config_API.js
    carte.append(ligne);
  }
  return carte;
}
