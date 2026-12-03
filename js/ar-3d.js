// Les objets 3D du mode AR (A-Frame) : le panneau, les bulles de mesure, les étiquettes des autres parcelles.
// Utilisé par js/ar.js, qui les accroche au tracker. Chargé par ar.html seulement.
// Unité : 1 = la largeur du tracker.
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
  // Largeur maximum : un texte trop long est resserré pour tenir dans la carte (30 px de marge de chaque côté).
  // Centré : toute la largeur de la carte. À gauche : de x jusqu'au bord droit
  let largeurMax = toile.width - x - 30;
  if (alignement === 'center') largeurMax = toile.width - 60;
  ctx.fillText(texte, x, y, largeurMax);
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

// ---------- Écrans 2 et 3 : le panneau sous le tracker ----------

// La carte "Parcelle T03 / Le sol va bien / Il faut continuer de l'entretenir !"
// Classe "carte-panneau" : js/ar.js la remplace à chaque nouvelle mesure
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

// Le panneau = la carte + la petite étiquette "… Recherche en cours" (écran 2 seulement)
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

// ---------- Écran 3 : les bulles de mesure autour du tracker ----------

// Charge une image (l'icône SVG) et attend qu'elle soit prête avant de la dessiner
function chargerImage(src) {
  return new Promise((ok, echec) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => echec(new Error('Icône introuvable : ' + src));
    img.src = src;
  });
}

// Repeint toutes les parties visibles de l'icône (noire) avec une seule couleur
function colorerIcone(img, couleur) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, 256, 256);
  ctx.globalCompositeOperation = 'source-in'; // la suite ne peint QUE là où l'icône est dessinée
  ctx.fillStyle = couleur;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

// Une bulle : l'icône colorée à gauche, le nom de la mesure (jaune) et sa valeur (blanc) à droite.
// La même fonction sert pour toutes les mesures (js/ar.js l'appelle dans une boucle)
async function creerBulleAvecIcone(icone, couleur, libelle, valeur, position) {
  const toile = creerToile(1.6, 0.65); // = 640 x 260 pixels

  // Icône à gauche : (x, y, largeur, hauteur)
  const img = await chargerImage(icone);
  toile.getContext('2d').drawImage(colorerIcone(img, couleur), 30, 60, 140, 140);

  // Le nom et la valeur à droite de l'icône
  ecrire(toile, libelle, 200, 105, '700 44px ' + POLICE, '#f4d35e'); // --jaune
  ecrire(toile, valeur, 200, 195, '800 76px ' + POLICE, '#ffffff');

  return creerPlan3D(toile, 1.6, 0.65, position);
}

// Un point noir fixé sur le tracker, relié par un trait au bas de sa bulle
function creerPointAncre(positionPoint, positionBulle) {
  const repere = document.createElement('a-entity');

  const point = document.createElement('a-sphere');
  point.setAttribute('radius', 0.05);
  point.setAttribute('color', '#000000');
  point.setAttribute('position', positionPoint);

  const [x, y, z] = positionBulle.split(' ').map(Number);
  const basBulle = x + ' ' + (y - 0.325) + ' ' + z; // 0.325 = moitié de la hauteur d'une bulle

  const trait = document.createElement('a-entity');
  trait.setAttribute('line', 'start: ' + positionPoint + '; end: ' + basBulle + '; color: #000000');

  repere.append(point, trait);
  return repere;
}

// ---------- Les autres parcelles du jardin : une étiquette avec leur nom ----------
function creerEtiquette(texte, position) {
  const toile = creerToile(1.2, 0.3);
  ecrire(toile, texte, toile.width / 2, 78, '700 44px ' + POLICE, CREME, 'center');
  return creerPlan3D(toile, 1.2, 0.3, position);
}
