// Dessine la courbe d'une mesure sur 24 h, 7 jours ou 30 jours, avec un rond sur la dernière valeur
function dessinerEvolution(conteneur, points, couleur, unite, periode) {
  const toile = conteneur.querySelector('canvas');
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  const etiquettes = [];
  const titres = [];
  const valeurs = [];
  const ronds = [];

  for (const point of points) {
    const date = new Date(point.t);
    const jourEnLettres = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: FUSEAU });
    const heure = date.toLocaleTimeString('fr-FR', { hour: 'numeric', timeZone: FUSEAU }).replace(' ', '');

    if (periode === 'jour') {
      etiquettes.push(heure);
      titres.push(jourEnLettres + ', ' + heure);
    } else if (periode === 'semaine') {
      etiquettes.push(date.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: FUSEAU }).replace('.', ''));
      titres.push(jourEnLettres);
    } else {
      etiquettes.push(date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric', timeZone: FUSEAU }));
      titres.push(jourEnLettres);
    }

    valeurs.push(point.v);
    ronds.push(0);
  }
  ronds[ronds.length - 1] = 5;

  const hauteur = conteneur.clientHeight;
  const degrade = toile.getContext('2d').createLinearGradient(0, 0, 0, hauteur);
  degrade.addColorStop(0, couleur + '55');
  degrade.addColorStop(1, couleur + '00');

  const milieu = calculerMoyenne(points);

  new Chart(toile, {
    type: 'line',
    data: {
      labels: etiquettes,
      datasets: [{
        data: valeurs,
        borderColor: couleur,
        borderWidth: 3,
        fill: 'start',
        backgroundColor: degrade,
        cubicInterpolationMode: 'monotone',
        spanGaps: true,
        pointRadius: ronds,
        pointBackgroundColor: couleur,
        pointBorderColor: '#3d2e26',
        pointBorderWidth: 2,
        pointHoverRadius: 6,
      }],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (elements) => titres[elements[0].dataIndex],
            label: (contexte) => nombreEnTexte(contexte.parsed.y) + ' ' + unite,
          },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 8 } },
        y: {
          suggestedMin: milieu * 0.8,
          suggestedMax: milieu * 1.2,
          grid: { color: '#f5efe61a' },
          border: { display: false },
          ticks: { maxTicksLimit: 4 },
        },
      },
    },
  });
}
