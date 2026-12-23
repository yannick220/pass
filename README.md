# itok — le logement se transmet

Une rue de portes. Chaque logement gardé devient une clé sur le trousseau.

## Trois entrées
- Je cherche : parcourir la rue, garder, envoyer son dossier
- Je pars : décrire son logement en six rubriques, puis glisser la clé pour le transmettre
- Proprio : publier un logement ou confirmer celui de son locataire avec un code, puis choisir un dossier

## Gestes
- Gauche ou droite : marcher dans la rue
- Bas : ça m'intéresse
- Haut : écarter
- Toucher : ouvrir la porte
- Appui long sur une ligne, puis hors du panneau : retour dans la rue

## Organisation
- En haut à gauche : profil, avec les paramètres dans son coin droit
- En haut à droite : critères
- En haut au centre : ce qu'on écarte
- En bas : ce qu'on garde, puis qu'on valide

## Comptes
Prototype sans serveur : comptes, amis, messages et dossiers restent sur l'appareil. Le mot de passe est gardé sous forme d'empreinte salée. Les quatre logements d'exemple ne répondent pas.

## Fichiers
- `index.html` : la page
- `core.css`, `core.js` : le moteur commun à alca et itok (ressorts, panneaux, thèmes, sons)
- `donnees.js` : les logements d'exemple
- `compte.css`, `compte.js` : comptes, connexion, photo
- `amis.js` : amis et messages
- `notifs.js` : messages et notifications
- `plan.js` : plan entre le logement et le lycée, adresses
- `ensemble.js` : louer à plusieurs et cautions
- `eleves.js` : élèves du lycée, liste par année et validation
- `admin.css`, `admin.js` : espace administrateur
- `app.css`, `app.js` : les écrans
- `art.js` : les illustrations
- `images.js`, `img/` : visuels 3D calculés à l’avance, lus comme de simples images (sources dans `src3d/`)
- `fonts/` : Montserrat Alternates

## Recompiler
```
cd src3d && npm i three qrcode-generator jsqr esbuild
- `images.js`, `img/` : visuels 3D calculés à l’avance, lus comme de simples images (sources dans `src3d/`)
npx esbuild qr.js --bundle --minify --format=iife --outfile=../qr.js
```
Sans WebGL, les dessins à plat s'affichent à la place.

Icônes : Phosphor Icons, licence MIT, https://phosphoricons.com
