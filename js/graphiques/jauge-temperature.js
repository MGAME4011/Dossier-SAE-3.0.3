// Graphique "Température" du dashboard : jauge en demi-cercle (Chart.js, type "doughnut")
// 5 cases de 6 °C, de 0 °C (à gauche, saumon) à 30 °C (à droite, vert foncé).
// La case où tombe la température est en couleur vive, les autres sont pâles.
// La valeur arrondie ("13 °C") est écrite en HTML au centre (<span class="jauge-valeur">).
// Mobile + desktop. Utilisé par dashboard.js. Chart.js doit être chargé avant (dashboard.html).

function dessinerJaugeTemperature(conteneur, valeur) {
  const toile = conteneur.querySelector('canvas');

  // dashboard.js redessine toutes les minutes : on efface d'abord l'ancien graphique
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  // Les couleurs des 5 cases : --saumon, --orange, --jaune, --vert-clair, --vert-fonce
  const couleurs = ['#e07a6f', '#f0a868', '#f4d35e', '#a9cf6e', '#6e9a3e'];

  // Dans quelle case tombe la température ? (6 °C par case : 13 °C → case 2)
  let caseActive = Math.floor(valeur / 6);
  if (caseActive < 0) caseActive = 0; // en dessous de 0 °C : 1re case
  if (caseActive > 4) caseActive = 4; // au-dessus de 30 °C : dernière case

  // La case active garde sa couleur, les autres deviennent pâles
  // ("55" ajouté à la fin d'une couleur = transparente à 33 %)
  const couleursCases = [];
  for (let i = 0; i < couleurs.length; i++) {
    if (i === caseActive) couleursCases.push(couleurs[i]);
    else couleursCases.push(couleurs[i] + '55');
  }

  new Chart(toile, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [6, 6, 6, 6, 6],          // 5 cases de la même taille (6 °C chacune)
        backgroundColor: couleursCases,
        borderColor: '#2e221c',         // --brun : un petit espace entre les cases
        borderWidth: 4,
      }],
    },
    options: {
      rotation: -90,       // on commence à gauche…
      circumference: 180,  // … et on fait un demi-tour : un demi-cercle
      cutout: '70%',       // le trou au milieu (plus le % est grand, plus l'arc est fin)
      aspectRatio: 2,      // largeur = 2 × hauteur : juste la place du demi-cercle
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
  });

  conteneur.querySelector('.jauge-valeur').textContent = Math.round(valeur) + ' °C';
}
