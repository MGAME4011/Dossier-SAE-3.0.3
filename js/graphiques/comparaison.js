// Tuile "Cette semaine" du dashboard : l'humidité de cette semaine contre celle de la semaine dernière
// (Chart.js, type "line" avec 2 courbes) :
//   - cette semaine : trait plein de la couleur de son état (vert, jaune ou rouge), dégradé dessous, rond sur aujourd'hui ;
//   - la semaine dernière : pointillés crème pâles, juste pour comparer.
// Trait plein / pointillés : on reconnaît les 2 courbes même sans voir les couleurs (daltonisme).
// La légende est en HTML au-dessus du graphique (les 2 moyennes, avec le même petit trait).
// Mobile + desktop. Utilisé par js/dashboard.js. Chart.js doit être chargé avant (dashboard.html).

// avant, maintenant : 7 points chacun [{ t: date, v: valeur }, …]
// couleur : la couleur de l'état de cette semaine, ex. '#a9cf6e' (vert : bien), donnée par js/dashboard.js
function dessinerComparaison(conteneur, avant, maintenant, couleur) {
  const toile = conteneur.querySelector('canvas');

  // js/dashboard.js redessine à chaque nouvelle mesure : on efface d'abord l'ancien graphique
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  // Les jours de la semaine (axe du bas), les valeurs de cette semaine et la taille des ronds
  const jours = [];   // "lun", "mar"…
  const titres = [];  // "lundi", "mardi"… (dans l'infobulle)
  const valeursMaintenant = [];
  const ronds = [];
  for (const point of maintenant) {
    const date = new Date(point.t); // en heure UTC dans l'API : affichée à l'heure de Paris (FUSEAU, js/donnees.js)
    jours.push(date.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: FUSEAU }).replace('.', '')); // "lun." → "lun"
    titres.push(date.toLocaleDateString('fr-FR', { weekday: 'long', timeZone: FUSEAU }));
    valeursMaintenant.push(point.v);
    ronds.push(0);             // pas de rond…
  }
  ronds[ronds.length - 1] = 5; // … sauf sur aujourd'hui

  // Les valeurs de la semaine dernière (même jour de la semaine, 7 jours plus tôt)
  const valeursAvant = [];
  for (const point of avant) {
    valeursAvant.push(point.v);
  }

  // Le dégradé sous la courbe de cette semaine (comme dans js/graphiques/evolution.js)
  // ("55" ajouté à la fin d'une couleur = un tiers opaque, "00" = transparent)
  const hauteur = conteneur.clientHeight;
  const degrade = toile.getContext('2d').createLinearGradient(0, 0, 0, hauteur);
  degrade.addColorStop(0, couleur + '55');
  degrade.addColorStop(1, couleur + '00');

  // Cadrage vertical : 20 % autour de la moyenne des 2 semaines (moyenne : js/donnees.js)
  const milieu = (calculerMoyenne(avant) + calculerMoyenne(maintenant)) / 2;

  new Chart(toile, {
    type: 'line',
    data: {
      labels: jours,
      datasets: [
        // Le 1er dataset est dessiné PAR-DESSUS l'autre : cette semaine, la plus importante
        {
          label: 'Cette semaine',
          data: valeursMaintenant,
          borderColor: couleur,                 // vert, jaune ou rouge
          borderWidth: 3,
          fill: 'start',
          backgroundColor: degrade,
          cubicInterpolationMode: 'monotone',   // courbe douce
          pointRadius: ronds,
          pointBackgroundColor: couleur,
          pointBorderColor: '#3d2e26',          // --brun-clair : un anneau autour du rond
          pointBorderWidth: 2,
          pointHoverRadius: 6,
        },
        {
          label: 'Semaine dernière',
          data: valeursAvant,
          borderColor: '#f5efe680',             // --texte-clair à moitié transparent ("80")
          borderWidth: 2,
          borderDash: [6, 6],                   // pointillés : 6 px de trait, 6 px de vide
          cubicInterpolationMode: 'monotone',
          pointRadius: 0,
          pointHoverRadius: 4,
        },
      ],
    },
    options: {
      maintainAspectRatio: false, // hauteur fixée dans le CSS (.tuile-comparaison .graphique : 220px, 260px, 300px)
      interaction: { mode: 'index', intersect: false }, // l'infobulle montre les 2 semaines pour le jour survolé
      plugins: {
        legend: { display: false }, // la légende est en HTML (les 2 moyennes au-dessus du graphique)
        tooltip: {
          callbacks: {
            title: (elements) => titres[elements[0].dataIndex],                                   // "lundi"
            label: (contexte) => contexte.dataset.label + ' : ' + nombreEnTexte(contexte.parsed.y) + ' %', // "Cette semaine : 15,6 %"
          },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0 } }, // les jours restent droits
        y: {
          suggestedMin: milieu * 0.8,
          suggestedMax: milieu * 1.2,
          grid: { color: '#f5efe61a' },                         // lignes de repère très pâles
          border: { display: false },
          ticks: { maxTicksLimit: 4, callback: (nombre) => nombreEnTexte(nombre) + ' %' }, // "16 %"
        },
      },
    },
  });
}
