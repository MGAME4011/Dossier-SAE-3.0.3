// Dessine l'humidité de cette semaine (trait plein) et celle de la semaine dernière (pointillés)
function dessinerComparaison(conteneur, avant, maintenant, couleur) {
  const toile = conteneur.querySelector('canvas');
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  const jours = [];
  const titres = [];
  const valeursMaintenant = [];
  const ronds = [];
  for (const point of maintenant) {
    const date = new Date(point.t);
    jours.push(date.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: FUSEAU }).replace('.', ''));
    titres.push(date.toLocaleDateString('fr-FR', { weekday: 'long', timeZone: FUSEAU }));
    valeursMaintenant.push(point.v);
    ronds.push(0);
  }
  ronds[ronds.length - 1] = 5;

  const valeursAvant = [];
  for (const point of avant) {
    valeursAvant.push(point.v);
  }

  const hauteur = conteneur.clientHeight;
  const degrade = toile.getContext('2d').createLinearGradient(0, 0, 0, hauteur);
  degrade.addColorStop(0, couleur + '55');
  degrade.addColorStop(1, couleur + '00');

  const milieu = (calculerMoyenne(avant) + calculerMoyenne(maintenant)) / 2;

  new Chart(toile, {
    type: 'line',
    data: {
      labels: jours,
      datasets: [
        {
          label: 'Cette semaine',
          data: valeursMaintenant,
          borderColor: couleur,
          borderWidth: 3,
          fill: 'start',
          backgroundColor: degrade,
          cubicInterpolationMode: 'monotone',
          pointRadius: ronds,
          pointBackgroundColor: couleur,
          pointBorderColor: '#3d2e26',
          pointBorderWidth: 2,
          pointHoverRadius: 6,
        },
        {
          label: 'Semaine dernière',
          data: valeursAvant,
          borderColor: '#f5efe680',
          borderWidth: 2,
          borderDash: [6, 6],
          cubicInterpolationMode: 'monotone',
          pointRadius: 0,
          pointHoverRadius: 4,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: (elements) => titres[elements[0].dataIndex],
            label: (contexte) => contexte.dataset.label + ' : ' + nombreEnTexte(contexte.parsed.y) + ' %',
          },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0 } },
        y: {
          suggestedMin: milieu * 0.8,
          suggestedMax: milieu * 1.2,
          grid: { color: '#f5efe61a' },
          border: { display: false },
          ticks: { maxTicksLimit: 4, callback: (nombre) => nombreEnTexte(nombre) + ' %' },
        },
      },
    },
  });
}
