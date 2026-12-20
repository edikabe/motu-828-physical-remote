# Conception de la télécommande

## Vision

Pouvoir régler son écoute d’une main, sans ouvrir CueMix ni quitter son travail des yeux. Le geste principal : choisir une sortie, vérifier d’un coup d’œil laquelle est active, puis tourner une grande molette. Mute doit rester immédiatement accessible. Le passage mono/stéréo sert à vérifier le mix sur les moniteurs.

La face supérieure de l’**Apollo Twin X** est une référence ergonomique : molette dominante, commandes regroupées par usage et états lumineux lisibles. La silhouette, les dimensions et l’implantation restent ouvertes. On validera les gestes et le comportement sur la 828 avant de figer le boîtier ou d’acheter les composants.

## Gestes à valider

| Élément | Interaction dans Three.js | Retour attendu |
| --- | --- | --- |
| Sélection de sortie | Cliquer sur ◀ / ▶ pour parcourir les sorties | Nom de la sortie et réglages associés, sans modifier le son |
| Grande molette centrale | Glisser sur la molette ou utiliser la molette de la souris au survol | Rotation, arc lumineux et volume en dB ; premier essai à 1 dB par cran |
| Bouton MUTE dédié | Couper ou rétablir la sortie sélectionnée | Voyant et libellé explicite, indépendants du volume |
| Bouton MONO | Basculer entre mono et stéréo sur MONITORING | État affiché ; commande indisponible sur les autres sorties |
| Écran | Lire sans interaction | Sortie, volume réglé, états MUTE/MONO et connexion au serveur |

L’arc indique le **réglage de volume**, pas le niveau instantané du signal. Une fonction absente de l’API apparaît indisponible : pas de voyant simulant une action réelle. Les changements effectués dans CueMix doivent se refléter sur la façade dès que le serveur les publie.

**Premier choix à tester : un encodeur rotatif sans butée plutôt qu’un potentiomètre absolu.** En passant du casque aux enceintes, la position physique du bouton ne doit pas imposer le niveau du casque aux enceintes. Comparer aussi la navigation ◀ / ▶ à des touches d’accès direct pour les sorties les plus utilisées.

## Prochains essais

- [ ] **Validation fonctionnelle et ergonomique.** Vérifier sur la carte la polarité et l’effet des commandes MUTE et MONO, ainsi que le retour d’état des LED. Tester chaque sortie, les rotations rapides, un changement de sortie en cours de geste et une coupure du serveur. Retenir une disposition et des dimensions de départ après essai utilisateur.
- [ ] **Composants et conception mécanique.** Choisir et mesurer les composants, établir le budget et le schéma de câblage. Dessiner les pièces en CAO, imprimer une façade d’essai à l’échelle 1:1 et vérifier l’accès aux boutons, la prise en main, les jeux et le montage avant l’impression finale.
- [ ] **Firmware ESP32.** Préparer l’accès sécurisé au serveur, puis porter les interactions sous **ESP-IDF avec PlatformIO** : lecture de l’encodeur, anti-rebond, affichage, commandes, synchronisation et reconnexion. Rejouer sur banc les mêmes scénarios que dans Three.js.
- [ ] **Assemblage et essais en studio.** Imprimer les pièces définitives, monter, câbler et flasher la carte. Vérifier chaque commande sur la 828, le redémarrage du serveur, la perte de la liaison USB et la remise sous tension sans saut de volume. Documenter le montage et les corrections.

## Matériel et livrables à préparer

Voir la [présélection des écrans AMOLED et les essais Ethernet sur USB](components.md).

Liste de travail, **pas encore une liste d’achat**. Les références et quantités dépendront de la façade retenue.

| Lot | Éléments à prévoir |
| --- | --- |
| Prototype logiciel | MOTU 828, ordinateur avec CueMix 5 et `remote-app`, navigateur compatible WebGL, Three.js, relais local et scénarios de test |
| Électronique | Carte de développement ESP32-S3 avec USB natif, encodeur et bouton de molette, boutons poussoirs, écran, voyants ou anneau de LED, alimentation USB et connectique |
| Banc d’essai | Plaque de prototypage, fils, multimètre ; vérifier tension logique, consommation, broches disponibles et encombrement des connecteurs |
| Pièces imprimées | Façade, fond du boîtier, supports de carte et d’écran, bouton de molette, éventuels capuchons et diffuseur lumineux ; prévoir vis, inserts et patins |
| Fabrication | Pied à coulisse, logiciel de CAO, imprimante 3D et filament, matériel de soudure ; conserver les sources CAO et les fichiers d’impression STL ou 3MF |
| Dossier de montage | Nomenclature chiffrée, schéma et brochage, projet PlatformIO, procédure de configuration et de flash, guide d’assemblage et résultats des essais |

**Prochaine décision de conception :** quelles sorties doivent être accessibles en un seul geste au quotidien ? C’est ce qui déterminera le nombre de touches à réserver autour de la molette dans la première maquette.
