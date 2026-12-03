// Les morceaux de page créés en JavaScript : une fonction = un morceau, réutilisé pour chaque élément d'une liste.
// Utilisé par : js/accueil.js (cases des parcelles, cartes des fleurs), js/dashboard.js (cartes des plantes)
// (Les objets 3D du mode AR sont à part, dans js/ar-3d.js)
// À charger APRÈS js/config_API.js et js/donnees.js.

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

// Accueil ET dashboard : la photo d'une espèce, recadrée (même photo, même format sur les 2 pages).
// La taille du cadre est dans css/commun.css (.photo-fleur), le cadrage dans la liste FLEURS (js/donnees.js)
// espece = plant.species de l'API : { slug, common_name, photo: { thumbnails, alt_text, attribution } }
function creerPhotoFleur(espece) {
  const photo = document.createElement('img');
  photo.className = 'photo-fleur';
  photo.src = espece.photo.thumbnails['320'];           // la photo en petit (320 px de large) : plus rapide à charger
  photo.alt = espece.photo.alt_text;                    // la description de la photo, lue par les lecteurs d'écran
  photo.style.objectPosition = ficheFleur(espece).cadrage; // la partie de la photo qu'on garde (ex. '50% 15%')
  // Les photos viennent de Wikimedia Commons : leur licence demande de citer l'auteur.
  // title = une bulle qui s'affiche quand la souris passe sur la photo (rien d'écrit sous le texte)
  photo.title = espece.photo.attribution;               // ex. "Photo : Pancrat · CC BY-SA 3.0 · Wikimedia Commons"
  return photo;
}

// Accueil : la carte d'une fleur ("Retrouvez ces fleurs dans cette parcelle")
//   <article class="carte-fleur">  photo à gauche | nom (jaune) + description à droite
// espece = plant.species de l'API ; la description vient de la liste FLEURS (js/donnees.js)
function creerCarteFleur(espece) {
  const carte = document.createElement('article');
  carte.className = 'carte-fleur';

  // La photo vient de l'API. Certaines espèces n'en ont pas : alors la carte n'a que du texte
  if (espece.photo) carte.append(creerPhotoFleur(espece));

  const texte = document.createElement('div');
  texte.className = 'texte-fleur';

  const nom = document.createElement('h3');
  nom.textContent = espece.common_name;

  const paragraphe = document.createElement('p');
  paragraphe.textContent = ficheFleur(espece).texte;

  texte.append(nom, paragraphe);
  carte.append(texte);
  return carte;
}

// Dashboard : la carte d'UNE espèce de la parcelle, avec ses plants. La même fonction sert pour toutes les espèces
// (js/dashboard.js l'appelle dans une boucle). Les 2 Cistes de Crète de T03 ont donc une seule carte.
//   <li class="carte-plante" data-etat="bien">  photo | Ciste de Crète / Ladanum · CIS-03, Pétale · CIS-04 / Le sol va bien / Humidité idéale : 5 à 25 %
// groupe = un groupe de regrouperParEspece (js/donnees.js) : { espece, plants: [fiches de l'API GET /plants/{code}] }
// etat = "bien", "bof" ou "critique" (calculé par js/dashboard.js) : le verdict prend la couleur de l'état
function creerCartePlante(groupe, etat) {
  const carte = document.createElement('li');
  carte.className = 'carte-plante';
  if (etat) carte.dataset.etat = etat; // même système de couleurs que les tuiles (css/dashboard.css)

  // La même photo que sur l'accueil, au même format
  if (groupe.espece.photo) carte.append(creerPhotoFleur(groupe.espece));

  const texte = document.createElement('div');

  const nom = document.createElement('h3');
  nom.textContent = groupe.espece.common_name;             // "Ciste de Crète"

  // Le nom et le code de chaque plant de cette espèce : "Ladanum · CIS-03, Pétale · CIS-04"
  const noms = [];
  for (const plant of groupe.plants) {
    noms.push(plant.name + ' · ' + plant.code);
  }
  const codes = document.createElement('p');
  codes.className = 'code-plante';
  codes.textContent = noms.join(', ');                     // join = la liste mise bout à bout, séparée par ", "

  // Chaque espèce a SA zone d'humidité idéale (dans l'API) : le verdict peut changer d'une espèce à l'autre.
  // Les plants d'une même espèce ont la même sonde et la même zone : le 1er suffit
  const sol = groupe.plants[0].soil_status;
  const verdict = document.createElement('p');
  verdict.className = 'verdict-plante';
  verdict.textContent = messageSol(sol).titre;             // js/donnees.js : "Le sol va bien"

  const zone = document.createElement('p');
  zone.className = 'zone-plante';
  zone.textContent = 'Humidité idéale : ' + sol.min + ' à ' + sol.max + ' %';

  texte.append(nom, codes, verdict, zone);
  carte.append(texte);
  return carte;
}
