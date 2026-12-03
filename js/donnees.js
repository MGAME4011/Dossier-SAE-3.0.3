// Les outils partagés par les 3 pages : lire les données, calculer et les mettre en texte

// Le nom affiché pour chaque mesure de la sonde
const GRANDEURS = {
  soil_moisture:    { libelle: 'Humidité' },
  soil_temperature: { libelle: 'Température' },
  soil_EC:          { libelle: 'Conductivité' },
  soil_pore_EC:     { libelle: "Conductivité de l'eau" },
  epsilon:          { libelle: 'Permittivité' },
};

// Pour chaque fleur : un texte court et la partie de la photo à garder (cadrage)
const FLEURS = {
  'euphorbia-characias-wulfenii': {
    texte: "L'euphorbe characias est une plante vivace buissonnante à feuillage persistant qui pousse naturellement dans les milieux secs et rocailleux du bassin méditerranéen.",
    cadrage: '50% 70%',
  },
  'cistus-creticus-bali': {
    texte: 'Le ciste de Crète est un arbrisseau méditerranéen persistant de la famille des Cistacées, reconnu pour sa floraison rose vif et sa grande résistance à la sécheresse.',
    cadrage: '50% 15%',
  },
  'phlomis-russeliana': {
    texte: 'Le phlomis de Russell est une plante vivace herbacée de la famille des Lamiacées, originaire de Turquie et de Syrie. Il forme une touffe dense qui couvre bien le sol.',
    cadrage: '50% 10%',
  },
};

// Renvoie la fiche d'une fleur, ou une fiche par défaut si elle n'est pas dans FLEURS
function ficheFleur(espece) {
  return FLEURS[espece.slug] || { texte: espece.scientific_name, cadrage: '50% 50%' };
}

// Range les plants par espèce, pour faire une seule carte par espèce
function regrouperParEspece(plants) {
  const groupes = [];
  for (const plant of plants) {
    const groupe = groupes.find((g) => g.espece.slug === plant.species.slug);
    if (groupe) groupe.plants.push(plant);
    else groupes.push({ espece: plant.species, plants: [plant] });
  }
  return groupes;
}

// L'API donne l'heure anglaise (UTC) : on affiche toujours l'heure de Paris
const FUSEAU = 'Europe/Paris';

// Transforme une date de l'API en heure de Paris, par exemple "16:02"
function heureDeParis(dateIso) {
  return new Date(dateIso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: FUSEAU });
}

// Lit les 10 parcelles du jardin, de T01 à T10
async function lireParcelles() {
  const parcelles = await lireApi('/ar/trackers');
  parcelles.sort((a, b) => a.slug.localeCompare(b.slug));
  return parcelles;
}

// Lit notre parcelle et la liste de ses plants
async function lireParcelle(slug = MON_TRACKER) {
  return lireApi('/ar/trackers/' + slug);
}

// Lit l'historique d'une mesure de la sonde (from = depuis quand, interval = un point tous les combien)
async function lireHistorique(device, metric, from = '-7d', interval = '1d') {
  const historique = await lireApi('/devices/' + device + '/measurements?metric=' + metric + '&from=' + from + '&interval=' + interval);
  return historique.points;
}

// Garde seulement les valeurs des points, sans les trous (null)
function valeursSansTrous(points) {
  const valeurs = [];
  for (const point of points) {
    if (point.v !== null) valeurs.push(point.v);
  }
  return valeurs;
}

// Calcule la moyenne des points, ou renvoie null s'il n'y a aucune valeur
function calculerMoyenne(points) {
  let total = 0;
  let nombre = 0;
  for (const point of points) {
    if (point.v !== null) {
      total = total + point.v;
      nombre = nombre + 1;
    }
  }
  if (nombre === 0) return null;
  return total / nombre;
}

// Écrit un nombre à la française ("15,2", ou "3,13" sous 10), ou "—" s'il n'y en a pas
function nombreEnTexte(nombre) {
  if (nombre === null || nombre === undefined || isNaN(nombre)) return '—';
  let arrondi = Math.round(nombre * 10) / 10;
  if (nombre < 10) arrondi = Math.round(nombre * 100) / 100;
  return String(arrondi).replace('.', ',');
}

// Donne la phrase à afficher selon l'état du sol (sec, idéal ou trop humide)
function messageSol(soilStatus) {
  if (soilStatus.state === 'ok') return { titre: 'Le sol va bien', conseil: "Il faut continuer de l'entretenir !" };
  if (soilStatus.state === 'dry') return { titre: 'Le sol est sec', conseil: 'Pensez à arroser la parcelle !' };
  if (soilStatus.state === 'wet') return { titre: 'Le sol est trop humide', conseil: "Inutile d'arroser pour l'instant." };
  return { titre: 'Pas de mesure', conseil: 'La sonde ne répond pas pour le moment.' };
}

// Dit si une valeur est "bien", "bof" ou "critique" par rapport à ses limites
//   critique | bof | bien | bof | critique
//         tresBas  bas   haut  tresHaut
function etatMesure(valeur, limites) {
  if (valeur === null || valeur === undefined) return undefined;
  if (valeur < limites.tresBas || valeur > limites.tresHaut) return 'critique';
  if (valeur < limites.bas || valeur > limites.haut) return 'bof';
  return 'bien';
}

// La couleur de chaque état pour les graphiques (les mêmes que dans le CSS)
const COULEURS_ETAT = {
  bien: '#a9cf6e',
  bof: '#f4d35e',
  critique: '#e07a6f',
};
