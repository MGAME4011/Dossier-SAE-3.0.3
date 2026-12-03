// Graphique "Humidité" du dashboard : 3 lignes horizontales (Chart.js, type "line")
//   max    (pointillés verts)  = haut de la plage idéale (soil_status.max, ex. 25 %)
//   valeur (trait orange)      = humidité actuelle
//   min    (pointillés saumon) = seuil "sol sec" (soil_status.min, ex. 5 %)
// Mobile + desktop. Utilisé par dashboard.js. Chart.js doit être chargé avant (dashboard.html).

function dessinerBarreHumidite(conteneur, valeur, min, max) {
  const toile = conteneur.querySelector('canvas');

  // dashboard.js redessine toutes les minutes : on efface d'abord l'ancien graphique,
  // sinon Chart.js refuse de dessiner ("Canvas is already in use")
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  new Chart(toile, {
    type: 'line',
    data: {
      // 2 points (à gauche et à droite) avec la même valeur = une ligne horizontale
      labels: ['', ''],
      datasets: [
        { data: [max, max], borderColor: '#a9cf6e', borderDash: [6, 6] },        // --vert-clair, en pointillés
        { data: [valeur, valeur], borderColor: '#f0a868', borderWidth: 4 },      // --orange, plus épais
        { data: [min, min], borderColor: '#e07a6f', borderDash: [6, 6] },        // --saumon, en pointillés
      ],
    },
    options: {
      aspectRatio: 3,                                   // largeur = 3 × hauteur : un graphique bas
      elements: { point: { radius: 0 } },               // pas de ronds : seulement des lignes
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false },                          // pas d'axe horizontal
        y: {
          min: 0,
          max: Math.max(max, valeur) + 5,               // un peu de place au-dessus de la ligne la plus haute
          grid: { display: false },
          // "15.2" s'écrit "15,2 %" (virgule à la française)
          ticks: { callback: (nombre) => String(nombre).replace('.', ',') + ' %' },
          // on n'affiche que 3 nombres sur l'axe : ceux des 3 lignes
          afterBuildTicks: (axe) => { axe.ticks = [{ value: min }, { value: valeur }, { value: max }]; },
        },
      },
    },
  });
}
