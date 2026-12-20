#!/bin/sh
# Depuis la racine, après npm --prefix prototype ci : sh docs/build-pages.sh <dossier neuf>
set -eu
out=${1:?Indiquer un dossier de destination neuf}
three=prototype/node_modules/three
mkdir "$out"
mkdir "$out/prototype" "$out/three"
cp docs/site/index.html docs/site/theme.js docs/site/language.js docs/site/project-i18n.js docs/site/*.webp "$out/"
cp prototype/index.html prototype/style.css prototype/app.js prototype/i18n.js prototype/model.js prototype/palettes.js prototype/volume.js prototype/after-hours.mp3 "$out/prototype/"
mkdir "$out/prototype/fonts"
cp prototype/fonts/* "$out/prototype/fonts/"
cp "$three/build/three.module.js" "$three/build/three.core.js" "$three/examples/jsm/geometries/RoundedBoxGeometry.js" "$three/LICENSE" "$out/three/"
touch "$out/.nojekyll"
