// Les objets 3D de l'AR. Le texte 3D d'A-Frame ne gère ni les accents ni notre police :
// on dessine donc chaque carte sur un canvas, puis on la colle sur un plan 3D.
// Les 3 étapes : creerToile() → ecrire() → creerPlan3D()

const PIXELS_PAR_UNITE = 400;
const POLICE = '"Bricolage Grotesque"';
const CREME = '#f5efe6';
const JAUNE = '#f4d35e';

// Crée une toile (canvas) brune aux coins arrondis
function creerToile(largeur, hauteur) {
  const toile = document.createElement('canvas');
  toile.width = largeur * PIXELS_PAR_UNITE;
  toile.height = hauteur * PIXELS_PAR_UNITE;

  const ctx = toile.getContext('2d');
  ctx.fillStyle = 'rgba(46, 34, 28, 0.92)';
  ctx.beginPath();
  ctx.roundRect(0, 0, toile.width, toile.height, 50);
  ctx.fill();
  return toile;
}

// Écrit une ligne de texte sur la toile (resserrée si elle est trop longue)
function ecrire(toile, texte, x, y, police, couleur, alignement = 'left') {
  const ctx = toile.getContext('2d');
  ctx.font = police;
  ctx.fillStyle = couleur;
  ctx.textAlign = alignement;
  let largeurMax = toile.width - x - 30;
  if (alignement === 'center') largeurMax = toile.width - 60;
  ctx.fillText(texte, x, y, largeurMax);
}

// Colle la toile sur un plan 3D
function creerPlan3D(toile, largeur, hauteur, position) {
  const plan = document.createElement('a-plane');
  plan.setAttribute('width', largeur);
  plan.setAttribute('height', hauteur);
  plan.setAttribute('position', position);
  plan.setAttribute('material', { src: toile, transparent: true, shader: 'flat' });
  return plan;
}

// Crée la carte "Parcelle T03 / Le sol va bien / conseil" sous le tracker
function creerCartePanneau(titre, conseil) {
  const toile = creerToile(2.6, 1);
  const milieu = toile.width / 2;

  const ctx = toile.getContext('2d');
  ctx.fillStyle = '#216b52';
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

// Crée le panneau complet : la carte et l'étiquette "… Recherche en cours"
function creerPanneauEtat() {
  const panneau = document.createElement('a-entity');
  panneau.setAttribute('class', 'panneau');

  const toile = creerToile(1.6, 0.22);
  ecrire(toile, '… Recherche en cours', toile.width / 2, 60, '700 44px ' + POLICE, '#c9d84e', 'center');
  const recherche = creerPlan3D(toile, 1.6, 0.22, '0 -0.65 0');
  recherche.setAttribute('class', 'recherche');

  panneau.append(creerCartePanneau('Analyse du sol…', ''), recherche);
  return panneau;
}

// Charge une image et attend qu'elle soit prête
function chargerImage(src) {
  return new Promise((ok, echec) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => echec(new Error('Icône introuvable : ' + src));
    img.src = src;
  });
}

// Repeint une icône noire dans une autre couleur
function colorerIcone(img, couleur) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, 256, 256);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = couleur;
  ctx.fillRect(0, 0, 256, 256);
  return canvas;
}

// Crée une bulle de mesure : l'icône et le nom en jaune, la valeur en blanc
async function creerBulleAvecIcone(icone, libelle, valeur, position) {
  const toile = creerToile(1.6, 0.65);

  const img = await chargerImage(icone);
  toile.getContext('2d').drawImage(colorerIcone(img, JAUNE), 30, 60, 140, 140);

  ecrire(toile, libelle, 200, 105, '700 44px ' + POLICE, JAUNE);
  ecrire(toile, valeur, 200, 195, '800 76px ' + POLICE, '#ffffff');

  return creerPlan3D(toile, 1.6, 0.65, position);
}

// Crée un point noir sur le tracker, relié à sa bulle par un trait
function creerPointAncre(positionPoint, positionBulle) {
  const repere = document.createElement('a-entity');

  const point = document.createElement('a-sphere');
  point.setAttribute('radius', 0.05);
  point.setAttribute('color', '#000000');
  point.setAttribute('position', positionPoint);

  const [x, y, z] = positionBulle.split(' ').map(Number);
  const basBulle = x + ' ' + (y - 0.325) + ' ' + z;

  const trait = document.createElement('a-entity');
  trait.setAttribute('line', 'start: ' + positionPoint + '; end: ' + basBulle + '; color: #000000');

  repere.append(point, trait);
  return repere;
}

// Crée l'étiquette avec le nom d'une autre parcelle
function creerEtiquette(texte, position) {
  const toile = creerToile(1.2, 0.3);
  ecrire(toile, texte, toile.width / 2, 78, '700 44px ' + POLICE, CREME, 'center');
  return creerPlan3D(toile, 1.2, 0.3, position);
}
