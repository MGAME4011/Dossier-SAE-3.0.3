// Morceaux d'interface réutilisés par plusieurs pages (création d'éléments HTML et 3D).
// Utilisé par : accueil.js, dashboard.js, ar.js
// Mobile + desktop. À charger APRÈS config_API.js et js/donnees.js.

// Accueil : une case de la grille T01 → T10, avec le nom court de la parcelle ("T08")
// Notre parcelle (MON_TRACKER, T03) reçoit la classe "active" : elle est en saumon (css/accueil.css)
// parcelle = une parcelle de l'API : { slug: 't08-nord-centre', name: 'T08 · Nord centre', … }
// Une case et pas un bouton : la grille montre où est T03 dans le jardin, on ne clique pas dessus
function creerCaseParcelle(parcelle) {
  const caseParcelle = document.createElement('li');
  caseParcelle.className = 'parcelle';
  caseParcelle.textContent = parcelle.name.split(' · ')[0]; // 'T08 · Nord centre' → coupé au " · " → 'T08'
  caseParcelle.title = parcelle.name;                        // le nom complet quand la souris passe dessus

  if (parcelle.slug === MON_TRACKER) {
    caseParcelle.classList.add('active');
    caseParcelle.setAttribute('aria-current', 'true'); // les lecteurs d'écran disent que c'est la parcelle actuelle
  }
  return caseParcelle;
}

// Accueil : la carte d'une fleur ("Retrouvez ces fleurs dans cette parcelle")
//   <article class="carte-fleur">  photo à gauche | nom (jaune) + description à droite
// espece = plant.species de l'API : { common_name: 'Ciste de Crète', photo: { thumbnails, alt_text, attribution }, … }
// description = le texte court écrit pour la maquette, cadrage = la partie de la photo à garder
// (les 2 viennent de la liste FLEURS dans accueil.js)
function creerCarteFleur(espece, description, cadrage) {
  const carte = document.createElement('article');
  carte.className = 'carte-fleur';

  // La photo vient de l'API. Certaines espèces n'en ont pas : alors la carte n'a que du texte
  if (espece.photo) {
    const photo = document.createElement('img');
    photo.src = espece.photo.thumbnails['320']; // la photo en petit (320 px de large) : plus rapide à charger
    photo.alt = espece.photo.alt_text;          // la description de la photo, lue par les lecteurs d'écran
    photo.style.objectPosition = cadrage;       // la partie de la photo qu'on garde dans le cadre (ex. '50% 15%')
    // Les photos viennent de Wikimedia Commons : leur licence demande de citer l'auteur.
    // title = une bulle qui s'affiche quand la souris passe sur la photo (rien d'écrit sous le texte)
    photo.title = espece.photo.attribution;     // ex. "Photo : Pancrat · CC BY-SA 3.0 · Wikimedia Commons"
    carte.append(photo);
  }

  const texte = document.createElement('div');
  texte.className = 'texte-fleur';

  const nom = document.createElement('h3');
  nom.textContent = espece.common_name;

  const paragraphe = document.createElement('p');
  paragraphe.textContent = description;

  texte.append(nom, paragraphe);
  carte.append(texte);
  return carte;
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
