# MOTU 828 — Physische Tischfernbedienung

**Sprachen:** [English](../../README.md) · [Français](../fr/README.md) · [Español](../es/README.md) · Deutsch

Bediene die MOTU 828 (2024) mit einer Hand, ohne den Mix aus den Augen zu verlieren. Alle vier Varianten lassen sich ohne Hardware in der Simulation testen.

**[Vier Varianten vergleichen](https://edikabe.github.io/motu-828-physical-remote/) · [Studio D in 3D ausprobieren](https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D)**

<p align="center">
  <a href="https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D">
    <img src="../site/3d.webp" width="540" alt="Studio D mit 1,91-Zoll-Display von Waveshare, zentralem Drehknopf und türkisfarbenem LED-Ring">
  </a>
</p>

## Lokal ausprobieren

Im Projektverzeichnis mit Node.js ab Version 22 und einem WebGL-2-fähigen Browser:

```sh
npm --prefix prototype ci
npm --prefix prototype start
```

Öffne [den Prototyp](http://127.0.0.1:8281/prototype/). Für den ersten Test mit der 828 nimm die Kopfhörer ab, stelle die Lautstärke niedrig ein und folge der [Anleitung auf Französisch](../../prototype/README.md#premier-essai-réel).

## Weg eines Befehls

```mermaid
flowchart LR
    proto["Lokaler 3D-Prototyp"] <--> node["Node.js-Relay"]
    node <-->|WebSocket| app["828 Remote<br/>Rust-Server"]
    box["Geplante ESP32-S3-Fernbedienung"] -. Ethernet über USB-C .-> relay["Geplantes sicheres Relay"]
    relay -.-> app
    app <--> cue["CueMix 5"] <--> motu["MOTU 828"]
```

[828 Remote](https://github.com/edikabe/motu-828-remote-app) sendet Befehle an CueMix 5 und überträgt Einstellungen und Pegel zurück zur Anzeige. Die gestrichelten Linien zeigen die geplante Hardwareverbindung. Die Online-Demo läuft ausschließlich als Simulation.

## Offene Aufgaben

- **Pegelanzeigen:** die Daten für MAIN OUT 1–2 und LINE OUT 3–4 bis 9–10 dekodieren. Nur MONITORING und beide Kopfhörerausgänge liefern Pegelwerte. Die Schätzung nach der Dämpfung ist nur für PHONES #2 kalibriert.
- **Hardware:** Ethernet über USB-C testen, die ESP32-S3-Firmware entwickeln und die Anordnung von Display, Drehgeber, Tasten und LEDs vor dem Gehäusedruck prüfen.

## Anleitungen auf Französisch

- [Bedienung und Simulation](../../prototype/README.md) · [828 sicher verbinden](../connection.md)
- [Komponentenauswahl](../components.md) · [Entwurf und geplante Tests](../design.md) · [Kalibrierung der Pegelanzeige](../meter-calibration.md)
