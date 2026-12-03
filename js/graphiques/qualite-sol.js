// Schéma "Qualité du sol" du dashboard : une jauge horizontale avec un curseur,
// comme l'indice UV ou la qualité de l'air dans les applis météo.
//   - la barre est coupée en 3 zones : Sec | Idéal | Trop humide
//   - les couleurs sont celles de l'état (comme le gros chiffre et la jauge de température) :
//       Sec = rouge (trop sec) puis jaune (un peu sec) | Idéal = vert | Trop humide = jaune (un peu humide) puis rouge
//   - la zone où se trouve le sol est en couleur vive, les 2 autres sont pâles
//   - un curseur rond montre l'humidité actuelle, avec sa valeur dans une bulle au-dessus
// Pas de Chart.js ici : c'est du HTML (dashboard.html) et du CSS (css/dashboard.css).
// Le JS ne fait que régler la taille des zones, l'endroit où la couleur change, et la position du curseur.
// Mobile + desktop. Utilisé par js/dashboard.js.

// etatSol = plant.soil_status : { state: 'ok', moisture: 15.2, min: 5, max: 25, … }
// limites = les limites de l'humidité (LIMITES.soil_moisture dans js/dashboard.js) : { tresBas: 3, bas: 5, haut: 25, tresHaut: 30 }
function dessinerQualiteSol(conteneur, etatSol, limites) {
  const zoneSec = conteneur.querySelector('.zone-sec');
  const zoneIdeal = conteneur.querySelector('.zone-ideal');
  const zoneHumide = conteneur.querySelector('.zone-humide');

  // 1. La taille des 3 zones, avec flex-grow : chaque zone prend une part de la largeur
  //    proportionnelle à son nombre. Ex. 5 + 20 + 15 = 40 parts : la zone "Sec" fait 5/40 de la barre
  zoneSec.style.flexGrow = limites.bas;                  // de 0 à 5 %
  zoneIdeal.style.flexGrow = limites.haut - limites.bas; // de 5 à 25 %
  zoneHumide.style.flexGrow = 15;                        // de 25 à 40 %

  // 2. L'endroit où la couleur change dans les zones Sec et Trop humide (variable CSS --coupure, en %)
  //    Sec : rouge de 0 à 3 % (trop sec), puis jaune de 3 à 5 % → la couleur change à 3 / 5 = 60 % de la zone
  //    Trop humide : jaune de 25 à 30 % (un peu humide), puis rouge → la couleur change à 5 / 15 = 33 % de la zone
  zoneSec.style.setProperty('--coupure', limites.tresBas / limites.bas * 100 + '%');
  zoneHumide.style.setProperty('--coupure', (limites.tresHaut - limites.haut) / 15 * 100 + '%');

  // 3. La zone où est le sol reçoit la classe "active" (couleur vive en CSS).
  //    L'API dit la zone dans "state" : dry = sec, ok = idéal, wet = trop humide
  const ZONES = { dry: '.zone-sec', ok: '.zone-ideal', wet: '.zone-humide' };
  for (const zone of conteneur.querySelectorAll('.zone')) {
    zone.classList.remove('active'); // on enlève l'ancienne (la page se recharge toutes les minutes)
  }
  conteneur.querySelector(ZONES[etatSol.state]).classList.add('active');

  // 4. Le curseur : placé en % depuis la gauche. L'échelle va de 0 à haut + 15 (ex. 40 %)
  //    Ex. 15,2 % d'humidité sur une échelle de 40 → 15,2 / 40 × 100 = 38 % depuis la gauche
  const echelle = limites.haut + 15;
  let position = etatSol.moisture / echelle * 100;
  if (position > 100) position = 100; // un sol détrempé : le curseur reste au bout de la barre

  const curseur = conteneur.querySelector('.curseur');
  curseur.style.left = position + '%';
  curseur.querySelector('.curseur-valeur').textContent = nombreEnTexte(etatSol.moisture) + ' %'; // js/donnees.js
}
