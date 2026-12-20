# MOTU 828 — Télécommande physique de bureau

**[Comparer les quatre façades](https://edikabe.github.io/motu-828-physical-remote/) · [Essayer le Studio D en 3D](https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D)**

<p align="center">
  <a href="https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D">
    <img src="docs/site/3d.webp" width="540" alt="Essayer le Studio D en 3D : écran Waveshare de 1,91 pouce, molette centrale et arc lumineux turquoise">
  </a>
</p>

GitHub Pages propose uniquement la simulation, sans connexion à la 828. La page et ses visuels sont dans [`docs/site/`](docs/site/). Après installation des dépendances du prototype, `sh docs/build-pages.sh /tmp/motu-pages` assemble le site dans un dossier neuf pour la branche `gh-pages`.

**Prototype 3D local.** La télécommande Three.js fonctionne en simulation et peut piloter le volume, MUTE et MONO de la MOTU 828 (modèle 2024) via [motu-828-remote-app](https://github.com/edikabe/motu-828-remote-app) en mode serveur. Les premiers essais sur la carte ont confirmé la réactivité des commandes et la synchronisation avec la GUI. Le micro-vumètre reste à valider.

Le dossier [`prototype/`](prototype/) contient la façade Three.js, le relais Node et leurs tests. Voir le [guide du prototype](prototype/README.md) pour l’installation, les commandes et les essais sur la carte.

Chaque sous-projet définit ses tâches dans son propre `mise.toml`. Le [workspace Mise](mise.toml) à la racine liste les dossiers dans `[monorepo].config_roots`. Depuis la racine :

```sh
npm --prefix prototype ci  # au premier lancement ou après modification des dépendances
mise tasks --all           # lister les tâches du workspace
mise run //prototype:server:start
```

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

```mermaid
flowchart LR
    proto["Prototype 3D local"] <--> node["Relais Node.js"]
    node <-->|WebSocket| app["828 Remote<br/>Serveur Rust"]
    box["Futur boîtier ESP32-S3"] -. Ethernet sur USB-C .-> relay["Relais sécurisé à créer"]
    relay -.-> app
    app <--> cue["CueMix 5"] <--> motu["MOTU 828"]
```

Les commandes vont vers la 828 ; les réglages et les niveaux reviennent vers l’écran. Les pointillés indiquent la liaison prévue pour le boîtier physique. La [démo en ligne](https://edikabe.github.io/motu-828-physical-remote/) reste en simulation, hors de ce circuit.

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

Le serveur écoute uniquement sur `127.0.0.1:8280`, sans authentification, et refuse les requêtes avec un en-tête `Origin`. Une page web ne peut donc pas ouvrir directement les WebSockets. Le [relais local](prototype/server.js) sert la page sur `127.0.0.1:8281`, vérifie l’origine des WebSockets, interdit les écritures sur `/ws/watch`, `/ws/modes` et `/ws/meters` et limite `/ws` à ±1 dB par commande, MUTE sur les huit sorties et MONO sur MONITORING. Pour l’ESP32, définir un accès réseau authentifié et protégé avant tout essai Wi-Fi. **Ne pas exposer le port actuel sur le réseau.**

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

Voir la [présélection des écrans AMOLED et les essais Ethernet sur USB](docs/components.md).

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
