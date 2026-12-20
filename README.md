# MOTU 828 — Physical desktop controller

**Languages:** English · [Français](docs/fr/README.md) · [Español](docs/es/README.md) · [Deutsch](docs/de/README.md)

Control the MOTU 828 (2024) with one hand while keeping your eyes on the mix. Try all four layouts in simulation without hardware.

**[Compare the four layouts](https://edikabe.github.io/motu-828-physical-remote/) · [Try Studio D in 3D](https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D)**

<p align="center">
  <a href="https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D">
    <img src="docs/site/3d.webp" width="540" alt="Studio D with a 1.91-inch Waveshare display, central dial and turquoise LED ring">
  </a>
</p>

## Run locally

From the repository root, with Node.js 22 or later and a WebGL 2 browser:

```sh
npm --prefix prototype ci
npm --prefix prototype start
```

Open [the prototype](http://127.0.0.1:8281/prototype/). To control a real 828, start at low volume with headphones off and follow the [first test guide (French)](prototype/README.md#premier-essai-réel).

## How commands travel

```mermaid
flowchart LR
    proto["Local 3D prototype"] <--> node["Node.js relay"]
    node <-->|WebSocket| app["828 Remote<br/>Rust server"]
    box["Planned ESP32-S3 controller"] -. Ethernet over USB-C .-> relay["Planned secure relay"]
    relay -.-> app
    app <--> cue["CueMix 5"] <--> motu["MOTU 828"]
```

[828 Remote](https://github.com/edikabe/motu-828-remote-app) sends commands to CueMix 5 and returns settings and levels to the display. Dotted lines show the planned hardware connection. The online demo runs in simulation only.

## What’s left

- **Stereo meters:** decode MAIN OUT 1–2 and LINE OUT 3–4 through 9–10. Only MONITORING and both headphone outputs report levels. The post-volume estimate is calibrated only for PHONES #2.
- **Hardware:** test Ethernet over USB-C, develop the ESP32-S3 firmware and check the placement of the display, encoder, buttons and LEDs before printing the enclosure.

## Guides in French

- [Controls and simulation](prototype/README.md) · [Connecting the 828 safely](docs/connection.md)
- [Component selection](docs/components.md) · [Design and planned tests](docs/design.md) · [Meter calibration](docs/meter-calibration.md)
