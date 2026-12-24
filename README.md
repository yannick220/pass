# itok : le logement se transmet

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
- Appui long sur une ligne, puis glisser vers le milieu : retour dans la rue

## Organisation
- En haut à gauche : profil, avec les paramètres dans son coin droit
- En haut à droite : critères
- En haut au centre : ce qu'on écarte
- En bas : ce qu'on garde, puis qu'on valide

## Fichiers
Communs à alca et itok (à modifier dans les deux dépôts à la fois) :
- `core.css`, `core.js` : ressorts, panneaux, thèmes, sons, icônes
- `commun.js` : comptes, photo, amis, QR codes, notifications, réglages
- `nuage.js` : comptes et données en ligne (Firebase). Les droits sont décidés par les règles du serveur, pas ici
- `sur.js` : signaler et bloquer. `regles.js` : texte des règles et de la confidentialité
- `eleves.js` : liste du lycée et validation des élèves
- `images.js` : lecture des visuels 3D calculés à l'avance (`img/`, sources dans `src3d/`)
- `firebase.js`, `qr.js` : bibliothèques compilées

Propres à itok :
- `app.css`, `app.js` : les écrans
- `compte.css`, `compte.js` : connexion et profils. `amis.js` : conversations. `notifs.js` : nouveautés
- `ensemble.js` : louer à plusieurs et cautions. `plan.js` : carte, trajets et adresses (`carte/`)
- `admin.css`, `admin.js` : espace administrateur
- `art.js`, `donnees.js` : illustrations, logements d'exemple (hors ligne seulement)
- `service-worker.js` : cache hors ligne. Changer le numéro de `CACHE` à chaque publication

## Recompiler le lecteur de QR codes
```
cd src3d && npm i qrcode-generator jsqr esbuild
npx esbuild qr.js --bundle --minify --format=iife --outfile=../qr.js
```

Icônes : Phosphor Icons, licence MIT, https://phosphoricons.com
