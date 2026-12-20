# MOTU 828 — Prototype Three.js

Avec Node.js 22 ou plus récent et un navigateur compatible WebGL 2, depuis le dossier `prototype/` :

```sh
npm ci                 # au premier lancement ou après modification des dépendances
mise run server:start  # ou npm start sans Mise
```

Depuis la racine du dépôt, la même tâche se lance avec `mise run //prototype:server:start`.

La tâche lance uniquement le prototype et son relais Node au premier plan sur le port **8281**. Pour le redémarrer après une modification de [server.js](server.js), faire **Ctrl+C** puis relancer la même commande. Le serveur Rust (port **8280**) reste indépendant et n’est nécessaire qu’en mode réel.

Ouvrir [http://127.0.0.1:8281/prototype/](http://127.0.0.1:8281/prototype/). Le premier chargement se fait en **Simulation**, sans connexion à la 828. Si le stockage local est disponible, le navigateur mémorise le mode, la dernière sortie sélectionnée et la vue choisie (3D, dessus, trois-quarts gauche ou droit, face, arrière ou dessous). La sélection est commune aux deux modes. La restaurer n’envoie aucune commande audio. **MOTU réelle** se connecte sans confirmation, y compris au rechargement. Les réglages simulés sont conservés par sortie entre les quatre façades, mais pas après rechargement.

| Façade | Disposition à comparer |
| --- | --- |
| [A · Studio](http://127.0.0.1:8281/prototype/?variant=A) | Molette centrale, sélection à gauche, modes à droite |
| [B · Accès direct](http://127.0.0.1:8281/prototype/?variant=B) | Huit touches de sortie et molette à droite |
| [C · Compacte](http://127.0.0.1:8281/prototype/?variant=C) | Format vertical, commandes sous la molette |
| [D · Studio 1,91″](http://127.0.0.1:8281/prototype/?variant=D) | Commandes de A, écran [Waveshare AMOLED](../docs/components.md) de 536 × 240 px et logo sur la façade |

Les dimensions sous la maquette indiquent la zone active (largeur × hauteur), hors cadre. Pour A, B et C, ce sont des cibles calculées à l’échelle de 10 mm par unité du modèle ; pour D, ce sont les dimensions de la dalle Waveshare.

- **← / →** : changer de façade. Le menu **Angle de vue** en bas à droite permet de comparer les façades sous sept angles sans modifier le son. La vue arrière montre le port USB-C centré et la vue du dessous les quatre patins antidérapants. Ces éléments sont modélisés à titre indicatif.
- **‹ / › sur le boîtier** ou **touches de la façade B** : sélectionner la sortie.
- **▶ Jazz house** : écouter *After Hours 828*, boucle originale de 32 s à 120 BPM créée pour la démo, sans échantillons tiers. Baisser le volume système avant de lancer la lecture. La sortie sélectionnée détermine le son sur le périphérique du navigateur : MONITORING, PHONES #1 et PHONES #2 ont des volumes et des états MUTE indépendants. MONO agit sur MONITORING uniquement. Les sorties ligne sont silencieuses. Les barres suivent le signal de la boucle après réglage. Passer en mode réel arrête la musique.
- **↑ / ↓** : monter ou baisser de 1 dB. L’encodeur sans butée n’a pas de repère fixe : lire le réglage sur l’arc lumineux ou en dB. On peut aussi glisser la molette ou faire défiler au survol.
- **MUTE** : couper ou rétablir le son de la sortie sélectionnée, sans toucher à son volume.
- **MONO** : passer de stéréo à mono et inversement, uniquement sur **MONITORING** (`monitors12`), jamais sur MAIN OUT 1–2 (`line12`).

**Micro-vumètre stéréo** : le fader « Vumètre plein à » (0 à −40 dB par pas de 1 dB, mémorisé) règle le niveau estimé qui remplit la barre ; la couleur passe du cyan à l’orange puis au rouge à 18 dB et 6 dB sous ce plafond (seuils usuels, à ajuster à l’oreille). les deux traits à droite des dB indiquent l’activité gauche/droite de MONITORING ou du casque sélectionné. En simulation, les barres restent éteintes tant que la musique ne joue pas. En mode réel, les mesures CueMix, prises avant le volume de sortie, sont corrigées du volume affiché : le niveau est donc **estimé**, pas mesuré après atténuation (échelle −60 à 0 dB, étalonnée à 2 crans bruts par dB sur PHONES #2 seulement, la même formule étant appliquée provisoirement aux autres sorties ; précision absolue d’environ ±1 dB, plus la quantification du serveur). Elles restent éteintes sur les sorties ligne, non décodées, et en l’absence de données. Ce n’est pas une confirmation de MUTE.

| LED de MUTE ou MONO | Signification |
| --- | --- |
| Éteinte | Bouton désactivé : fonction indisponible ou état inconnu |
| Verte | Fonction disponible, inactive |
| Orange | Fonction active ; son nom apparaît aussi sur l’écran |

En mode réel, la LED peut s’éteindre pendant l’envoi. CueMix ne renvoie pas toujours ses propres écritures : après un envoi réussi, le serveur et le prototype utilisent la valeur demandée comme estimation. On peut donc rappuyer immédiatement. Les événements CueMix suivants corrigent cette valeur. **Une LED orange n’est pas une garantie matérielle que la sortie est coupée.**

### Premier essai réel

1. Retirer les casques et vérifier que le niveau d’écoute est faible. Démarrer le [serveur de la remote-app](../README.md#chemin-dune-commande) dans un autre terminal depuis la racine du dépôt.
2. Cliquer sur **MOTU réelle**, attendre **Connecté** et vérifier que MONITORING affiche le niveau attendu. Si le volume est inconnu, la molette reste bloquée.
3. Appuyer **une fois sur ↓** et vérifier dans CueMix que seule la sortie ciblée baisse de 1 dB. Baisser ensuite le niveau dans CueMix et vérifier que l’écran 3D suit.
4. Tester MUTE à faible volume et contrôler le niveau avant de rétablir le son. Vérifier MONO sur MONITORING, puis son indisponibilité sur les autres sorties.
5. Changer de sortie et vérifier qu’aucun réglage n’est écrit. En cas de coupure, les commandes sont bloquées et les gestes en attente sont abandonnés. Un décompte indique la prochaine tentative de reconnexion sur la sortie sélectionnée : **1 s, 5 s, 15 s, puis 30 s** entre les essais suivants. Après synchronisation, le délai repart à 1 s pour la prochaine coupure. Cliquer sur **MOTU réelle** pour réessayer immédiatement ou sur **Simulation** pour fermer la connexion et annuler les tentatives.

Depuis `prototype/`, `npm test` vérifie le relais, les modes et la logique de volume avec des données de test, sans toucher à la carte.
