# MOTU 828 — Télécommande physique de bureau

**Langues :** [English](../../README.md) · Français · [Español](../es/README.md) · [Deutsch](../de/README.md)

Régler la MOTU 828 (2024) d’une main, sans quitter le mix des yeux. Les quatre façades se testent en simulation, sans matériel.

**[Comparer les quatre façades](https://edikabe.github.io/motu-828-physical-remote/) · [Essayer le Studio D en 3D](https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D)**

<p align="center">
  <a href="https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D">
    <img src="../site/3d.webp" width="540" alt="Essayer le Studio D en 3D : écran Waveshare de 1,91 pouce, molette centrale et arc lumineux turquoise">
  </a>
</p>

## Essayer en local

Avec Node.js 22 ou plus récent et un navigateur compatible WebGL 2 :

```sh
npm --prefix prototype ci
npm --prefix prototype start
```

Ouvrir [le prototype](http://127.0.0.1:8281/prototype/). Pour piloter la vraie 828, suivre le [guide du premier essai](../../prototype/README.md#premier-essai-réel) à faible niveau, casques retirés.

## Chemin d’une commande

```mermaid
flowchart LR
    proto["Prototype 3D local"] <--> node["Relais Node.js"]
    node <-->|WebSocket| app["828 Remote<br/>Serveur Rust"]
    box["Futur boîtier ESP32-S3"] -. Ethernet sur USB-C .-> relay["Relais sécurisé à créer"]
    relay -.-> app
    app <--> cue["CueMix 5"] <--> motu["MOTU 828"]
```

[828 Remote](https://github.com/edikabe/motu-828-remote-app) transmet les commandes à CueMix 5 et renvoie les réglages et les niveaux à l’écran. Les pointillés indiquent la liaison prévue pour le boîtier physique. La [démo en ligne](https://edikabe.github.io/motu-828-physical-remote/) reste en simulation, hors de ce circuit.

## Ce qu’il reste à faire

- **Vumètres** : décoder MAIN OUT 1–2 et LINE OUT 3–4 à 9–10. Seuls MONITORING et les deux casques fournissent des niveaux. L’estimation après atténuation n’est étalonnée que sur PHONES #2.
- **Boîtier** : tester Ethernet sur USB-C, développer le firmware ESP32-S3 et valider l’implantation de l’écran, de l’encodeur, des boutons et des LED avant impression.

## Guides

- [Commandes et simulation](../../prototype/README.md) · [Connexion à la 828 et sécurité](../connection.md)
- [Choix des composants](../components.md) · [Conception et essais à réaliser](../design.md) · [Étalonnage du vumètre](../meter-calibration.md)
