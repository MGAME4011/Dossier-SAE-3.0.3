// Place les 3 zones (Sec, Idéal, Trop humide) et le curseur de l'humidité actuelle (sans Chart.js)
function dessinerQualiteSol(conteneur, etatSol, limites) {
  const zoneSec = conteneur.querySelector('.zone-sec');
  const zoneIdeal = conteneur.querySelector('.zone-ideal');
  const zoneHumide = conteneur.querySelector('.zone-humide');

  zoneSec.style.flexGrow = limites.bas;
  zoneIdeal.style.flexGrow = limites.haut - limites.bas;
  zoneHumide.style.flexGrow = 15;

  zoneSec.style.setProperty('--coupure', limites.tresBas / limites.bas * 100 + '%');
  zoneHumide.style.setProperty('--coupure', (limites.tresHaut - limites.haut) / 15 * 100 + '%');

  const ZONES = { dry: '.zone-sec', ok: '.zone-ideal', wet: '.zone-humide' };
  for (const zone of conteneur.querySelectorAll('.zone')) {
    zone.classList.remove('active');
  }
  conteneur.querySelector(ZONES[etatSol.state]).classList.add('active');

  const echelle = limites.haut + 15;
  let position = etatSol.moisture / echelle * 100;
  if (position > 100) position = 100;

  const curseur = conteneur.querySelector('.curseur');
  curseur.style.left = position + '%';
  curseur.querySelector('.curseur-valeur').textContent = nombreEnTexte(etatSol.moisture) + ' %';
}
