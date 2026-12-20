# MOTU 828 — Télécommande physique de bureau

**Prototype 3D à essayer.** La télécommande Three.js fonctionne en simulation et peut piloter le volume, MUTE et MONO de la MOTU 828 (modèle 2024) via [motu-828-remote-app](https://github.com/edikabe/motu-828-remote-app) en mode serveur. Les premiers essais sur la carte ont confirmé la réactivité des commandes et la synchronisation avec la GUI. Le micro-vumètre reste à valider.

## Essayer le prototype

Avec Node.js 22 ou plus récent et un navigateur compatible WebGL 2 :

```sh
npm ci
npm start
```

Ouvrir [http://127.0.0.1:8281/prototype/](http://127.0.0.1:8281/prototype/). **Simulation** est sélectionné à chaque chargement. Aucune connexion à la 828 dans ce mode. Les réglages simulés sont conservés par sortie entre les trois façades, mais pas après rechargement.

| Façade | Disposition à comparer |
| --- | --- |
| [A · Studio](http://127.0.0.1:8281/prototype/?variant=A) | Molette centrale, sélection à gauche, modes à droite |
| [B · Accès direct](http://127.0.0.1:8281/prototype/?variant=B) | Huit touches de sortie et molette à droite |
| [C · Compacte](http://127.0.0.1:8281/prototype/?variant=C) | Format vertical, commandes sous la molette |

- **← / →** : changer de façade. **Vue de dessus** : comparer l’encombrement et la position des touches.
- **‹ / › sur le boîtier** ou **touches de la façade B** : sélectionner la sortie.
- **↑ / ↓** : monter ou baisser de 1 dB. On peut aussi glisser la molette ou faire défiler au survol.
- **MUTE** : couper ou rétablir le son de la sortie sélectionnée, sans toucher à son volume.
- **MONO** : passer de stéréo à mono et inversement, uniquement sur **MONITORING** (`monitors12`), jamais sur MAIN OUT 1–2 (`line12`).

**Micro-vumètre stéréo** : les deux traits à droite des dB indiquent l’activité gauche/droite de MONITORING ou du casque sélectionné. Animation fictive en simulation ; en mode réel, seules les mesures CueMix animent les barres. Elles restent éteintes sur les sorties ligne, non décodées, et en l’absence de données. Ce n’est pas une mesure calibrée ni une confirmation de MUTE.

| LED de MUTE ou MONO | Signification |
| --- | --- |
| Éteinte | Bouton désactivé : fonction indisponible ou état inconnu |
| Verte | Fonction disponible, inactive |
| Orange | Fonction active ; son nom apparaît aussi sur l’écran |

En mode réel, la LED peut s’éteindre pendant l’envoi. CueMix ne renvoie pas toujours ses propres écritures : après un envoi réussi, le serveur et le prototype utilisent la valeur demandée comme estimation. On peut donc rappuyer immédiatement. Les événements CueMix suivants corrigent cette valeur. **Une LED orange n’est pas une garantie matérielle que la sortie est coupée.**

### Premier essai réel

1. Retirer les casques et vérifier que le niveau d’écoute est faible. Démarrer le [serveur de la remote-app](#chemin-dune-commande) dans un autre terminal.
2. Cliquer sur **MOTU réelle**, confirmer et vérifier que MONITORING affiche le niveau attendu. Si le volume est inconnu, la molette reste bloquée.
3. Appuyer **une fois sur ↓** et vérifier dans CueMix que seule la sortie ciblée baisse de 1 dB. Baisser ensuite le niveau dans CueMix et vérifier que l’écran 3D suit.
4. Tester MUTE à faible volume et contrôler le niveau avant de rétablir le son. Vérifier MONO sur MONITORING, puis son indisponibilité sur les autres sorties.
5. Changer de sortie et vérifier qu’aucun réglage n’est écrit. En cas de coupure, contrôler le matériel avant de se reconnecter manuellement. Revenir à **Simulation** pour fermer la connexion.

`npm test` vérifie le relais, les modes et la logique de volume avec des données de test, sans toucher à la carte.

## Vision

Pouvoir régler son écoute d’une main, sans ouvrir CueMix ni quitter son travail des yeux. Le geste principal : choisir une sortie, vérifier d’un coup d’œil laquelle est active, puis tourner une grande molette. Mute doit rester immédiatement accessible. Le passage mono/stéréo sert à vérifier le mix sur les moniteurs.

La face supérieure de l’**Apollo Twin X** est une référence ergonomique : molette dominante, commandes regroupées par usage et états lumineux lisibles. La silhouette, les dimensions et l’implantation restent ouvertes. On validera les gestes et le comportement sur la 828 avant de figer le boîtier ou d’acheter les composants.

## Première proposition de façade à essayer en 3D

| Élément | Interaction dans Three.js | Retour attendu |
| --- | --- | --- |
| Sélection de sortie | Cliquer sur ◀ / ▶ pour parcourir les sorties | Nom de la sortie et réglages associés, sans modifier le son |
| Grande molette centrale | Glisser sur la molette ou utiliser la molette de la souris au survol | Rotation, arc lumineux et volume en dB ; premier essai à 1 dB par cran |
| Bouton MUTE dédié | Couper ou rétablir la sortie sélectionnée | Voyant et libellé explicite, indépendants du volume |
| Bouton MONO | Basculer entre mono et stéréo sur MONITORING | État affiché ; commande indisponible sur les autres sorties |
| Écran | Lire sans interaction | Sortie, volume réglé, états MUTE/MONO et connexion au serveur |

L’arc indique le **réglage de volume**, pas le niveau instantané du signal. Une fonction absente de l’API apparaît indisponible : pas de voyant simulant une action réelle. Les changements effectués dans CueMix doivent se refléter sur la façade dès que le serveur les publie.

**Premier choix à tester : un encodeur rotatif sans butée plutôt qu’un potentiomètre absolu.** En passant du casque aux enceintes, la position physique du bouton ne doit pas imposer le niveau du casque aux enceintes. Comparer aussi la navigation ◀ / ▶ à des touches d’accès direct pour les sorties les plus utilisées.

## Ce que permet le serveur aujourd’hui

Pour tester le micro-vumètre, utiliser la branche `prototype/micro-vu` dans les deux dépôts et relancer le serveur Rust et le relais Node. Avec un serveur plus ancien, l’absence du flux `/ws/meters` ne bloque pas les commandes ; sans `/ws/modes`, seul le volume reste utilisable.

| Sortie | Identifiant API | Volume via serveur | MUTE | MONO |
| --- | --- | --- | --- | --- |
| MONITORING | `monitors12` | Oui | Oui | Oui |
| PHONES #1 et #2 | `headphones1`, `headphones2` | Oui | Oui | Non |
| MAIN OUT 1–2 | `line12` | Oui | Oui | Non |
| LINE OUT 3–4, 5–6, 7–8, 9–10 | `line34`, `line56`, `line78`, `line910` | Oui | Oui | Non |

### Chemin d’une commande

```text
Prototype Three.js → relais local sur l’ordinateur ─┐
                                                   ├→ remote-app (serve) → CueMix 5 → MOTU 828
Télécommande ESP32 → accès réseau sécurisé à créer ─┘
```

La télécommande ne parle pas directement le protocole CueMix. Pour essayer le serveur existant, lancer CueMix 5 avec la 828 connectée, puis, depuis ce dépôt si les deux projets sont voisins :

```sh
cd ../motu-828-remote-app
cargo run -- serve  # avec la configuration CueMix habituelle (MOTU_SERIAL ou MOTU_WS_URL)
```

- **Observation** : `ws://127.0.0.1:8280/ws/watch` publie les volumes en dB à la connexion, puis lors des changements. `null` signifie inconnu. Si les canaux divergent, la dernière valeur cohérente peut rester affichée.
- **Activité** : `ws://127.0.0.1:8280/ws/meters` publie des paires `[gauche, droite]` entre 0 et 100 par sortie mesurée. Après 750 ms sans trame, les deux barres s’éteignent.
- **Modes** : `ws://127.0.0.1:8280/ws/modes` publie `mute` et `mono` par sortie (`true`, `false` ou `null`). Sur `/ws`, la télécommande envoie des consignes explicites, par exemple `{"id":2,"action":"setMute","output":"headphones1","enabled":true}` ou `{"id":3,"action":"setMono","output":"monitors12","enabled":true}`.
- **Commande de volume** : `ws://127.0.0.1:8280/ws` accepte par exemple `{"id":1,"action":"adjust","output":"monitors12","db":-1}` pour baisser les moniteurs de 1 dB. `adjust` applique une variation entière non nulle ; `set` fixe une cible entière de −100 à 0 dB. La façade affichera −∞ pour la valeur numérique −100 dB, sans la confondre avec MUTE.
- **Alternative REST** : `POST /volume/{output}` pour une variation et `PUT /volume/{output}` pour une cible, avec un corps JSON contenant `db`.

Le serveur écoute uniquement sur `127.0.0.1:8280`, sans authentification, et refuse les requêtes avec un en-tête `Origin`. Une page web ne peut donc pas ouvrir directement les WebSockets. Le [relais local](server.js) sert la page sur `127.0.0.1:8281`, vérifie l’origine des WebSockets, interdit les écritures sur `/ws/watch`, `/ws/modes` et `/ws/meters` et limite `/ws` à ±1 dB par commande, MUTE sur les huit sorties et MONO sur MONITORING. Pour l’ESP32, définir un accès réseau authentifié et protégé avant tout essai Wi-Fi. **Ne pas exposer le port actuel sur le réseau.**

### Règles de sécurité communes au prototype et au firmware

- Au démarrage, à la reconnexion et au changement de sortie : lire l’état, ne rien écrire. Afficher `— dB` si le volume est inconnu et bloquer le réglage jusqu’à synchronisation.
- Associer chaque geste à sa sortie d’origine. Lors d’une rotation rapide, envoyer une variation à la fois, cumuler au maximum trois crans en attente pour cette sortie et les abandonner si la sélection change.
- `sent` signifie « envoyé », pas « confirmé par la 828 ». Le volume, MUTE et MONO peuvent être estimés. Sur `unknown_volume`, ne pas forcer une cible absolue pour contourner le refus. Vérifier les deux canaux dans CueMix.
- En cas de coupure, signaler la déconnexion, désactiver les commandes et ne pas rejouer les gestes en attente. Un MUTE dont l’état est inconnu ne doit jamais être affiché comme actif.
- Tester à faible niveau, casques retirés, en commençant par une baisse. Vérifier le niveau réel avant toute hausse ou sortie de mute, notamment sur les casques dont la conversion en dB reste à valider.

## Feuille de route et critères de validation

- [ ] **1 — Prototype Three.js connecté.** Modéliser une façade manipulable, brancher le relais local et commencer par MONITORING. Valider une baisse de 1 dB sur la vraie 828, puis un changement depuis CueMix visible en 3D. Étendre ensuite la sélection aux huit sorties.
- [ ] **2 — Validation fonctionnelle et ergonomique.** Vérifier sur la carte la polarité et l’effet des commandes MUTE et MONO, ainsi que le retour d’état des LED. Tester chaque sortie, les rotations rapides, un changement de sortie en cours de geste et une coupure du serveur. Retenir une disposition et des dimensions de départ après essai utilisateur.
- [ ] **3 — Composants et conception mécanique.** Choisir et mesurer les composants, établir le budget et le schéma de câblage. Dessiner les pièces en CAO, imprimer une façade d’essai à l’échelle 1:1 et vérifier l’accès aux boutons, la prise en main, les jeux et le montage avant l’impression finale.
- [ ] **4 — Firmware ESP32.** Préparer l’accès sécurisé au serveur, puis porter les interactions sous **ESP-IDF avec PlatformIO** : lecture de l’encodeur, anti-rebond, affichage, commandes, synchronisation et reconnexion. Rejouer sur banc les mêmes scénarios que dans Three.js.
- [ ] **5 — Assemblage et essais en studio.** Imprimer les pièces définitives, monter, câbler et flasher la carte. Vérifier chaque commande sur la 828, le redémarrage du serveur, la perte du Wi-Fi et la remise sous tension sans saut de volume. Documenter le montage et les corrections.

## Matériel et livrables à préparer

Liste de travail, **pas encore une liste d’achat**. Les références et quantités dépendront de la façade retenue.

| Lot | Éléments à prévoir |
| --- | --- |
| Prototype logiciel | MOTU 828, ordinateur avec CueMix 5 et `remote-app`, navigateur compatible WebGL, Three.js, relais local et scénarios de test |
| Électronique | Carte de développement ESP32 avec Wi-Fi, encodeur et bouton de molette, boutons poussoirs, écran, voyants ou anneau de LED, alimentation USB et connectique |
| Banc d’essai | Plaque de prototypage, fils, multimètre ; vérifier tension logique, consommation, broches disponibles et encombrement des connecteurs |
| Pièces imprimées | Façade, fond du boîtier, supports de carte et d’écran, bouton de molette, éventuels capuchons et diffuseur lumineux ; prévoir vis, inserts et patins |
| Fabrication | Pied à coulisse, logiciel de CAO, imprimante 3D et filament, matériel de soudure ; conserver les sources CAO et les fichiers d’impression STL ou 3MF |
| Dossier de montage | Nomenclature chiffrée, schéma et brochage, projet PlatformIO, procédure de configuration et de flash, guide d’assemblage et résultats des essais |

**Prochaine décision de conception :** quelles sorties doivent être accessibles en un seul geste au quotidien ? C’est ce qui déterminera le nombre de touches à réserver autour de la molette dans la première maquette.
