# 🧹 Limpia la Casa de Larguiro

Juego web de limpieza **pixel art** hecho con HTML, CSS y JavaScript puro (sin frameworks, sin build y sin dependencias externas). Larguiro ha dado tantas fiestas que su casa es un desastre: friega las siete habitaciones, recoge objetos perdidos, gana monedas y mejora tu equipo para llegar al gran jefe final, **la Mancha Suprema**.

Todo el arte (habitaciones, Larguiro, objetos, iconos y portada) se dibuja en directo sobre `<canvas>` con rectángulos de píxeles. El sonido es chiptune sintetizado con Web Audio API.

| Portada | Una partida |
|---------|-------------|
| ![Portada de Limpia la Casa de Larguiro](assets/screenshot-portada.png) | ![El Gran Caos, la habitación final](assets/screenshot-juego.png) |

## 🎮 Cómo se juega

- **Fregar:** mantén pulsado el botón del ratón (o el dedo en móvil/tablet) y arrastra sobre la suciedad. Cada mancha se va desintegrando por celdas de 8×8 píxeles.
- **Objetos perdidos:** hay 3 por habitación. Brillan y se recogen con un clic/toque; dan **+2 monedas** cada uno.
- **Pista:** botón `PISTA` o tecla `H`. Marca durante unos segundos las zonas con suciedad pendiente. Tiene 6 segundos de recarga.
- **Pausa:** botón de pausa, `Esc` o `P`. Incluye reanudar, reiniciar y salir al mapa.
- **Estrellas:** 3 si terminas dentro del tiempo meta, 2 si tardas menos del 150 % del tiempo meta y 1 si terminas igualmente.
- **Monedas:** se ganan al limpiar (base + estrellas + bonus de primera limpieza + propinas). Repetir una habitación ya limpia da el 50 % de la recompensa base.
- **Guardado:** el progreso, las monedas, las mejoras y el silencio se guardan automáticamente en `localStorage` (`larguiro-save-v1`).

### Habitaciones

| # | Habitación | Suciedad principal |
|---|------------|--------------------|
| 1 | El Salón | Pelusas y migas |
| 2 | La Cocina | Grasa, restos y migas |
| 3 | El Baño | Baba, moho y restos |
| 4 | El Dormitorio | Polvo, pelusilla y migas |
| 5 | El Estudio | Tinta, café y polvo |
| 6 | El Desván | Telarañas, polvo y moho |
| 7 | El Gran Caos | Mezcla de todo + **Mancha Jefe** con barra de vida propia |

### Mejoras (3 niveles cada una)

| Mejora | Efecto |
|-------|--------|
| **Cepillo XL** | Aumenta el radio del cepillo (+3 px por nivel). |
| **Jabón de limón** | Aumenta la potencia de fregado (+28 % por nivel). |
| **Limpia-bot 3000** | Un robot que patrulla y friega solo la suciedad cercana al puntero. |
| **Tarro de propinas** | Multiplica las monedas ganadas al terminar (×1,2 / ×1,4 / ×1,6). |

## 🚀 Cómo ejecutarlo

No necesita instalación ni compilación.

1. Descarga o clona esta carpeta.
2. Abre `index.html` en un navegador moderno (Chrome, Edge, Firefox, Brave, Safari).
3. Si tu navegador bloquea las fuentes locales al abrir con `file://` (Chrome/Brave a veces lo hacen por CORS), sírvelo en local:

```bash
npx serve .
# o
python -m http.server 8000
```

Y entra en `http://localhost:8000`. En GitHub Pages funciona directamente, sin configuración extra.

## 🌐 Publicarlo en GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo `limpia-la-casa-de-larguiro`).
2. Sube **todo el contenido de esta carpeta** a la raíz del repositorio (la rama `main`), de modo que `index.html` quede en la raíz:
   ```bash
   git init
   git add .
   git commit -m "Limpia la Casa de Larguiro"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/limpia-la-casa-de-larguiro.git
   git push -u origin main
   ```
3. En GitHub ve a **Settings → Pages**.
4. En **Build and deployment** elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`. Guarda.
5. En un par de minutos el juego estará en:
   `https://TU-USUARIO.github.io/limpia-la-casa-de-larguiro/`

No hace falta cambiar rutas: todos los recursos (CSS, JS, fuentes, favicon) usan rutas relativas. El archivo `.nojekyll` evita que GitHub Pages procese la carpeta con Jekyll.

## 📁 Estructura del proyecto

```text
limpia-la-casa-de-larguiro/
├── index.html                 Estructura de portada, mapa, partida y modales
├── css/
│   └── styles.css             Estilos pixel art, animaciones y responsive
├── js/
│   ├── levels.js              Niveles, tipos de suciedad, objetos y mejoras
│   ├── audio.js               Música chiptune y efectos con Web Audio API
│   ├── art.js                 Habitaciones dibujadas píxel a píxel
│   ├── sprites.js             Larguiro, objetos, robot, iconos y portada
│   ├── game.js                Motor: generación, fregado, robot, pistas, guardado
│   └── app.js                 Pantallas, tienda, modales y eventos de interfaz
├── assets/
│   ├── favicon.svg
│   ├── screenshot-portada.png Captura usada en este README
│   ├── screenshot-juego.png   Captura de la habitación final
│   └── fonts/                 Press Start 2P y Pixelify Sans (OFL) + licencias
├── .nojekyll
└── README.md
```

## 🛠️ Detalles técnicos

- **Resolución interna:** 480×270 px, escalada con `image-rendering: pixelated` para que todos los píxeles queden nítidos.
- **Suciedad:** cada habitación se genera de forma determinista con un RNG sembrado; las manchas se agrupan en blobs orgánicos de celdas de 8×8. La capa de suciedad se pinta en un canvas aparte y se limpia por celdas.
- **Fregado:** el daño por celda depende de la potencia del cepillo, la distancia al centro del cepillo y el tiempo de contacto. El movimiento del puntero se interpola para que no se escapen los arrastres rápidos.
- **Limpia-bot:** elige objetivos cercanos al puntero (evitando gastar tiempo en la mancha jefe mientras haya suciedad normal), viaja hasta ellos y aplica daño continuo.
- **Accesibilidad:** navegación con teclado, foco visible, etiquetas ARIA en controles, texto alternativo en canvas y respeto por `prefers-reduced-motion`.
- **Responsive:** diseño adaptado a escritorio, tablet y móvil; el área de juego usa Pointer Events y `touch-action: none` para que el dedo friegue sin desplazar la página.
- **Fuentes locales:** Press Start 2P y Pixelify Sans se cargan desde `assets/fonts/` (WOFF2, licencia SIL OFL 1.1), sin depender de Google Fonts ni de la red. Por eso se recomienda servirlas por HTTP/HTTPS (GitHub Pages o un servidor local) y no siempre funciona abriendo el archivo con `file://`.

## ⚠️ Notas

- Borrar los datos del sitio en el navegador (o pulsar **Borrar mi partida** en «Cómo jugar») reinicia el progreso.
- Las fuentes incluidas se distribuyen bajo SIL Open Font License 1.1; las licencias están en `assets/fonts/`.
- No se usa ninguna imagen, sonido ni librería externa en tiempo de ejecución.
