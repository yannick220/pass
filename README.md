# P. — le logement se transmet

Application PWA prête pour GitHub Pages.

## Contenu
- `index.html` — application
- `manifest.webmanifest` — installation PWA
- `service-worker.js` — fonctionnement hors ligne/cache
- `.nojekyll` — compatibilité GitHub Pages
- `icons/` — logo et icônes Android/iPhone

## Mise en ligne sur GitHub
1. Crée un dépôt GitHub vide.
2. Dépose **tout le contenu de ce dossier à la racine** du dépôt.
3. Dans GitHub : **Settings > Pages**.
4. Choisis **Deploy from a branch**.
5. Branche : **main** ; dossier : **/(root)**.
6. Enregistre. GitHub Pages fournit ensuite une URL HTTPS.

## Installation sur Android
Ouvre l’URL GitHub Pages dans Chrome > menu `⋮` > **Installer l’application** ou **Ajouter à l’écran d’accueil**.

## Installation sur iPhone
Ouvre l’URL GitHub Pages dans Safari > bouton **Partager** > **Sur l’écran d’accueil**.

## Prototype
L’application n’a **aucun menu de navigation**. L’interface repose sur une pile centrale, le swipe, deux boutons d’action en haut, un dock contextuel en bas et des surcouches.

Triple-tap sur le logo `P.` pour tester les 3 rôles :
- Je cherche
- Je transmets mon logement
- Propriétaire


## Gestes V2
- Gauche / droite : parcourir les logements, sans les classer.
- Haut : envoyer dans « Pas intéressé ».
- Bas : enregistrer le match.
- Tap : ouvrir la fiche. Une fiche déjà ouverte reste repérée en bleu dans la pile.
