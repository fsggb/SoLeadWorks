# SoLeadWorks (CathIA)

<p align="center"><img src="soleadworks-logo.png" alt="SoLeadWorks" width="420"></p>

Application web de conception 3D pour le froissartage (construction scoute en bois) : traverses, tenons, mi-bois, filets, mise en plan cotée avec nomenclatures, bibliothèques de modèles, montage pas à pas.

## Deux façons de l'utiliser

| | Adresse | Particularités |
|---|---|---|
| **Version GitHub Pages** (recommandée) | `https://fsggb.github.io/CathIA/` | chargement rapide, aucune dépendance au compte Google du navigateur |
| Version Google Apps Script | adresse `/exec` du déploiement | conservée en parallèle |

Les deux versions utilisent le même fichier `index.html` et le même serveur Apps Script (`Code.gs`) pour les bibliothèques et la publication. Les projets de chaque utilisateur sont enregistrés **dans son propre Google Drive** (accès limité aux fichiers créés par CathIA).

## Organisation

- `src/shell.html`, `src/style.css` : page et feuille de style unique (charte FSGGB : marine, or, comme ScoutMap)
- `src/ui.js` : tout le décor (en-tête, barre d'onglets façon Office (Fichier, Édition, Créer…), rail des espaces de travail, barre d'outils, accueil, notifications, écran de panne)
- `src/app.js`, `src/extra.js`, `src/cloud.js` : moteur 3D, plans, assemblages, comptes et bibliothèques
- `src/core.js` : **cœur de commandes** (`CORE`) et canal `window.cathia` utilisé par ChatGDB
- `build.js` : assemble `index.html` (`node build.js`) ; `scripts/tester.mjs` : test de bout en bout dans un vrai navigateur

## Le cœur de commandes (`src/core.js`)

Chaque action métier est une commande à identifiant stable (`piece.ajouter_traverse`, `assemblage.creer`, `modele.creer`, `plan.disposition_auto`…), avec description et paramètres typés.
`window.cathia` suit le même canal que les applications de la suite Craft et ScoutMap : `commands()`, `execute(id, params)`, `docInspect()`, `request(méthode, params)`
(`engine.commands`, `engine.execute`, `engine.batch`, `document.inspect`, `ui.state`, `render.capture`). ChatGDB l'appelle avec `api_commandes`, `api_executer`, `api_lot`, `api_inspecter`.

- Paramètres vérifiés et convertis avant toute action (nombres « 12,5 », bornes, choix, pièces trouvées par identifiant ou nom).
- Une commande qui échoue **ne laisse rien derrière elle** ; une commande = une étape d'historique ; un lot peut être atomique.
- Ajouter une commande : `def(id, libellé, groupe, description, paramètres, fonction, {lecture, espace})` dans `core.js`, puis relancer le test.

## Mise à jour

```
node build.js          # régénère index.html
node scripts/tester.mjs   # test de bout en bout (Playwright)
git add -A && git commit && git push   # GitHub Pages se met à jour tout seul
clasp push --force     # serveur Apps Script (si Code.gs a changé)
```

Propriétés du script Apps Script à renseigner : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `APP_URL`.

## Publication

CathIA est publié par **GitHub Pages** (`.github/workflows/pages.yml`) à chaque fusion sur `main` : `https://fsggb.github.io/CathIA/`. Après une modification de `src/`, lancer `node build.js` (régénère `index.html`) puis `node scripts/tester.mjs` avant de fusionner. Cloudflare n'est plus utilisé. Les versions sont des *releases* GitHub (v1.0.0 : refonte de l'interface et cœur de commandes).

## Communauté (bibliothèque partagée)

Les modèles de la communauté sont des fichiers du dépôt : `library/communaute/<nom>.cathia.html` + `<nom>.fiche.json` (ou un sous-dossier `<nom>/` avec `modele.cathia.html`, `fiche.json`, `vignette.png`). Les modèles validés par l'équipe vont dans `library/verifies/`. `scripts/indexer-bibliotheque.mjs` recalcule `library/index.json` à chaque publication du site. Pour proposer un modèle : Fichier › Proposer à la communauté, puis déposer les deux fichiers téléchargés dans le dépôt (demande de fusion, validée par l'équipe).

## Google Drive

« Enregistrer dans Drive » utilise la connexion Google directe (Google Identity Services, accès `drive.file` : seulement les fichiers créés par l'application, dans un dossier `CathIA` de votre Drive). L'origine du site doit être autorisée dans le client OAuth Google (projet intranet-general, client « Intranet general - Web »).

## Licence

© FSGGB, tous droits réservés. Le code peut être lu, mais **pas copié, modifié ni réutilisé sans accord écrit** : voir [LICENSE.md](LICENSE.md).
