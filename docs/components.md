# MOTU 828 — Présélection des composants

## Ethernet sur USB : un câble entre l’ordinateur et la télécommande

Hypothèse : l’ordinateur alimente la télécommande et la voit comme une carte réseau USB, sans Wi-Fi, adaptateur RJ45 ni connexion directe à la 828. La consommation totale avec les voyants reste à mesurer.

- **Matériel.** Les schémas Waveshare [1,91″](https://files.waveshare.com/wiki/ESP32-S3-AMOLED-1.91/ESP32-S3-AMOLED-1.91.pdf) et [2,41″](https://files.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-2.41/ESP32-S3-Touch-AMOLED-2.41-Schematic.pdf) indiquent les lignes USB natives de l’ESP32-S3 : réserver GPIO19 (D−) et GPIO20 (D+). Un simple pont USB-série ne suffirait pas.
- **Firmware.** [Espressif fournit un exemple CDC-NCM pour ESP32-S3](https://github.com/espressif/esp-idf/tree/master/examples/peripherals/usb/device/tusb_ncm). Il relaie le Wi-Fi et documente Linux et Windows. Pour notre liaison locale, le [serveur réseau USB TinyUSB](https://github.com/hathach/tinyusb/tree/master/examples/device/net_lwip_webserver) illustre IP et DHCP sans Wi-Fi ; il documente aussi CDC-ECM pour macOS. Ce sont des points de départ, pas un firmware prêt à flasher sur ces cartes.
- **Premier test sur le poste cible.** Avec un câble de données, vérifier que l’interface apparaît, que le poste joint la carte sans changer sa route Internet et que la liaison revient après débranchement et sortie de veille. Faire ce test avec l’écran allumé, sans commande audio.
- **Connexion à la remote-app.** Le [serveur actuel](../README.md#chemin-dune-commande) écoute sur `127.0.0.1:8280`, inaccessible depuis la carte. Garder ce port local et prévoir un relais authentifié limité à l’interface USB. Tester la lecture seule avant une baisse de 1 dB à faible niveau.

## Écrans AMOLED couleur haute résolution

**Premier essai : Waveshare ESP32-S3-AMOLED-1.91 non tactile, en paysage.** Son format allongé laisse davantage de place à la molette que le 2,41″. Si le nom de la sortie et les dB sont trop petits à distance de lecture, essayer le 2,41″ : il apporte surtout de la hauteur pour séparer les informations.

Les trois références intègrent déjà un ESP32-S3. Le bus QSPI relie le microcontrôleur à l’écran sur la carte ; ce ne sont pas des dalles à raccorder à un second ESP32. Le [projet](../README.md) réserve les commandes à la molette et aux boutons : le tactile est facultatif.

### Dimensions et interfaces

Cotes en paysage, en millimètres. La **zone active** correspond à l’image ; les **cotes extérieures** décrivent l’ensemble représenté sur le plan, sans câble branché.

| Référence et fiche constructeur | Définition | Zone active (L × H) | Cotes extérieures (L × H × profondeur) | Interfaces et contrôleur |
| --- | --- | --- | --- | --- |
| [Waveshare ESP32-S3-AMOLED-1.91](https://www.waveshare.com/esp32-s3-amoled-1.91.htm) | 536 × 240 px | 44,22 × 19,80 | [57,50 × 24,50 × 14,10, broches comprises](https://www.waveshare.com/img/devkit/ESP32-S3-Touch-AMOLED-1.91/ESP32-S3-Touch-AMOLED-1.91-details-size-1.jpg) | RM67162 en QSPI ; deux rangées de broches au pas de 2,54 mm ; [brochage et guide ESP-IDF](https://docs.waveshare.com/ESP32-S3-AMOLED-1.91) |
| [Waveshare ESP32-S3-Touch-AMOLED-2.41](https://www.waveshare.com/esp32-s3-touch-amoled-2.41.htm), version sans suffixe B | 600 × 450 px | 49,65 × 37,22 | [61,56 × 44,72 × 11,50](https://www.waveshare.com/img/devkit/ESP32-S3-Touch-AMOLED-2.41/ESP32-S3-Touch-AMOLED-2.41-details-size.jpg) | RM690B0 en QSPI ; tactile FT6336 en I²C ; connecteur 34 broches au pas de 2,54 mm, UART et I²C sur connecteurs séparés ; [schéma et brochage](https://www.waveshare.com/wiki/ESP32-S3-Touch-AMOLED-2.41) |
| [LILYGO T-Display-S3 AMOLED 1,91″](https://lilygo.cc/products/t-display-s3-amoled) | 536 × 240 px | 44,22 × 19,80 | Encombrement de la variante à confirmer sur les [plans LILYGO](https://github.com/Xinyuan-LilyGO/LilyGo-AMOLED-Series/tree/master/dimensions) | RM67162 en QSPI ; versions avec ou sans tactile, broches soudées ou non ; [documentation et exemples](https://github.com/Xinyuan-LilyGO/LilyGo-AMOLED-Series) |

### Limites pour la façade

- **Disposition.** Dans le [modèle 3D](../prototype/model.js), la zone d’affichage est environ 5,28 fois plus large que haute sur A, 4,46 sur B et 3,89 sur C. Les dalles proposées sont moins allongées : 2,23 sur les 1,91″ et 1,33 sur le 2,41″. Plutôt que de réduire toute la maquette, essayer une ligne pour la sortie et la connexion, puis les dB en grand avec les deux barres du [micro-vumètre](../prototype/README.md) à droite. Garder MUTE et MONO lisibles en toutes lettres.
- **Découpe.** Sur le plan Waveshare 1,91″, la zone active est décentrée dans le sens de la longueur : 2,35 mm de marge d’un côté et environ 10,93 mm de l’autre. Centrer l’image, pas la carte. Vérifier à l’échelle 1:1 le passage du câble et la distance à la molette. Ne pas reprendre ces cotes pour la LILYGO malgré une zone active identique.
- **Commandes physiques.** Avant de retenir la façade B, compter les GPIO réellement libres pour les huit touches de sortie, MUTE, MONO, l’encodeur et les voyants. Le nombre de broches du connecteur ne donne pas ce total : certaines servent à l’alimentation ou à des périphériques embarqués.

### Disponibilité constatée le 20 décembre 2026

- **Waveshare** : les deux fiches proposent l’ajout au panier après sélection des options. Stock par variante et délai d’expédition non confirmés.
- **LILYGO** : la [boutique du constructeur, par variante](https://lilygo.cc/products/t-display-s3-amoled.js) indiquait disponibles au départ d’Allemagne les versions tactiles avec broches soudées (DEH705) ou boîtier noir (DEH717). Les versions V2.0 non tactiles avec broches soudées (H712) ou sans broches soudées (H713) étaient proposées au départ de Chine. À revérifier avant commande.
