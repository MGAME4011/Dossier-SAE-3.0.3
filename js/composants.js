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
//
// LA TECHNIQUE : le texte 3D d'A-Frame ne connaît ni les accents, ni le "°", ni notre police,
// et ses rectangles n'ont pas de coins arrondis. Alors on DESSINE chaque carte sur un <canvas>
// (une image qu'on dessine en JS, comme dans Paint), puis on COLLE ce dessin sur un plan 3D.
// Les 3 étapes : creerToile() → ecrire() → creerPlan3D()

const PIXELS_PAR_UNITE = 400;           // netteté : 400 pixels pour 1 largeur de tracker
const POLICE = '"Bricolage Grotesque"'; // la police du site (css/variables.css)
const CREME = '#f5efe6';                // --texte-clair

// Étape 1 : une toile (canvas) avec un fond brun aux coins arrondis
// largeur et hauteur en unités 3D (1 = largeur du tracker)
function creerToile(largeur, hauteur) {
  const toile = document.createElement('canvas');
  toile.width = largeur * PIXELS_PAR_UNITE;
  toile.height = hauteur * PIXELS_PAR_UNITE;

  const ctx = toile.getContext('2d');
  ctx.fillStyle = 'rgba(46, 34, 28, 0.92)'; // --brun, un peu transparent
  ctx.beginPath();
  ctx.roundRect(0, 0, toile.width, toile.height, 50); // 50 = rayon des coins arrondis
  ctx.fill();
  return toile;
}

// Étape 2 : écrire une ligne de texte sur la toile
// x, y : position en pixels (y = la ligne de base du texte)
// police : comme en CSS, ex. '800 80px "Bricolage Grotesque"'
// alignement : 'left' (x = début du texte) ou 'center' (x = milieu du texte)
function ecrire(toile, texte, x, y, police, couleur, alignement = 'left') {
  const ctx = toile.getContext('2d');
  ctx.font = police;
  ctx.fillStyle = couleur;
  ctx.textAlign = alignement;
  // le dernier nombre = largeur maximum : un texte trop long est resserré pour tenir dans la carte
  ctx.fillText(texte, x, y, toile.width - 60);
}

// Étape 3 : coller la toile sur un plan 3D
function creerPlan3D(toile, largeur, hauteur, position) {
  const plan = document.createElement('a-plane');
  plan.setAttribute('width', largeur);
  plan.setAttribute('height', hauteur);
  plan.setAttribute('position', position);
  // src = le dessin ; transparent = les coins arrondis restent vides ; flat = pas d'ombre, couleurs exactes
  plan.setAttribute('material', { src: toile, transparent: true, shader: 'flat' });
  return plan;
}

// Écran 3 : une bulle de donnée, comme sur la maquette
// "🌡 Température" en petit, "13,2 °C" en gros, et un point brun en dessous
// icone : un emoji ; libelle et valeur : du texte ; position : "x y z"
function creerBulle(icone, libelle, valeur, position) {
  const bulle = document.createElement('a-entity');
  bulle.setAttribute('position', position);

  const toile = creerToile(1.2, 0.5); // = 480 x 200 pixels
  ecrire(toile, icone + ' ' + libelle, 36, 75, '700 46px ' + POLICE, CREME);
  ecrire(toile, valeur, 36, 165, '800 76px ' + POLICE, CREME);

  // Le point posé sur la plante : un disque brun plat
  const point = document.createElement('a-circle');
  point.setAttribute('radius', 0.07);
  point.setAttribute('position', '0 -0.4 0');
  point.setAttribute('material', { color: '#2e221c', shader: 'flat' });

  bulle.append(creerPlan3D(toile, 1.2, 0.5, '0 0 0'), point);
  return bulle;
}

// Écrans 2 et 3 : la carte "Parcelle T03 / Le sol va bien / Il faut continuer de l'entretenir !"
// Classe "carte-panneau" : remplir() (ar.js) la remplace quand le vrai message arrive
function creerCartePanneau(titre, conseil) {
  const toile = creerToile(2.6, 1); // = 1040 x 400 pixels
  const milieu = toile.width / 2;

  // la pilule verte "Parcelle T03"
  const ctx = toile.getContext('2d');
  ctx.fillStyle = '#216b52'; // --vert
  ctx.beginPath();
  ctx.roundRect(milieu - 210, 30, 420, 90, 45);
  ctx.fill();

  ecrire(toile, 'Parcelle T03', milieu, 92, '700 50px ' + POLICE, '#ffffff', 'center');
  ecrire(toile, titre, milieu, 225, '800 84px ' + POLICE, CREME, 'center');
  ecrire(toile, conseil, milieu, 315, '700 46px ' + POLICE, CREME, 'center');

  const carte = creerPlan3D(toile, 2.6, 1, '0 0 0');
  carte.setAttribute('class', 'carte-panneau');
  return carte;
}

// Écrans 2 et 3 : le panneau = la carte + la petite étiquette "… Recherche en cours" (écran 2 seulement)
function creerPanneauEtat() {
  const panneau = document.createElement('a-entity');
  panneau.setAttribute('class', 'panneau');

  const toile = creerToile(1.6, 0.22);
  ecrire(toile, '… Recherche en cours', toile.width / 2, 60, '700 44px ' + POLICE, '#c9d84e', 'center'); // --anis
  const recherche = creerPlan3D(toile, 1.6, 0.22, '0 -0.65 0');
  recherche.setAttribute('class', 'recherche');

  panneau.append(creerCartePanneau('Analyse du sol…', ''), recherche);
  return panneau;
}

// Les autres parcelles du jardin : une étiquette avec leur nom
function creerEtiquette(texte, position) {
  const toile = creerToile(1.2, 0.3);
  ecrire(toile, texte, toile.width / 2, 78, '700 44px ' + POLICE, CREME, 'center');
  return creerPlan3D(toile, 1.2, 0.3, position);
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
