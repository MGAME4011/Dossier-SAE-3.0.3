// Dessine l'humidité actuelle entre le minimum et le maximum conseillés (3 lignes horizontales)
function dessinerBarreHumidite(conteneur, valeur, min, max, couleur) {
  const toile = conteneur.querySelector('canvas');
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  const pale = '#f5efe680';

  new Chart(toile, {
    type: 'line',
    data: {
      labels: ['', ''],
      datasets: [
        { data: [max, max], borderColor: pale, borderDash: [6, 6] },
        { data: [valeur, valeur], borderColor: couleur, borderWidth: 4 },
        { data: [min, min], borderColor: pale, borderDash: [6, 6] },
      ],
    },
    options: {
      maintainAspectRatio: false,
      elements: { point: { radius: 0 } },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: {
        x: { display: false },
        y: {
          min: 0,
          max: Math.max(max, valeur) + 5,
          grid: { display: false },
          border: { display: false },
          ticks: {
            font: { size: Chart.defaults.font.size + 2, weight: 800 },
            color: (contexte) => {
              if (contexte.tick.value === valeur) return couleur;
              return pale;
            },
            callback: (nombre) => String(nombre).replace('.', ',') + ' %',
          },
          afterBuildTicks: (axe) => { axe.ticks = [{ value: min }, { value: valeur }, { value: max }]; },
        },
      },
    },
  });
}
