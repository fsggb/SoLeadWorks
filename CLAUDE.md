# SoLeadWorks (anciennement CathIA) : notes pour les IA

Conception 3D de froissartage, publiée sur https://fsggb.github.io/SoLeadWorks/ (GitHub Pages, à chaque envoi sur `main`).
Réponds à l'utilisateur en français, avec des mots simples.

## Travailler
- Sources dans `src/` ; `index.html` est **généré** (`node build.js`) : ne jamais le modifier à la main, toujours le reconstruire et l'envoyer avec les sources.
- Contrôle avant tout envoi : `node scripts/tester.mjs` (vrai navigateur, environ 3 minutes). Tout doit passer. Une correction = un contrôle de plus.
- Partir de `main` à jour (`git pull`). Ne jamais réécrire l'historique.

- Couleurs : charte commune (dépôt intranet, `docs/charte-graphique.md`). `src/couleurs.css` et `src/theme.js` sont **générés** : après avoir ajouté une couleur dans `src/style.css`,
  lancer `sh scripts/charte.sh` puis `node build.js`. Un seul thème sombre, celui du Carnet de chants ; les feuilles de plan (`#sh`) restent blanches.

## À ne pas défaire (30/12/2026)
Chacune de ces règles corrige un défaut réel, avec perte de travail possible. La section « À ne pas défaire » de `scripts/tester.mjs` en contrôle l'essentiel.

**Le travail de la personne**
- Tout ce qui vient d'un fichier passe par `projetSain` (`load`) ou `pageSaine` / `svgPropre`. Ne jamais remplir `objs`, `asms`, `pages` avec des données brutes.
- Remplacer le projet = `remplacer()` : un mauvais fichier ne change rien, et « Annuler » ramène l'ancien projet, plans compris.
- L'historique contient le modèle **et** le plan (`plS`). Tout nouvel élément enregistré doit être dans `serial` et `snapS`.
- `autosave` n'écrit que si le projet a changé dans CET onglet. Ne pas revenir à une écriture systématique (un second onglet effaçait le travail).
- Suppr, Ctrl+A… n'agissent que sur ce qui est à l'écran (`modelMode`) et jamais avec une fenêtre ouverte.
- Drive : ne jamais écraser un autre projet du même nom ; les enregistrements se suivent, ils ne se doublent pas.

**Le modèle et la liste de bois**
- Une coupe n'efface pas les opérations : `actifs(o)` dit lesquelles restent sur le morceau. Longueurs : `longueur`, `lngCourbe`, jamais `o.p.L` seul.
- Dupliquer copie aussi brêlages, chevilles et liens (avec de nouveaux numéros d'assemblage).
- Déplacer une pièce par commande déplace les pièces assemblées, comme à la souris.
- Une commande refusée ne laisse rien derrière elle ; réglages inconnus ou dimensions nulles : refusés.

**Hors connexion (`sw.js`)**
- On ne garde qu'une réponse bonne (ni erreur, ni page de portail Wi-Fi). Changer `V` si la façon de garder change.
- `fsggb.github.io` est partagé : ne supprimer que les caches qui commencent par `cathia-`.

## Noms
Le produit s'appelle **SoLeadWorks**. Les clés `cathia.*`, `app:'cathia'`, `window.cathia`, `data-app="CathIA"` et le dossier Drive « CathIA »
sont des identifiants : ne pas les renommer sans reprise des données existantes.

## Versions publiées
Changer `VERSION` et ajouter la section `## X.Y.Z (date)` dans `CHANGELOG.md` : `.github/workflows/release.yml` vérifie que `index.html` est bien construit, puis crée la version GitHub.
