// Courbe "Évolution" du dashboard (Chart.js, type "line"), utilisée pour 3 tuiles :
//   Conductivité, Conductivité de l'eau et Permittivité diélectrique.
//   La couleur de la courbe = l'état de la dernière mesure (vert, jaune ou rouge), choisie par js/dashboard.js
// Inspirée des applis Santé, Bourse et des applis de plantes :
//   - une courbe douce, avec un dégradé de couleur en dessous ;
//   - un seul rond, sur la DERNIÈRE valeur (la plus récente) : on voit tout de suite où on en est ;
//   - une infobulle quand on survole (ordinateur) ou touche (téléphone) le graphique.
// Pourquoi une courbe et plus des barres ? Les valeurs changent peu (ex. de 2,92 à 3,13) :
// des barres partent de 0, elles avaient donc toutes la même hauteur et on ne voyait rien.
// La courbe, elle, peut se "zoomer" sur la zone utile et montre bien si ça monte ou si ça baisse.
// La période (24 h, 7 jours ou 30 jours) est choisie avec les onglets du dashboard.
// Mobile + desktop. Utilisé par js/dashboard.js. Chart.js doit être chargé avant (dashboard.html).

// points : [{ t: date, v: valeur }, …] ; couleur : ex. '#a9cf6e' (vert) ; unite : ex. 'mS/cm'
// periode : 'jour', 'semaine' ou 'mois'
function dessinerEvolution(conteneur, points, couleur, unite, periode) {
  const toile = conteneur.querySelector('canvas');

  // js/dashboard.js redessine à chaque nouvelle mesure (et à chaque clic sur un onglet) :
  // on efface d'abord l'ancien graphique, sinon Chart.js refuse de dessiner
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  // 1. On prépare 4 listes, avec une case par point de la courbe
  const etiquettes = []; // le texte court sous la courbe : "14h", "lun", "03/12"
  const titres = [];     // le texte long de l'infobulle : "lundi 30 novembre"
  const valeurs = [];    // la hauteur de la courbe
  const ronds = [];      // la taille du rond sur chaque point

  for (const point of points) {
    // Les dates de l'API sont en heure UTC : timeZone: FUSEAU les affiche à l'heure de Paris (js/donnees.js)
    const date = new Date(point.t);
    const jourEnLettres = date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: FUSEAU });
    const heure = date.toLocaleTimeString('fr-FR', { hour: 'numeric', timeZone: FUSEAU }).replace(' ', ''); // "14 h" → "14h"

    if (periode === 'jour') {
      etiquettes.push(heure);                                                    // "14h"
      titres.push(jourEnLettres + ', ' + heure);                                // "mercredi 2 décembre, 14h"
    } else if (periode === 'semaine') {
      etiquettes.push(date.toLocaleDateString('fr-FR', { weekday: 'short', timeZone: FUSEAU }).replace('.', '')); // "lun." → "lun" (plus épuré)
      titres.push(jourEnLettres);                                                // "lundi 30 novembre"
    } else {
      etiquettes.push(date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'numeric', timeZone: FUSEAU })); // "03/12"
      titres.push(jourEnLettres);
    }

    valeurs.push(point.v);
    ronds.push(0);              // pas de rond sur les points…
  }
  ronds[ronds.length - 1] = 5;  // … sauf sur le dernier (la mesure la plus récente)

  // 2. Le dégradé sous la courbe : la couleur en haut, transparente en bas
  //    ("55" ajouté à la fin d'une couleur = un tiers opaque, "00" = transparent)
  const hauteur = conteneur.clientHeight; // la hauteur du graphique, fixée dans le CSS
  const degrade = toile.getContext('2d').createLinearGradient(0, 0, 0, hauteur);
  degrade.addColorStop(0, couleur + '55');
  degrade.addColorStop(1, couleur + '00');

  // 3. Le cadrage vertical : de 20 % sous la moyenne à 20 % au-dessus.
  //    Une petite variation reste petite, une grosse se voit bien (moyenne : js/donnees.js)
  const milieu = calculerMoyenne(points);

  new Chart(toile, {
    type: 'line',
    data: {
      labels: etiquettes,
      datasets: [{
        data: valeurs,
        borderColor: couleur,
        borderWidth: 3,
        fill: 'start',                       // colorie sous la courbe, jusqu'en bas du graphique
        backgroundColor: degrade,
        cubicInterpolationMode: 'monotone',  // courbe douce, qui ne dépasse jamais les vraies valeurs
        spanGaps: true,                      // s'il manque une mesure, la courbe continue quand même
        pointRadius: ronds,
        pointBackgroundColor: couleur,
        pointBorderColor: '#3d2e26',         // --brun-clair : un anneau de la couleur de la tuile autour du rond
        pointBorderWidth: 2,
        pointHoverRadius: 6,                 // le rond qui apparaît sous le doigt / la souris
      }],
    },
    options: {
      // la hauteur ne dépend pas de la largeur : elle est fixée dans le CSS (.tuile-evolution .graphique),
      // avec des breakpoints (220px sur téléphone, 240px à partir de la tablette)
      maintainAspectRatio: false,
      // l'infobulle s'affiche dès qu'on est au-dessus d'un jour : pas besoin de viser la courbe
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false }, // une seule courbe : le titre de la tuile suffit
        tooltip: {
          callbacks: {
            title: (elements) => titres[elements[0].dataIndex],                // "lundi 30 novembre"
            label: (contexte) => nombreEnTexte(contexte.parsed.y) + ' ' + unite,    // "3,13 mS/cm"
          },
        },
      },
      scales: {
        // maxRotation: 0 = les textes restent droits (s'il n'y a pas la place, Chart.js en saute)
        x: { grid: { display: false }, border: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 8 } },
        y: {
          suggestedMin: milieu * 0.8,
          suggestedMax: milieu * 1.2,
          grid: { color: '#f5efe61a' },   // lignes de repère très pâles
          border: { display: false },     // pas de trait vertical à gauche
          ticks: { maxTicksLimit: 4 },    // 4 nombres maximum sur l'axe : plus lisible
        },
      },
    },
  });
}
