// Graphique "Température" du dashboard : jauge en demi-cercle (Chart.js, type "doughnut"),
// dessinée comme sur la maquette :
//   - 5 cases de 6 °C, de 0 °C (à gauche, saumon) à 30 °C (à droite, vert foncé), toutes en couleur vive ;
//   - une aiguille : un petit triangle qui "entaille" l'arc à la température exacte
//     (en HTML + CSS : <span class="aiguille"> dans dashboard.html, .aiguille dans css/dashboard.css) ;
//   - au centre : l'indicateur "✓ Bonne", "Trop froide" ou "Trop chaude" (<span class="jauge-etat">)
//     et la valeur arrondie, "13 °C" (<span class="jauge-valeur">).
// Mobile + desktop. Utilisé par dashboard.js. Chart.js doit être chargé avant (dashboard.html).

// min, max : la température idéale du sol pour la plante (fiche de l'espèce dans l'API, ex. 3 et 35 °C)
function dessinerJaugeTemperature(conteneur, valeur, min, max) {
  const toile = conteneur.querySelector('canvas');

  // dashboard.js redessine à chaque nouvelle mesure : on efface d'abord l'ancien graphique
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  new Chart(toile, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [6, 6, 6, 6, 6], // 5 cases de la même taille (6 °C chacune)
        // --saumon, --orange, --jaune, --vert-clair, --vert-fonce
        backgroundColor: ['#e07a6f', '#f0a868', '#f4d35e', '#a9cf6e', '#6e9a3e'],
        borderWidth: 0,        // pas d'espace entre les cases : un arc continu, comme sur la maquette
      }],
    },
    options: {
      rotation: -90,       // on commence à gauche…
      circumference: 180,  // … et on fait un demi-tour : un demi-cercle
      cutout: '80%',       // le trou au milieu = 80 % du rayon : un arc fin (si on change ce %, changer aussi .aiguille dans le CSS)
      aspectRatio: 2,      // largeur = 2 × hauteur : juste la place du demi-cercle
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
  });

  // L'aiguille : on la fait tourner vers la température.
  // -90° = tout à gauche (0 °C), 0° = tout en haut (15 °C), 90° = tout à droite (30 °C)
  // Elle s'arrête 1 °C avant les bouts : tout au bout, la moitié du triangle sortirait de l'arc et ne se verrait plus
  let position = valeur;
  if (position < 1) position = 1;   // très froid (même en dessous de 0 °C) : l'aiguille reste au bout, à gauche
  if (position > 29) position = 29; // très chaud (même au-dessus de 30 °C) : au bout, à droite
  const angle = position / 30 * 180 - 90; // ex. 10,9 °C → 10,9 / 30 × 180 − 90 = −25°
  conteneur.querySelector('.aiguille').style.transform = 'rotate(' + angle + 'deg)';

  conteneur.querySelector('.jauge-valeur').textContent = Math.round(valeur) + ' °C';

  // Le petit indicateur : la température est-elle bonne pour la plante ?
  // (les couleurs de l'arc vont du froid au chaud : elles ne disent pas, seules, si ça convient à la plante)
  let texte = 'Bonne';
  let etat = 'bien';
  if (valeur < min) {
    texte = 'Trop froide';
    etat = 'bas';
  }
  if (valeur > max) {
    texte = 'Trop chaude';
    etat = 'haut';
  }
  conteneur.querySelector('.jauge-etat').textContent = texte;

  // La tuile prend la couleur de l'état (css/dashboard.css) : le gros chiffre et la pilule.
  // vert = bonne, saumon = trop froide, orange = trop chaude. closest = la tuile qui contient la jauge
  conteneur.closest('.tuile').dataset.etat = etat;

  // Pour les lecteurs d'écran (qui ne "voient" pas le canvas) : "Température du sol : 11 °C, bonne pour la plante"
  conteneur.setAttribute('aria-label',
    'Température du sol : ' + Math.round(valeur) + ' °C, ' + texte.toLowerCase() + ' pour la plante');
}
