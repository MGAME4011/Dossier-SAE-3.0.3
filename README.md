# Ground Checker — SAÉ 3.03

Application web qui affiche les données de la sonde de sol de la parcelle **T03 · Sud centre**
du jardin connecté de l'IUT (API : `config_API.js`).

**Un seul site responsive** : les mêmes pages, les mêmes liens et les mêmes fonctions sur téléphone
et sur ordinateur (réalité augmentée comprise, avec la webcam). Seule la mise en page change (`css/desktop.css`).

## Plan du site

Chaque page mène aux deux autres :

| Page | Vers l'accueil | Vers le dashboard | Vers l'AR |
|---|---|---|---|
| `index.html` (Accueil) | — | « Informations de la parcelle » | « Réalité Augmentée » |
| `dashboard.html` (Informations) | logo G.C, « Aller à l'accueil » | — | « Réalité Augmentée » (haut et bas) |
| `ar.html` (Réalité augmentée) | « ← Tableau de bord » | « Informations » | — |

`test.html` est une page de développement : elle n'est volontairement reliée à aucune autre.

## Arborescence

```
Dossier-SAE-3.0.3/
├── index.html              Accueil
├── dashboard.html          Dashboard / « Informations »
├── ar.html                 Réalité augmentée
├── test.html               Page de test de l'API (console F12)
│
├── config_API.js           Réglages du groupe + lecture de l'API
├── accueil.js              Logique de index.html
├── dashboard.js            Logique de dashboard.html
├── ar.js                   Logique de ar.html (MindAR / A-Frame)
├── test.js                 Logique de test.html
├── style.css               Base commune + règles techniques de la caméra AR
│
├── css/
│   ├── variables.css       Couleurs, polices, arrondis de la maquette
│   ├── commun.css          Logo, boutons, vague (toutes les pages)
│   ├── accueil.css         Accueil
│   ├── dashboard.css       Dashboard
│   ├── ar.css              Les 3 états de l'AR : scan, tracker détecté, données
│   └── desktop.css         Mise en page grand écran (≥ 1024 px), toutes les pages
│
├── js/
│   ├── donnees.js          Parcelles, plants, historique 7 jours, état du sol
│   ├── composants.js       Bouton parcelle, carte fleur, bulles et panneau AR
│   └── graphiques/
│       ├── qualite-sol.js        Qualité du sol (3 zones + curseur, en HTML/CSS)
│       ├── barre-humidite.js     Humidité (barre + seuils)
│       ├── jauge-temperature.js  Température (demi-cercle)
│       ├── comparaison.js        Humidité : cette semaine / semaine dernière
│       └── evolution.js          Conductivité, conductivité de l'eau, permittivité (24 h / 7 j / 30 j)
│
├── assets/
│   ├── images/
│   │   ├── logo/           Logo (fleur.png)
│   │   ├── plantes/        Photos des fleurs (Euphorbe, Ciste de Crète, Phlomis de Russell)
│   │   ├── icones/         Humidité, température, conductivité, permittivité, retour, AR
│   │   └── ar/             Illustration du tracker, téléphone (volet d'aide du scan)
│   └── fonts/              Polices de la maquette
│
└── Code d'exemple/         Code fourni par le prof (référence seulement, ne pas l'utiliser tel quel)
```

Convention : **un script par page à la racine**, les morceaux réutilisés dans `js/`.
Les fichiers `.gitkeep` servent seulement à garder les dossiers vides dans Git : à supprimer quand le dossier contient un vrai fichier.

## Ordre de chargement

CSS : `style.css` → `css/variables.css` → `css/commun.css` → `css/<page>.css` → `css/desktop.css`

JS : `config_API.js` → `js/donnees.js` → `js/composants.js` → (`js/graphiques/*.js`) → `<page>.js`

## Routes de l'API utiles

| Besoin | Route |
|---|---|
| Grille T01 → T10 | `GET /ar/trackers` |
| Notre parcelle et ses plants | `GET /ar/trackers/t03-sud-centre` |
| Dernières mesures + état du sol | `GET /plants/{code}` |
| Courbes j1 → j7 | `GET /devices/{device}/measurements?metric=soil_EC&from=-7d&interval=1d` |
| Photos des fleurs | `GET /species/{slug}/media` |
| Pack AR (.mind multi-trackers) | `GET /ar/packs/jardin` |

Grandeurs de la sonde : `soil_moisture` (Humidité, %), `soil_temperature` (Température, °C),
`soil_EC` (Conductivité, mS/cm), `soil_pore_EC` (Conductivité de l'eau, mS/cm), `epsilon` (Permittivité diélectrique).
