// Graphique "Humidité" du dashboard : 3 lignes horizontales (Chart.js, type "line")
//   max    (pointillés verts)  = haut de la plage idéale (soil_status.max, ex. 25 %)
//   valeur (trait orange)      = humidité actuelle
//   min    (pointillés saumon) = seuil "sol sec" (soil_status.min, ex. 5 %)
// Les 3 nombres de l'axe sont écrits en gros, chacun de la couleur de sa ligne :
// on sait tout de suite quel nombre va avec quelle ligne, sans légende.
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
      // la hauteur ne dépend pas de la largeur : elle est fixée dans le CSS (#humidite .graphique),
      // avec des breakpoints (200px sur téléphone, 220px à partir de la tablette)
      maintainAspectRatio: false,
      elements: { point: { radius: 0 } },               // pas de ronds : seulement des lignes
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false },                          // pas d'axe horizontal
        y: {
          min: 0,
          max: Math.max(max, valeur) + 5,               // un peu de place au-dessus de la ligne la plus haute
          grid: { display: false },
          border: { display: false },                   // pas de trait vertical à gauche (comme les autres courbes)
          ticks: {
            // 2px de plus que les autres graphiques (Chart.defaults.font.size, réglé dans dashboard.js) :
            // il n'y a que 3 nombres, on peut les écrire en gros
            font: { size: Chart.defaults.font.size + 2, weight: 800 },
            // chaque nombre de la couleur de sa ligne
            color: (contexte) => {
              if (contexte.tick.value === valeur) return '#f0a868'; // --orange : l'humidité actuelle
              if (contexte.tick.value === max) return '#a9cf6e';    // --vert-clair : le maximum conseillé
              return '#e07a6f';                                     // --saumon : le minimum conseillé
            },
            // "15.2" s'écrit "15,2 %" (virgule à la française)
            callback: (nombre) => String(nombre).replace('.', ',') + ' %',
          },
          // on n'affiche que 3 nombres sur l'axe : ceux des 3 lignes
          afterBuildTicks: (axe) => { axe.ticks = [{ value: min }, { value: valeur }, { value: max }]; },
        },
      },
    },
  });
}
