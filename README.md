# 🎄 Árbol de Recuerdos — Carta de Navidad

Sitio web interactivo con temática navideña que muestra un **árbol de Navidad en 3D** con esferas fotográficas creadas a partir de los archivos de la carpeta `fotos/`. Al hacer clic en cualquier esfera se dispara una **animación de copos de nieve cristalinos** y se abre una **carta en papel pergamino** con la fotografía (o video) y un mensaje navideño especial.

## Cómo abrir el sitio

Como el sitio usa módulos 3D (WebGL / Three.js), conviene abrirlo con un pequeño servidor local (en lugar de abrir `index.html` con doble clic):

### Opción rápida (Terminal)
```bash
./abrir.sh
```
O manualmente:
```bash
python3 -m http.server 8000
```
Luego abre **http://localhost:8000** en tu navegador.

## Qué incluye
- **Árbol de Navidad 3D** interactivo (arrastrar para girar, rueda o pellizco para acercar).
- **35 esferas fotográficas** con todos los recuerdos de `fotos/` (32 fotografías + 3 videos en formato compatible H.264). Los archivos originales en `fotos/` no fueron modificados.
- **Animación de copos de nieve** al abrir o cambiar de carta.
- **Carta navideña** con fondo de pergamino, sello de lacre rojo, sello postal, marco Polaroid, flechas `←` / `→` (o deslizar en móvil) y tecla `Esc` para cerrar.
- **Galería rápida** ("Recuerdos") y contador de cartas abiertas guardado localmente en el navegador.
- **Cajita de música navideña** opcional ("Noche de Paz" sintetizada en el navegador, sin archivos externos).

## Personalizar los mensajes
Puedes editar los textos navideños en `js/messages.js` (cada entrada corresponde a una esfera en orden).

## Si agregas o cambias fotos en `fotos/`
Ejecuta:
```bash
python3 scripts/build-media.py
```
para generar automáticamente las miniaturas optimizadas en `assets/` y actualizar `js/memories-data.js`.
