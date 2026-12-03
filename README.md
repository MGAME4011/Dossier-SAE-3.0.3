# Ground Checker — SAÉ 3.03

Application web qui affiche les données de la sonde de sol de la parcelle **T03 · Sud centre**
du jardin connecté de l'IUT (API : `js/config_API.js`).

- **Tout vient de l'API**, à partir du slug de notre tracker (`MON_TRACKER` dans `js/config_API.js`) : parcelle, plantes, mesures, limites.
- **Mis à jour toutes les minutes**, sans recharger la page (dashboard et AR).
- **Heures à l'heure de Paris** (l'API donne l'heure UTC), **« — »** quand la sonde n'a rien envoyé.
- **Panne de l'API ou sonde muette** : un message le dit au lieu d'une page vide.
- **JavaScript sans framework** (Chart.js pour les graphiques, A-Frame + MindAR pour l'AR), rangé dans `js/`.

**Un seul site responsive** : les mêmes pages, les mêmes liens et les mêmes fonctions sur téléphone
et sur ordinateur (réalité augmentée comprise, avec la webcam). Seule la mise en page change (`css/desktop.css`).

## Plan du site

Les liens entre les pages :

| Page | Vers l'accueil | Vers le dashboard | Vers l'AR |
|---|---|---|---|
| `index.html` (Accueil) | — | « Informations de la parcelle » | « Réalité Augmentée » |
| `dashboard.html` (Informations) | rond « < » (en haut), « Aller à l'accueil » (ordinateur) | — | « Réalité Augmentée » (haut et bas) |
| `ar.html` (Réalité augmentée) | — (passer par le dashboard) | rond « < » (en haut à gauche), « Informations » (une fois le tracker scanné) | — |

En quittant la page AR, la caméra est coupée (`couperCamera` dans `js/ar.js`).

## Arborescence

```
Dossier-SAE-3.0.3/
├── index.html              Accueil
├── dashboard.html          Dashboard / « Informations »
├── ar.html                 Réalité augmentée
│
├── css/
│   ├── variables.css       Couleurs, police, arrondi des boutons, liste des breakpoints
│   ├── commun.css          Police, boutons, vague, photo des fleurs (toutes les pages)
│   ├── accueil.css         Accueil
│   ├── dashboard.css       Dashboard
│   ├── ar.css              Les 3 états de l'AR : scan, tracker détecté, données (+ caméra)
│   └── desktop.css         Mise en page grand écran (≥ 1024 px), toutes les pages
│
├── js/                     Tout le JavaScript, sans framework
│   ├── config_API.js       Réglages du groupe (slug du tracker) + lecture de l'API      → les 3 pages
│   ├── donnees.js          Lire l'API, fleurs (textes + cadrages), regrouper par espèce, heure de Paris, moyennes, état d'une mesure
│   ├── composants.js       Les morceaux HTML créés en JS : case parcelle, photo de fleur, carte fleur, carte plante
│   ├── accueil.js          La page index.html
│   ├── dashboard.js        La page dashboard.html
│   ├── ar.js               La page ar.html (MindAR : scan, tracker trouvé / perdu, mises à jour, caméra)
│   ├── ar-3d.js            Les objets 3D de l'AR : panneau, bulles de mesure, étiquettes
│   └── graphiques/         Un fichier par graphique du dashboard (Chart.js)
│       ├── qualite-sol.js        Qualité du sol (3 zones + curseur, en HTML/CSS)
│       ├── barre-humidite.js     Humidité (barre + seuils)
│       ├── jauge-temperature.js  Température (demi-cercle)
│       ├── comparaison.js        Humidité : cette semaine / semaine dernière
│       └── evolution.js          Conductivité, conductivité de l'eau, permittivité (24 h / 7 j / 30 j)
│
├── assets/
│   ├── icons/              Icônes SVG (mesures du dashboard et de l'AR, aide « ? », viseur AR)
│   ├── images/
│   │   ├── logo/           Logo (fleur.png) et icône de l'onglet (favicon.png)
│   │   └── ar/             Illustration du tracker, téléphone (volet d'aide du scan)
│   └── fonts/              Bricolage Grotesque : les 4 graisses utilisées (400, 600, 700, 800) + licence OFL
│
└── Code d'exemple/         Code fourni par le prof (référence seulement, ne pas l'utiliser tel quel)
```

Convention : **un fichier par page** (`js/accueil.js`, `js/dashboard.js`, `js/ar.js`) et des fichiers partagés.
Une seule fonction par type d'élément, appelée dans une boucle pour chaque élément de l'API : `creerCaseParcelle` (10 parcelles), `creerCarteFleur` (fleurs de l'accueil), `creerCartePlante` (plantes du dashboard), `creerBulleAvecIcone` (toutes les mesures en AR).
L'accueil et le dashboard partagent `creerPhotoFleur` (même photo, même format) et `regrouperParEspece` (une carte par espèce : les 2 Cistes de Crète sont sur la même carte).
Les photos des fleurs ne sont pas dans le dossier : elles viennent de l'API (Wikimedia Commons).

## Breakpoints (responsive)

Le CSS est écrit pour le téléphone d'abord, puis les `@media` l'adaptent aux écrans plus grands :

| Écran | Largeur | Où |
|---|---|---|
| Petit téléphone | moins de 360 px | bas de `css/accueil.css` et `css/dashboard.css` |
| Téléphone | de 360 à 767 px | les règles sans `@media` |
| Tablette | 768 px et plus | bas de `css/accueil.css`, `css/dashboard.css` et `css/ar.css` |
| Ordinateur | 1024 px et plus | `css/desktop.css` |

## Ordre de chargement

CSS : `css/variables.css` → `css/commun.css` → `css/<page>.css` → `css/desktop.css`

JS : `js/config_API.js` → `js/donnees.js` → `js/composants.js` ou `js/ar-3d.js` → (`js/graphiques/*.js`) → `js/<page>.js`

## Routes de l'API utiles

| Besoin | Route |
|---|---|
| Grille T01 → T10 | `GET /ar/trackers` |
| Notre parcelle et ses plants | `GET /ar/trackers/t03-sud-centre` |
| Dernières mesures + état du sol | `GET /plants/{code}` |
| Courbes j1 → j7 | `GET /devices/{device}/measurements?metric=soil_EC&from=-7d&interval=1d` |
| Photos et noms des fleurs | `GET /ar/trackers/t03-sud-centre` (`plants[].species.photo`) |
| Limites de température de la plante | `GET /species/{slug}` (`care.soil_temperature_c`) |
| Pack AR (.mind multi-trackers) | `GET /ar/packs/jardin` |

Grandeurs de la sonde : `soil_moisture` (Humidité, %), `soil_temperature` (Température, °C),
`soil_EC` (Conductivité, mS/cm), `soil_pore_EC` (Conductivité de l'eau, mS/cm), `epsilon` (Permittivité diélectrique).
