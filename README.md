# FiguScan

Escáner web de figuritas Panini **FIFA World Cup 2026**. Apuntás la cámara
al dorso, el OCR (OpenAI Vision) lee el código del país y el número, y la
app te dice si esa figurita te falta o si ya la tenés.

> 100 % cliente. No hay backend ni base de datos. Cada usuario pone su
> propia OpenAI API key y su propia lista de faltantes — todo vive en su
> `localStorage`.

by RM de [LTM Software](https://ltmsoftware.com)

---

## Demo

1. Abrí la app, tocá **Ajustes / OpenAI** y pegá tu `sk-...`.
2. Pegá tu lista de faltantes (exportada de _Figuritas App_) y guardala.
3. **Encender cámara** y apuntá al dorso de la figurita.
4. El overlay grande te dice:
   - **Nola** (verde): está en tu lista, te sirve.
   - **Late** (rojo): código válido pero no la necesitás.
   - **ESCANEANDO** (gris): aún sin lectura estable.

Para evitar falsos positivos, exige ver el mismo `CODIGO-NUMERO` al menos
2 veces seguidas antes de decidir.

## Características

- 📷 Cámara en vivo con recuadro guía centrado.
- 🤖 OCR vía OpenAI (`gpt-4.1-mini` por defecto, `gpt-4.1` opcional).
- 📝 Parser de la lista exportada de _Figuritas App_ (ignora encabezados,
  emojis, URLs).
- 💾 Lista, historial, foto de muestra y API key persisten en `localStorage`.
- 📱 Mobile-first, dark theme, listo para usar desde el celular.
- 🔒 La API key nunca toca un servidor — viaja directo desde tu navegador
  a `api.openai.com`.

## Stack

- [Vite](https://vitejs.dev/) + React 18 + TypeScript
- `getUserMedia` para la cámara, `<canvas>` oculto para capturar frames
- OpenAI Chat Completions con `image_url` y `response_format: json_object`

## Correrlo en local

Requisitos: Node 18+.

```bash
git clone https://github.com/<usuario>/figu-scan.git
cd figu-scan
npm install
npm run dev
```

Abrí http://localhost:5173 y pegá tu key en **Ajustes / OpenAI**.

### Probarlo desde el celular

Los navegadores móviles exigen HTTPS para acceder a la cámara. Arrancá
el dev server en HTTPS self-signed:

```bash
VITE_HTTPS=1 npm run dev
```

Y entrá desde el celular a `https://<tu-ip-local>:5173/` (Vite imprime la
IP de tu LAN al arrancar). Tenés que aceptar la advertencia del cert.

> Si tu OS bloquea conexiones entrantes, permitilas en el firewall.

## Deploy

La app es una **SPA estática** — cualquier hosting de archivos sirve.

### Vercel (recomendado, 2 minutos)

```bash
npm i -g vercel
vercel        # primera vez
vercel --prod # publicar
```

O por web: [vercel.com/new](https://vercel.com/new) → importá el repo →
Vercel detecta Vite automáticamente. **No agregues variables de entorno**:
el código no las lee.

### Coolify

- Build: `npm install && npm run build`
- Publish directory: `dist`
- Runtime: Static (Nginx)
- Sin variables de entorno.

### Cualquier otro static host

```bash
npm run build
# subí el contenido de dist/ a Netlify, Cloudflare Pages, GitHub Pages, etc.
```

## Privacidad

- La OpenAI API key vive en tu navegador (`localStorage`) y viaja a OpenAI
  por HTTPS. No la mandamos a ningún server intermedio.
- Tu lista de figuritas también queda en `localStorage`.
- No hay analytics ni telemetría.

Importante: como la key viaja desde el navegador, **cualquiera con acceso
a tu dispositivo o que esnife tu tráfico HTTPS local podría capturarla**.
Para un uso pesado o público conviene poner un proxy con rate limiting
del lado del server.

## Estructura

```
src/
├── App.tsx                 # orquestador (cámara, scan loop, estado)
├── components/
│   ├── CameraView.tsx      # video + overlay + recuadro guía
│   ├── ListLoader.tsx      # textarea + parser + persistencia
│   ├── History.tsx         # últimos escaneos
│   └── SettingsPanel.tsx   # API key + modelo + intervalo + muestra
├── utils/
│   ├── capture.ts          # recorta frame del centro a JPEG
│   ├── ocr.ts              # llamada a OpenAI + logging
│   ├── parseList.ts        # parser de la lista de Figuritas App
│   └── storage.ts          # wrappers de localStorage
└── styles.css              # dark theme, mobile-first
```

## Licencia

[MIT](./LICENSE) — by RM de [LTM Software](https://ltmsoftware.com), 2026.
