# Memoria del Proyecto — Árbol de Recuerdos (Carta de Navidad)

Este documento resume la arquitectura, decisiones de diseño y flujo de trabajo del sitio web **Árbol de Recuerdos**, para conservar el contexto en futuras sesiones.

## Objetivo y estilo visual
- Sitio web interactivo en español con temática navideña cálida y artesanal.
- Escena nocturna invernal aterciopelada (azul medianoche + iluminación cálida dorada) con un **árbol de Navidad 3D** rodeado de regalos, falda de terciopelo rojo con borde dorado, estrella luminosa, guirnalda de perlas doradas y luces centelleantes.
- **Esferas fotográficas 3D**: cada esfera muestra una foto nítida, circular y sin distorsión sobre una lente abombada con bisel dorado y casquillo metálico (sin que la guirnalda cruce sobre las caras).
- Al hacer clic en una esfera se lanza una **ráfaga de copos de nieve cristalinos** (Canvas 2D) antes de abrir una **carta en papel pergamino** con filigranas doradas, sello postal `NAVIDAD 2026`, sello de lacre rojo, foto/video en marco Polaroid con cinta y un mensaje navideño único.

## Estructura de archivos
- `index.html`: estructura semántica, `<script type="importmap">` apuntando a Three.js local, HUD minimalista, galería lateral (`Recuerdos`) y modal de carta.
- `css/styles.css`: estilos del HUD, galería y carta de pergamino; tipografías `Great Vibes`, `Lora`, `Playfair Display` e `Inter` con respaldos locales para uso sin conexión.
- `js/tree3d.js`: escena Three.js (`OrbitControls` + `RoomEnvironment`), árbol de 9 capas esculpidas en verde bosque profundo con escarcha en los bordes inferiores, regalos, guirnaldas, 132 luces, estrella 3D, nieve 3D y 35 esferas fotográficas distribuidas en espiral con relajación anticolisión.
- `js/snowflakes.js`: motor Canvas 2D de copos cristalinos de 6/8 puntas y polvo dorado (`triggerBurst(x, y, intensity)`).
- `js/music.js`: cajita de música procedural opcional con *Noche de Paz* (Web Audio API, sin archivos externos).
- `js/messages.js`: 35 mensajes navideños únicos (los índices 23, 26 y 27 están redactados específicamente para los 3 videos).
- `js/memories-data.js`: manifiesto generado automáticamente con las 35 memorias de `fotos/` (32 fotos + 3 videos).
- `js/app.js`: controlador principal (raycasting/selección, ráfaga de copos, modal de carta, soporte `#carta=N`, navegación con flechas/teclado/swipe y progreso en `localStorage` bajo `arbol-recuerdos-abiertos-v1`).
- `scripts/build-media.py`: genera miniaturas `512×512` (`assets/thumbs/`), imágenes optimizadas máx. `1280px` (`assets/display/`) y copias H.264 compatibles (`assets/videos/`) sin modificar los originales en `fotos/`.
- `vendor/three/`: Three.js `0.170.0` (`three.module.min.js`, `OrbitControls.js`, `RoomEnvironment.js`) vendoreado localmente para funcionar sin internet ni build step.
- `abrir.sh`: levanta `python3 -m http.server 8000` y abre `http://localhost:8000`.

## Detalles importantes ya resueltos
- **Originales intactos**: nunca modificar ni borrar archivos dentro de `fotos/`.
- **Videos HEVC**: 2 de los 3 `.MP4` originales usaban codec `hevc`, por lo que `build-media.py` genera copias `libx264` + `aac` + `yuv420p` con `+faststart` en `assets/videos/`.
- **Encuadre de cámara 3D**: posición inicial desktop `(0.8, 6.2, 20.6)` mirando a `(0, 5.45, 0)` con FOV `42` (ajustado automáticamente en móvil/tablet) para ver completo desde la estrella hasta los regalos.
- **Marco Polaroid**: `.photo-frame` y `.photo-media-box` usan `width: fit-content` para evitar bordes oscuros laterales en fotos verticales.
- **Capa de copos al abrir carta**: al mostrar el modal se agrega `body.letter-open`, bajando `#snow-canvas` a `z-index: 49` para que la nieve caiga detrás del pergamino sin tapar el texto; la ráfaga inicial ocurre sobre el árbol durante ~340 ms antes de mostrar la carta.
- **Cierres de mensajes**: evitar repetir `Feliz Navidad` en `closing`, ya que la firma fija en cursiva ya dice `Feliz Navidad`.

## Comandos útiles
- Ejecutar el sitio localmente: `./abrir.sh` o `python3 -m http.server 8000 --bind 127.0.0.1`
- Regenerar miniaturas/manifiesto tras cambios en `fotos/`: `python3 scripts/build-media.py`
- Validar sintaxis JS: `node --input-type=module --check < js/tree3d.js` y `node --check js/*.js`
