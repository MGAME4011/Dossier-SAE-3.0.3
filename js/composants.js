// Les morceaux de page créés en JavaScript, utilisés par l'accueil et le dashboard

// Crée une case de la grille des parcelles ("T08"), en saumon si c'est la nôtre
function creerCaseParcelle(parcelle) {
  const caseParcelle = document.createElement('li');
  caseParcelle.className = 'parcelle';
  caseParcelle.textContent = parcelle.name.split(' · ')[0];
  caseParcelle.title = parcelle.name;

  if (parcelle.slug === MON_TRACKER) {
    caseParcelle.classList.add('active');
    caseParcelle.setAttribute('aria-current', 'true');
  }
  return caseParcelle;
}

// Crée la photo d'une fleur, cadrée pareil sur l'accueil et le dashboard
function creerPhotoFleur(espece) {
  const photo = document.createElement('img');
  photo.className = 'photo-fleur';
  photo.src = espece.photo.thumbnails['320'];
  photo.alt = espece.photo.alt_text;
  photo.style.objectPosition = ficheFleur(espece).cadrage;
  photo.title = espece.photo.attribution;
  return photo;
}

// Crée la carte d'une fleur sur l'accueil : photo, nom et description
function creerCarteFleur(espece) {
  const carte = document.createElement('article');
  carte.className = 'carte-fleur';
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

// Crée la carte d'une espèce sur le dashboard : photo, nom et humidité idéale
function creerCartePlante(groupe) {
  const carte = document.createElement('li');
  carte.className = 'carte-plante';
  if (groupe.espece.photo) carte.append(creerPhotoFleur(groupe.espece));

  const texte = document.createElement('div');

  const nom = document.createElement('h3');
  nom.textContent = groupe.espece.common_name;

  const sol = groupe.plants[0].soil_status;
  const zone = document.createElement('p');
  zone.className = 'zone-plante';
  zone.textContent = 'Humidité idéale : ' + sol.min + ' à ' + sol.max + ' %';

  texte.append(nom, zone);
  carte.append(texte);
  return carte;
}
