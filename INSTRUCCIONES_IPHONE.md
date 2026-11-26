# 📲 Guía Rápida: Cómo usar e instalar **Metro-ON** en tu iPhone (PWA)

Todos los archivos del prototipo funcional del **Grupo 9 (Metro-ON)** están en esta carpeta `App/`:

- `index.html`: Interfaz móvil optimizada para iPhone (con soporte `apple-mobile-web-app-capable`, `viewport-fit=cover` para el *Notch / Dynamic Island* y barra inferior tipo iOS).
- `manifest.json`: Web App Manifest con íconos, colores de Metro de Santiago y modo `standalone` (pantalla completa sin barras de Safari).
- `sw.js`: Service Worker que almacena los recursos en caché para carga instantánea y soporte offline en andenes.
- `styles.css`: Diseño visual nativo iOS inspirado en la identidad de Metro de Santiago.
- `app.js`: Lógica completa con tu **API Key de Gemini** integrada en el frontend (`gemini-3.8-flash`), persistencia de reportes en el dispositivo (`localStorage`), grabadora de voz con transcripción, evidencia fotográfica **Antes/Después**, panel de validación de Metro y **Chat Metro IA** con dudas preestablecidas y preguntas libres.
- `icons/`: Íconos oficiales de la app (`apple-touch-icon.png` 180×180, `icon-192.png`, `icon-512.png`).

---

## 🚀 Opción 1 (Recomendada para compartir con todo el grupo y testear en 4G/5G): Subir en 10 segundos a Netlify Drop

Para que iOS active el **Service Worker**, el **micrófono** en cualquier red y el acceso directo de **«Agregar a inicio»** desde cualquier lugar (en clases o en terreno):

1. Entra desde tu computador a **[https://app.netlify.com/drop](https://app.netlify.com/drop)** (o Vercel / GitHub Pages).
2. **Arrastra esta carpeta `App` completa** hacia el recuadro de la página.
3. Te entregará un link seguro `https://...netlify.app` al instante.
4. Envíale ese link por WhatsApp a tu grupo o ábrelo en **Safari** en tu iPhone.

## 💻 Opción 2 (En tu casa con el mismo Wi-Fi): Usar el servidor incluido

1. Haz doble clic en `iniciar_servidor_iphone.bat`.
2. Se abrirá una ventana que mostrará la dirección IP de tu computador (ejemplo: `http://192.168.1.45:8080`) y abrirá automáticamente `http://localhost:8080` en tu PC.
3. Abre esa dirección en **Safari** desde tu iPhone (conectado al mismo Wi-Fi).

---

## 📱 Cómo crear el acceso directo en la pantalla de inicio de tu iPhone

1. Con la página abierta en **Safari** en tu iPhone, toca el botón **Compartir** (`⬆️` en la barra inferior).
2. Desliza el menú hacia abajo y toca **«Agregar a inicio»** (*Add to Home Screen* `➕`).
3. Toca **«Agregar»** en la esquina superior derecha.
4. ¡Listo! Verás el ícono rojo y azul de **Metro-ON** en tu pantalla de inicio de iPhone y al abrirlo funcionará a pantalla completa como una app nativa sin haberla descargado de la App Store.

