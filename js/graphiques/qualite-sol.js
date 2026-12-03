// Schéma "Qualité du sol" du dashboard : une jauge horizontale avec un curseur,
// comme l'indice UV ou la qualité de l'air dans les applis météo.
//   - la barre est coupée en 3 zones : Sec | Idéal | Trop humide
//   - la zone où se trouve le sol est en couleur vive, les 2 autres sont pâles
//   - un curseur rond montre l'humidité actuelle, avec sa valeur dans une bulle au-dessus
// Pas de Chart.js ici : c'est du HTML (dashboard.html) et du CSS (css/dashboard.css).
// Le JS ne fait que régler la taille des zones et la position du curseur.
// Mobile + desktop. Utilisé par dashboard.js.

// etatSol = plant.soil_status : { state: 'ok', moisture: 15.2, min: 5, max: 25, … }
function dessinerQualiteSol(conteneur, etatSol) {
  // 1. La taille des 3 zones, avec flex-grow : chaque zone prend une part de la largeur
  //    proportionnelle à son nombre. Ex. 5 + 20 + 15 = 40 parts : la zone "Sec" fait 5/40 de la barre
  conteneur.querySelector('.zone-sec').style.flexGrow = etatSol.min;                  // de 0 à 5 %
  conteneur.querySelector('.zone-ideal').style.flexGrow = etatSol.max - etatSol.min;  // de 5 à 25 %
  conteneur.querySelector('.zone-humide').style.flexGrow = 15;                        // de 25 à 40 %

  // 2. La zone où est le sol reçoit la classe "active" (couleur vive en CSS).
  //    L'API dit la zone dans "state" : dry = sec, ok = idéal, wet = trop humide
  const ZONES = { dry: '.zone-sec', ok: '.zone-ideal', wet: '.zone-humide' };
  for (const zone of conteneur.querySelectorAll('.zone')) {
    zone.classList.remove('active'); // on enlève l'ancienne (la page se recharge toutes les minutes)
  }
  conteneur.querySelector(ZONES[etatSol.state]).classList.add('active');

  // 3. Le curseur : placé en % depuis la gauche. L'échelle va de 0 à max + 15 (ex. 40 %)
  //    Ex. 15,2 % d'humidité sur une échelle de 40 → 15,2 / 40 × 100 = 38 % depuis la gauche
  const echelle = etatSol.max + 15;
  let position = etatSol.moisture / echelle * 100;
  if (position > 100) position = 100; // un sol détrempé : le curseur reste au bout de la barre

  const curseur = conteneur.querySelector('.curseur');
  curseur.style.left = position + '%';
  curseur.querySelector('.curseur-valeur').textContent = enTexte(etatSol.moisture) + ' %'; // js/donnees.js
}
