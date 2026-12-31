#!/bin/sh
# Couleurs communes à toutes les applications de la fédération (thème clair et thème sombre).
# L'outil et la palette sont dans le dépôt de l'intranet, dossier « charte » (clone à côté de celui-ci, ou INTRANET=/chemin).
# À relancer après avoir ajouté une couleur dans src/style.css, puis « node build.js ». « --verifier » : contrôle seulement.
cd "$(dirname "$0")/.." || exit 1
I="${INTRANET:-../intranet}"; [ -d "$I/charte" ] || I=../ScoutHub
[ "$1" = --verifier ] || cp "$I/theme.js" src/theme.js
node "$I/charte/convertir.mjs" "$@" --papier "#sh,#sg" --barre "#hdr" src/couleurs.css src/style.css
