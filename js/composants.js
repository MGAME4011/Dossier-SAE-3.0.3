// Morceaux d'interface réutilisés par plusieurs pages (création d'éléments HTML et 3D).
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

// ================= AR : objets 3D (A-Frame) =================
// Unité : 1 = la largeur du tracker. Les objets sont accrochés au tracker par ar.js.

// Un rectangle de couleur (fond de panneau, pilule…)
function creerFond3D(largeur, hauteur, couleur, position) {
  const fond = document.createElement('a-plane');
  fond.setAttribute('width', largeur);
  fond.setAttribute('height', hauteur);
  fond.setAttribute('color', couleur);
  fond.setAttribute('opacity', 0.92);
  fond.setAttribute('position', position);
  return fond;
}

// Un texte 3D centré. "largeur" règle la taille du texte : plus elle est grande, plus le texte est gros.
// La police 3D ne connaît que l'ASCII : sansAccents() enlève les accents ("Humidité" → "Humidite")
function creerTexte3D(valeur, couleur, largeur, position) {
  const texte = document.createElement('a-text');
  texte.setAttribute('value', sansAccents(valeur));
  texte.setAttribute('color', couleur);
  texte.setAttribute('align', 'center');
  texte.setAttribute('width', largeur);
  texte.setAttribute('position', position);
  return texte;
}

// Écrans 2 et 3 : le panneau d'information EN 3D
// "Parcelle T03 / Le sol va bien / Il faut continuer de l'entretenir ! / ... Recherche en cours"
// Les textes .titre-sol et .conseil-sol sont remplis par remplir() (ar.js) avec messageSol() (js/donnees.js)
function creerPanneauEtat() {
  const panneau = document.createElement('a-entity');
  panneau.setAttribute('class', 'panneau');

  const titre = creerTexte3D('Analyse du sol...', '#ffffff', 3.8, '0 0.06 0.01');
  titre.setAttribute('class', 'titre-sol');

  const conseil = creerTexte3D('', '#ffffff', 2.5, '0 -0.18 0.01');
  conseil.setAttribute('class', 'conseil-sol');

  const recherche = creerTexte3D('... Recherche en cours', '#c9d84e', 2.2, '0 -0.38 0.01'); // --anis
  recherche.setAttribute('class', 'recherche');

  panneau.append(
    creerFond3D(2.6, 1.05, '#2e221c', '0 0 0'),                   // fond brun (--brun)
    creerFond3D(1.2, 0.26, '#216b52', '0 0.32 0.01'),             // pilule verte (--vert)
    creerTexte3D('Parcelle T03', '#ffffff', 2.4, '0 0.32 0.02'),
    titre,
    conseil,
    recherche,
  );
  return panneau;
}

// Écran 3 : une bulle de donnée EN 3D, posée sur la parcelle (Température, Humidité, Conductivité)
// libelle : GRANDEURS[…].libelle (js/donnees.js) ; mesure : un élément de plant.latest ; position : "x y z"
// Une bulle 3D générique : un titre, une valeur déjà en texte, une position
function creerBulle(libelle, valeur, position) {
  const bulle = document.createElement('a-entity');
  bulle.setAttribute('position', position);

  const point = document.createElement('a-sphere');
  point.setAttribute('radius', 0.07);
  point.setAttribute('color', '#2e221c');
  point.setAttribute('position', '0 -0.6 0');

// Texte plus petit pour les titres longs ("Conductivité de l'eau")
  // Taille du titre (avant : 2.1 ou 3)
  const tailleTitre = libelle.length > 15 ? 2.7 : 3.9;

  bulle.append(
    creerFond3D(1.6, 0.7, '#2e221c', '0 0 0'),            // fond agrandi (avant : 1.2 x 0.55)
    creerTexte3D(libelle, '#f4d35e', tailleTitre, '0 0.16 0.01'),
    creerTexte3D(valeur, '#ffffff', 5.2, '0 -0.13 0.01'), // valeur (avant : 4)
    point,
  );
  return bulle;
}

// Une bulle pour une mesure de capteur (un élément de plant.latest)
function creerBulleMesure(libelle, mesure, position) {
  const valeur = formater(mesure).replace('°', '').replace('.', ',');
  return creerBulle(libelle, valeur, position);
}

// La police 3D d'A-Frame ne connaît que l'ASCII : « Crète » s'afficherait « Crte »
// (déplacée depuis ar.js : utilisée par ar.js ET par les fonctions 3D ci-dessus)
function sansAccents(texte) {
  return texte.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[–—]/g, '-');
}

// Utilisée par dashboard.js (zone #donnees de index.html) : une carte par plant
// (nom du plant + dernières mesures).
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
