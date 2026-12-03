// Graphique "Température" du dashboard : jauge en demi-cercle (Chart.js, type "doughnut")
//   - l'arc est coupé en 5 zones, avec les couleurs de l'état (les mêmes que le gros chiffre) :
//       rouge (trop froid) | jaune (un peu froid) | vert (bonne pour la plante) | jaune (un peu chaud) | rouge (trop chaud)
//     Les zones viennent des limites de la plante (LIMITES.soil_temperature dans js/dashboard.js) ;
//   - une aiguille : un petit triangle qui "entaille" l'arc à la température exacte
//     (en HTML + CSS : <span class="aiguille"> dans dashboard.html, .aiguille dans css/dashboard.css) ;
//   - au centre : la valeur arrondie, "12 °C" (<span class="jauge-valeur">).
// L'aiguille tombe donc toujours dans la couleur du gros chiffre : vert = bonne, jaune = bof, rouge = critique.
// Mobile + desktop. Utilisé par js/dashboard.js. Chart.js doit être chargé avant (dashboard.html).

// limites : { tresBas, bas, haut, tresHaut }, ex. { tresBas: 0, bas: 3, haut: 35, tresHaut: 40 } (en °C)
function dessinerJaugeTemperature(conteneur, valeur, limites) {
  const toile = conteneur.querySelector('canvas');

  // js/dashboard.js redessine à chaque nouvelle mesure : on efface d'abord l'ancien graphique
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  // La jauge commence 5 °C avant la limite "très bas" et finit 5 °C après la limite "très haut"
  const debut = limites.tresBas - 5;  // ex. 0 − 5 = −5 °C, tout à gauche
  const fin = limites.tresHaut + 5;   // ex. 40 + 5 = 45 °C, tout à droite

  new Chart(toile, {
    type: 'doughnut',
    data: {
      datasets: [{
        // La taille de chaque zone = son nombre de degrés (ex. de 3 à 35 °C : 32 degrés de vert)
        data: [
          limites.tresBas - debut,         // trop froid
          limites.bas - limites.tresBas,   // un peu froid
          limites.haut - limites.bas,      // bonne pour la plante
          limites.tresHaut - limites.haut, // un peu chaud
          fin - limites.tresHaut,          // trop chaud
        ],
        // COULEURS_ETAT : js/donnees.js (vert, jaune, rouge)
        backgroundColor: [COULEURS_ETAT.critique, COULEURS_ETAT.bof, COULEURS_ETAT.bien, COULEURS_ETAT.bof, COULEURS_ETAT.critique],
        borderWidth: 0,        // pas d'espace entre les zones : un arc continu
      }],
    },
    options: {
      rotation: -90,       // on commence à gauche…
      circumference: 180,  // … et on fait un demi-tour : un demi-cercle
      cutout: '80%',       // le trou au milieu = 80 % du rayon : un arc fin (si on change ce %, changer aussi .aiguille dans le CSS)
      // La taille de la jauge est donnée par le CSS (.jauge : aspect-ratio 2 / 1, largeur = 2 × hauteur),
      // Chart.js remplit simplement ce bloc. Sinon, quand la fenêtre s'agrandit, Chart.js gardait l'ancienne
      // hauteur : l'arc restait petit et collé à gauche, et l'aiguille (placée par le CSS) tombait à côté
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
  });

  // L'aiguille : on la fait tourner vers la température.
  // 1. Où est la température sur la jauge, en % : 0 % = tout à gauche, 100 % = tout à droite
  let pourcentage = (valeur - debut) / (fin - debut) * 100; // ex. (12 − (−5)) / 50 × 100 = 34 %
  // Elle s'arrête un peu avant les bouts : tout au bout, la moitié du triangle sortirait de l'arc
  if (pourcentage < 3) pourcentage = 3;
  if (pourcentage > 97) pourcentage = 97;
  // 2. Le % devient un angle : −90° = tout à gauche, 0° = en haut, 90° = tout à droite
  const angle = pourcentage / 100 * 180 - 90; // ex. 34 % → −29°
  conteneur.querySelector('.aiguille').style.transform = 'rotate(' + angle + 'deg)';

  conteneur.querySelector('.jauge-valeur').textContent = Math.round(valeur) + ' °C';

  // Pour les lecteurs d'écran (qui ne "voient" pas le canvas) : "Température du sol : 12 °C, bonne pour la plante"
  // L'état ("bien", "bof" ou "critique") est déjà sur la tuile : js/dashboard.js l'a mis (data-etat)
  const etat = conteneur.closest('.tuile').dataset.etat;
  let texte = 'bonne';
  if (etat === 'bof' && valeur < limites.bas) texte = 'un peu froide';
  if (etat === 'bof' && valeur > limites.haut) texte = 'un peu chaude';
  if (etat === 'critique' && valeur < limites.bas) texte = 'trop froide';
  if (etat === 'critique' && valeur > limites.haut) texte = 'trop chaude';
  conteneur.setAttribute('aria-label',
    'Température du sol : ' + Math.round(valeur) + ' °C, ' + texte + ' pour la plante');
}
