# Connecter la télécommande à la MOTU 828

La télécommande ne parle pas directement le protocole CueMix. Pour essayer le serveur existant, lancer CueMix 5 avec la 828 connectée, puis, depuis ce dépôt si les deux projets sont voisins :

```sh
cd ../motu-828-remote-app
cargo run -- serve  # avec la configuration CueMix habituelle (MOTU_SERIAL ou MOTU_WS_URL)
```

Le [serveur 828 Remote](https://github.com/edikabe/motu-828-remote-app) doit rester sur la même machine que le relais. Sans `/ws/meters`, les commandes restent disponibles ; sans `/ws/modes`, seul le volume est réglable.

## Sorties et commandes

| Sortie | Identifiant API | Volume via serveur | MUTE | MONO |
| --- | --- | --- | --- | --- |
| MONITORING | `monitors12` | Oui | Oui | Oui |
| PHONES #1 et #2 | `headphones1`, `headphones2` | Oui | Oui | Non |
| MAIN OUT 1–2 | `line12` | Oui | Oui | Non |
| LINE OUT 3–4, 5–6, 7–8, 9–10 | `line34`, `line56`, `line78`, `line910` | Oui | Oui | Non |

## API locale

- **Observation** : `ws://127.0.0.1:8280/ws/watch` publie les volumes en dB à la connexion, puis lors des changements. `null` signifie inconnu. Si les canaux divergent, la dernière valeur cohérente peut rester affichée.
- **Activité** : `ws://127.0.0.1:8280/ws/meters` publie des paires `[gauche, droite]` entre 0 et 100 par sortie mesurée. Après 750 ms sans trame, les deux barres s’éteignent.
- **Modes** : `ws://127.0.0.1:8280/ws/modes` publie `mute` et `mono` par sortie (`true`, `false` ou `null`). Sur `/ws`, la télécommande envoie des consignes explicites, par exemple `{"id":2,"action":"setMute","output":"headphones1","enabled":true}` ou `{"id":3,"action":"setMono","output":"monitors12","enabled":true}`.
- **Commande de volume** : `ws://127.0.0.1:8280/ws` accepte par exemple `{"id":1,"action":"adjust","output":"monitors12","db":-1}` pour baisser les moniteurs de 1 dB. `adjust` applique une variation entière non nulle ; `set` fixe une cible entière de −100 à 0 dB. La façade affichera −∞ pour la valeur numérique −100 dB, sans la confondre avec MUTE.
- **Alternative REST** : `POST /volume/{output}` pour une variation et `PUT /volume/{output}` pour une cible, avec un corps JSON contenant `db`.

Le serveur écoute uniquement sur `127.0.0.1:8280`, sans authentification, et refuse les requêtes avec un en-tête `Origin`. Une page web ne peut donc pas ouvrir directement les WebSockets. Le [relais local](../prototype/server.js) sert la page sur `127.0.0.1:8281`, vérifie l’origine des WebSockets, interdit les écritures sur `/ws/watch`, `/ws/modes` et `/ws/meters` et limite `/ws` à ±1 dB par commande, MUTE sur les huit sorties et MONO sur MONITORING. Pour l’ESP32, définir un accès réseau authentifié et protégé avant toute connexion réseau. **Ne pas exposer le port actuel sur le réseau.**

### Règles de sécurité communes au prototype et au firmware

- Au démarrage, à la reconnexion et au changement de sortie : lire l’état, ne rien écrire. Afficher `— dB` si le volume est inconnu et bloquer le réglage jusqu’à synchronisation.
- Associer chaque geste à sa sortie d’origine. Lors d’une rotation rapide, envoyer une variation à la fois, cumuler au maximum trois crans en attente pour cette sortie et les abandonner si la sélection change.
- `sent` signifie « envoyé », pas « confirmé par la 828 ». Le volume, MUTE et MONO peuvent être estimés. Sur `unknown_volume`, ne pas forcer une cible absolue pour contourner le refus. Vérifier les deux canaux dans CueMix.
- En cas de coupure, signaler la déconnexion, désactiver les commandes et ne pas rejouer les gestes en attente. Un MUTE dont l’état est inconnu ne doit jamais être affiché comme actif.
- Tester à faible niveau, casques retirés, en commençant par une baisse. Vérifier le niveau réel avant toute hausse ou sortie de mute, notamment sur les casques dont la conversion en dB reste à valider.

## Développement local

Chaque sous-projet définit ses tâches dans son propre `mise.toml`. Le [workspace Mise](../mise.toml) à la racine liste les dossiers dans `[monorepo].config_roots`. Depuis la racine :

```sh
npm --prefix prototype ci  # au premier lancement ou après modification des dépendances
mise tasks --all           # lister les tâches du workspace
mise run //prototype:server:start
```

La page et ses visuels sont dans [`docs/site/`](site/). Après installation des dépendances du prototype, `sh docs/build-pages.sh /tmp/motu-pages` assemble le site dans un dossier neuf pour la branche `gh-pages`.
