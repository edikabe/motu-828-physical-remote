# Calibration du micro-vumètre (PHONES #2)

Date : 2026-12-20 · Carte : MOTU 828 (2024) · Branche : `prototype/meter-estimate` (`33374a6`).
Code : `estimatedOutputPercent` dans `prototype/volume.js`, appelée par `updateMeter()` dans `prototype/app.js`.

## Conclusion 1 : le flux CueMix est mesuré AVANT le volume de sortie

Signal musical constant, PHONES #2 changé sans toucher à la source (octets 92–93 des trames `17 70`, 132 octets) :

| Capture | Volume PHONES #2 | Médiane brute (92 / 93) |
|---|---|---|
| A | −48 dB | 64 / 68 |
| B | −69 dB | 54 / 54 |
| C | −48 dB | 56 / 56 |

B et C sont proches malgré 21 dB d'écart de volume : le volume n'agit pas sur la mesure. Les trames de 5 et 8 octets (`03fa/03fb`, `1392/139c`…) sont un état initial envoyé une fois à la connexion, identique d'une capture à l'autre ; aucune autre mesure continue n'a été trouvée. Seuls les octets 4–5 (inconnus) et 92–93 bougent.

## Conclusion 2 : 2 crans bruts par dB, linéaire

Sinusoïde 1 kHz continue, PHONES #2 fixe à −20 dB, seul le fader du DAW varie. 101 trames par palier, valeur identique sur toutes (écart-type 0), octets 92 et 93 égaux :

| Fader DAW | dBFS réel (relevé utilisateur ≈) | Brut |
|---|---|---|
| +6 dB | −7,5 | 35 |
| 0 dB | −13,5 (−13 à −14) | 47 |
| −6 dB | −19,5 | 59 |
| −12 dB | −25,5 | 71 |
| −18 dB | −31,5 | 83 |
| −24 dB | −37,5 | 95 |

Pente constante de 12 crans pour 6 dB, soit **0,5 dB par cran**, de +6 à −24 dB.
Une première série avec de la musique n'était pas exploitable (médianes non monotones : 60, 63, 80, 71, dispersion 60–131).

## Formules utilisées

1. Le serveur Rust (`../motu-828-remote-app/src/rest.rs`) publie `v = (254 − brut) × 100 / 254`, entier 0–100.
2. Inversion : `brut = 254 − v × 2,54`.
3. Niveau avant volume : `dBFS = 10 − brut / 2` (ancrage brut 47 ↔ −13,5 dBFS), plafonné à 0.
4. Niveau de sortie estimé : `dBFS + volume affiché (dB)`.
5. Hauteur de barre : `(niveau + 60) / 0,6`, bornée à 0–100. Barre éteinte si `v = 0` ou volume inconnu.

## Limites connues

- **Seule PHONES #2 a été calibrée.** Pour l'instant la même formule est appliquée à toutes les sorties qui ont un vumètre (MONITORING, PHONES #1) : choix provisoire, à vérifier plus tard avec une sinusoïde à deux niveaux sur chacune.
- Ancrage absolu estimé à l'oreille du DAW, environ ±1 dB ; seuls les écarts relatifs sont fiables.
- `brut = 0` donnerait +10 dBFS, impossible : saturation de l'octet ou ancrage faux. Non vérifié (monter à 0 dBFS réel n'a pas été tenté, trop fort). Le plafond à 0 masque le problème.
- Quantification de `v` à 0–100 : environ ±1,3 dB par pas. Pour mieux, exposer la valeur brute dans le Rust.
- Étalonné sur PHONES #2 seulement. MONITORING (80–81) et PHONES #1 (90–91) supposés identiques, non testés. LINE OUT non cartographiées.
- On suppose que la sortie casque applique exactement le volume CueMix affiché, sans correction (non mesuré à la sortie analogique).
- Le résultat est une estimation, pas une mesure post-atténuation.

## Revenir en arrière

Annuler `33374a6` (ou rester sur `prototype/micro-vu`) rétablit l'affichage brut avant atténuation. Les captures sources (`analysis/trace-post-{A,B,C}.txt`, `cal-*.txt`, `sine-*.txt`) sont dans `../motu-828-remote-app/analysis/`, ignoré par Git : copier ce dossier pour les conserver. Outil de comparaison : `mise run debug:meters -- A.txt B.txt` dans `motu-828-remote-app` (branche `prototype/debug-meters`, `3b78f63`).
