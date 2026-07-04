# Comm-Link 📡

POC de ComicSansCon: Single Page Application que permite chatear con personajes
ficticios usando **Google Gemini AI**, con la API key protegida detrás de una
Vercel Serverless Function.

> Dirección visual: la app se presenta como una consola de transmisión
> retro-futurista — cada personaje es una "frecuencia" a la que te sintonizas.

## 🎭 Personajes disponibles

Los tres personajes pertenecen a **"Las sombrías aventuras de Billy y Mandy"**,
para mantener consistencia de universo y contraste de personalidades dentro
del mismo show.

| Personaje | Rol en la caricatura | Personalidad |
|---|---|---|
| **Billy** | El niño tonto y feliz | Hiperactivo, despistado, grita de emoción por cualquier cosa, obsesionado con los sándwiches |
| **Mandy** | La niña fría y calculadora | Plana, cortante, despiadadamente lógica, cero paciencia |
| **Puro Hueso** | La Muerte, convertida en niñero | Cansado, sarcástico, acento caribeño, humor negro por perder una apuesta |

Cada uno tiene su propio system prompt definido en [`src/characters.js`](./src/characters.js),
diseñado para mantener respuestas cortas (ideales para chat), personalidad
consistente y sin romper el personaje.

## 🧱 Stack

- **Frontend:** HTML/CSS/JS vanilla (sin framework), routing con la History API.
- **Backend:** Vercel Serverless Function (`/api/chat.js`) como proxy seguro a Gemini.
- **IA:** Google Gemini (`gemini-2.5-flash` por defecto, configurable).
- **Persistencia:** `localStorage` — historial de conversación por personaje.
- **Tests:** Vitest + jsdom (18 tests, mínimo requerido: 4).

## 📁 Estructura

```
comicsanscon-chat/
├── api/
│   └── chat.js          # Serverless Function: proxy seguro a Gemini
├── src/
│   ├── index.html
│   ├── styles.css
│   ├── app.js            # Router SPA (History API) + vistas Home/About
│   ├── chat.js            # Lógica de la vista Chat
│   ├── characters.js      # Datos y system prompts de cada personaje
│   └── utils.js           # Fetching, parseo, localStorage, router (parseRoute)
├── tests/
│   ├── utils.test.js
│   └── characters.test.js
├── vercel.json            # outputDirectory=src + rewrite SPA
├── .env.example
├── .gitignore
├── package.json
└── vitest.config.js
```

> Nota sobre `vercel.json`: como el sitio es estático (sin build step), le
> decimos a Vercel que sirva `src/` como raíz (`outputDirectory`) y que
> cualquier ruta que no sea `/api/*` devuelva `index.html`, para que el
> router del lado del cliente pueda manejar `/chat`, `/about`, etc. — incluso
> al recargar la página o usar los botones back/forward.
> en su estructura la carperta scr se elimino en el transcurso del desarrollo por conflictos y bugs en su redeploy con vercel.

## 🚀 Cómo ejecutar en local

### 1. Requisitos
- Node.js 18+
- Una API key de Gemini: https://aistudio.google.com/app/apikey
- Vercel CLI: `npm install -g vercel`

### 2. Instalar dependencias
```bash
npm install
```

### 3. Configurar variables de entorno
```bash
cp .env.example .env
# Edita .env y pega tu GEMINI_API_KEY real
```

### 4. Ejecutar con Vercel dev (necesario para que /api funcione)
```bash
vercel dev
```
Esto levanta el sitio estático **y** las serverless functions juntas en
`http://localhost:3000`. Abrir un `index.html` directo con doble clic **no**
funcionará, porque `/api/chat` no existiría.

## ✅ Cómo correr los tests

```bash
npm test
```

Esto corre Vitest en modo `run` (una sola pasada). Para modo watch mientras desarrollas:

```bash
npm run test:watch
```

Tests incluidos (18 en total, sobre el mínimo de 4 pedido):
- `parseRoute`: resuelve correctamente `/`, `/home`, `/about`, `/chat/:id` y rutas desconocidas.
- `parseGeminiReply`: extrae texto de una respuesta válida y lanza error si viene vacía.
- `formatTimestamp`: formatea fechas como hora corta.
- `fetchCharacterReply`: mockea `fetch` global para probar el caso exitoso y el de error HTTP, sin red real.
- Historial en `localStorage`: guardar, cargar, borrar por personaje, y detectar si hay historial guardado.
- `characters.js`: valida que haya al menos 3 personajes, con system prompts únicos y no vacíos.

## ☁️ Cómo desplegar a Vercel

1. Sube el repo a GitHub.
2. En [vercel.com](https://vercel.com), **Add New Project** → importa el repo.
3. En **Settings → Environment Variables**, agrega:
   - `GEMINI_API_KEY` = tu API key real
   - `GEMINI_MODEL` = `gemini-2.5-flash` (opcional)
4. Deploy. Vercel detecta `vercel.json` automáticamente (sirve `src/` como raíz y expone `api/chat.js` como función).
5. Verifica en producción:
   - Que `/home`, `/chat`, `/about` carguen y que back/forward del navegador funcionen.
   - Que el chat responda (esto confirma que la serverless function y la env var están bien configuradas).
   - Que recargar la página en `/chat/yoda` no dé 404 (confirma el rewrite de `vercel.json`).

**URL pública:** _(https://spa-one-xi.vercel.app/home)_


## 🔒 Seguridad: por qué la API key nunca está en el frontend

El frontend nunca importa ni conoce `GEMINI_API_KEY`. Todo mensaje pasa por
`fetch('/api/chat', ...)`, que llega a la Serverless Function en `api/chat.js`.
Solo ahí, en el servidor de Vercel, se lee `process.env.GEMINI_API_KEY` y se
llama a Gemini. Si alguien inspecciona el código del navegador o el tráfico de
red del cliente, nunca verá la key — solo verá el request a `/api/chat`.

## 🤖 Registro del uso de IA en el proyecto

Este proyecto fue desarrollado con asistencia de Claude (Anthropic) como
herramienta de aprendizaje y pair-programming, dentro de mi rol de developer
frontend junior en ComicSansCon. Uso concreto:

- **Arquitectura y estructura de archivos:** discutí con la IA cómo separar
  responsabilidades (fetching / transformación / render) siguiendo los
  objetivos del brief, y cómo estructurar el router SPA con History API.
- **Dirección visual:** definí junto con la IA un concepto de diseño propio
  ("consola de transmisión retro-futurista") en vez de usar un layout genérico,
  con paleta, tipografía y un elemento de firma (indicador de señal) pensados
  para el tema del proyecto.
- **System prompts de los personajes:** escribí y refiné con la IA los
  system prompts de Billy, Mandy y Puro Hueso, iterando sobre tono,
  longitud de respuesta y reglas de personalidad de cada uno.
- **Tests:** la IA me ayudó a identificar qué funciones puras convenía
  extraer (como `parseRoute`) para poder testearlas sin depender del DOM
  completo, y a mockear `fetch` y `localStorage` correctamente con Vitest.
- **Revisión de seguridad:** validé con la IA que la API key solo se lea
  dentro de la serverless function y nunca en el bundle del cliente.

