// Dessine la jauge de température en demi-cercle et tourne l'aiguille vers la valeur
function dessinerJaugeTemperature(conteneur, valeur, limites) {
  const toile = conteneur.querySelector('canvas');
  const ancien = Chart.getChart(toile);
  if (ancien) ancien.destroy();

  const debut = limites.tresBas - 5;
  const fin = limites.tresHaut + 5;

  new Chart(toile, {
    type: 'doughnut',
    data: {
      datasets: [{
        data: [
          limites.tresBas - debut,
          limites.bas - limites.tresBas,
          limites.haut - limites.bas,
          limites.tresHaut - limites.haut,
          fin - limites.tresHaut,
        ],
        backgroundColor: [COULEURS_ETAT.critique, COULEURS_ETAT.bof, COULEURS_ETAT.bien, COULEURS_ETAT.bof, COULEURS_ETAT.critique],
        borderWidth: 0,
      }],
    },
    options: {
      rotation: -90,
      circumference: 180,
      cutout: '80%',
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
  });

  let pourcentage = (valeur - debut) / (fin - debut) * 100;
  if (pourcentage < 3) pourcentage = 3;
  if (pourcentage > 97) pourcentage = 97;
  const angle = pourcentage / 100 * 180 - 90;
  conteneur.querySelector('.aiguille').style.transform = 'rotate(' + angle + 'deg)';

  conteneur.querySelector('.jauge-valeur').textContent = Math.round(valeur) + ' °C';

  const etat = conteneur.closest('.tuile').dataset.etat;
  let texte = 'bonne';
  if (etat === 'bof' && valeur < limites.bas) texte = 'un peu froide';
  if (etat === 'bof' && valeur > limites.haut) texte = 'un peu chaude';
  if (etat === 'critique' && valeur < limites.bas) texte = 'trop froide';
  if (etat === 'critique' && valeur > limites.haut) texte = 'trop chaude';
  conteneur.setAttribute('aria-label',
    'Température du sol : ' + Math.round(valeur) + ' °C, ' + texte + ' pour la plante');
}
