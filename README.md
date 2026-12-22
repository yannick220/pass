# P. — le logement se transmet

Une rue de portes. Chaque match devient une clé sur le trousseau.

## Gestes
- Gauche ou droite : marcher dans la rue
- Bas : ça m'intéresse
- Haut : écarter
- Toucher : ouvrir la porte

## Organisation
- En haut à droite : critères, profil et réglages
- En haut : ce qu'on écarte
- Au centre : une mission ou un logement à la fois
- En bas : ce qu'on garde, puis qu'on valide

## Fichiers
- `index.html` : la page
- `core.css`, `core.js` : le moteur commun à alca et P. (ressorts, panneaux, thèmes, sons)
- `app.css`, `app.js` : les écrans de l'application
- `art.js` : les illustrations
- `pass3d.js` : la 3D, compilée depuis `src3d/`
- `fonts/` : Montserrat Alternates

## Tester
Réglages > Simulations rejoue chaque animation. Les données sont des exemples, gardées sur l'appareil.

## Recompiler la 3D
```
cd src3d && npm i three esbuild && npx esbuild pass.js --bundle --minify --format=iife --outfile=../pass3d.js
```
Sans WebGL, les dessins à plat s'affichent à la place.
