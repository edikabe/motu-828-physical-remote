# MOTU 828 — Controlador físico de sobremesa

**Idiomas:** [English](../../README.md) · [Français](../fr/README.md) · Español · [Deutsch](../de/README.md)

Controla la MOTU 828 (2024) con una mano sin perder de vista la mezcla. Prueba los cuatro diseños en simulación sin necesidad de conectar la interfaz.

**[Comparar los cuatro diseños](https://edikabe.github.io/motu-828-physical-remote/) · [Probar Studio D en 3D](https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D)**

<p align="center">
  <a href="https://edikabe.github.io/motu-828-physical-remote/prototype/?variant=D">
    <img src="../site/3d.webp" width="540" alt="Studio D con pantalla Waveshare de 1,91 pulgadas, mando central y anillo de LED turquesa">
  </a>
</p>

## Probar en local

Desde la raíz del repositorio, con Node.js 22 o posterior y un navegador compatible con WebGL 2:

```sh
npm --prefix prototype ci
npm --prefix prototype start
```

Abre [el prototipo](http://127.0.0.1:8281/prototype/). Para controlar la 828 real, empieza a bajo volumen y sin los auriculares puestos. Sigue la [guía de la primera prueba (en francés)](../../prototype/README.md#premier-essai-réel).

## Recorrido de una orden

```mermaid
flowchart LR
    proto["Prototipo 3D local"] <--> node["Intermediario Node.js"]
    node <-->|WebSocket| app["828 Remote<br/>Servidor Rust"]
    box["Futuro controlador ESP32-S3"] -. Ethernet por USB-C .-> relay["Intermediario seguro previsto"]
    relay -.-> app
    app <--> cue["CueMix 5"] <--> motu["MOTU 828"]
```

[828 Remote](https://github.com/edikabe/motu-828-remote-app) envía las órdenes a CueMix 5 y devuelve los ajustes y los niveles a la pantalla. Las líneas discontinuas indican la conexión prevista para el dispositivo físico. La demo en línea solo funciona en simulación.

## Tareas pendientes

- **Vúmetros:** decodificar MAIN OUT 1–2 y las parejas LINE OUT de 3–4 a 9–10. Solo MONITORING y ambas salidas de auriculares proporcionan niveles. La estimación tras la atenuación solo se ha calibrado en PHONES #2.
- **Dispositivo:** probar Ethernet por USB-C, desarrollar el firmware del ESP32-S3 y comprobar la posición de la pantalla, el codificador, los botones y los LED antes de imprimir la carcasa.

## Guías en francés

- [Controles y simulación](../../prototype/README.md) · [Conexión segura a la 828](../connection.md)
- [Selección de componentes](../components.md) · [Diseño y pruebas pendientes](../design.md) · [Calibración del vúmetro](../meter-calibration.md)
