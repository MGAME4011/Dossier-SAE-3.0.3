// Graphique "Humidité" du dashboard : 3 lignes horizontales (Chart.js, type "line")
//   max    (pointillés crème) = haut de la plage idéale (soil_status.max, ex. 25 %)
//   valeur (trait épais)      = humidité actuelle, de la couleur de son état : vert (bien), jaune (bof), rouge (critique)
//   min    (pointillés crème) = seuil "sol sec" (soil_status.min, ex. 5 %)
// Seule la ligne de l'humidité actuelle est en couleur : la couleur dit tout de suite si ça va.
// Les 3 nombres de l'axe sont écrits en gros, à côté de leur ligne : pas besoin de légende.
// Mobile + desktop. Utilisé par js/dashboard.js. Chart.js doit être chargé avant (dashboard.html).

// couleur : la couleur de l'état de l'humidité, ex. '#a9cf6e' (vert), donnée par js/dashboard.js
function dessinerBarreHumidite(conteneur, valeur, min, max, couleur) {
  const toile = conteneur.querySelector('canvas');

  // js/dashboard.js redessine toutes les minutes : on efface d'abord l'ancien graphique,
  // sinon Chart.js refuse de dessiner ("Canvas is already in use")
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  const pale = '#f5efe680'; // --texte-clair à moitié transparent ("80") : pour les 2 limites

  new Chart(toile, {
    type: 'line',
    data: {
      // 2 points (à gauche et à droite) avec la même valeur = une ligne horizontale
      labels: ['', ''],
      datasets: [
        { data: [max, max], borderColor: pale, borderDash: [6, 6] },             // en pointillés
        { data: [valeur, valeur], borderColor: couleur, borderWidth: 4 },        // la couleur de l'état, plus épais
        { data: [min, min], borderColor: pale, borderDash: [6, 6] },             // en pointillés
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
            // 2px de plus que les autres graphiques (Chart.defaults.font.size, réglé dans js/dashboard.js) :
            // il n'y a que 3 nombres, on peut les écrire en gros
            font: { size: Chart.defaults.font.size + 2, weight: 800 },
            // chaque nombre de la couleur de sa ligne
            color: (contexte) => {
              if (contexte.tick.value === valeur) return couleur; // l'humidité actuelle : la couleur de son état
              return pale;                                        // les 2 limites : crème pâle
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
