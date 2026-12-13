# Los 7 Hábitos — Guía de Estudio

Aplicación web en español (México) para estudiar **"Los 7 hábitos de la gente altamente efectiva"** de Stephen R. Covey a partir de tus notas de lectura originales (`src/data/material.md`), con inicio de sesión con Google, cuestionarios dinámicos de 6 preguntas con Gemini, reproductor de voz frase por frase, configuración persistente y chat **"Preguntar al guía"**.

---

## 1. Requisitos previos

- **Node.js 20+** y **npm**
- Una clave de **Gemini API** (`GEMINI_API_KEY`) para el servidor Express (`server.ts`)
- Un proyecto de **Firebase** (ya viene aprovisionado automáticamente en AI Studio, o puedes conectar el tuyo propio mediante variables `VITE_FIREBASE_*`)

---

## 2. Cómo correrlo en local

1. Instala dependencias:
   ```bash
   npm install
   ```
2. Crea un archivo `.env` a partir de `.env.example` y coloca tu `GEMINI_API_KEY`:
   ```bash
   cp .env.example .env
   ```
3. Inicia el servidor de desarrollo (Express + Vite en el puerto 3000):
   ```bash
   npm run dev
   ```
4. Abre `http://localhost:3000` en tu navegador.

---

## 3. Cómo configurar tu propio proyecto de Firebase

La configuración está centralizada en **`src/firebaseConfig.ts`**. Si defines `VITE_FIREBASE_API_KEY` y `VITE_FIREBASE_PROJECT_ID` en tu `.env`, la app usará automáticamente tu proyecto propio; de lo contrario, usará el proyecto aprovisionado en `firebase-applet-config.json`.

### Paso A: Crear el proyecto y registrar la app web
1. Entra a [Firebase Console](https://console.firebase.google.com/) y haz clic en **Agregar proyecto**.
2. Asigna un nombre al proyecto y completa el asistente.
3. En la pantalla principal del proyecto, haz clic en el icono **Web (`</>`)** para registrar la app y copia los valores de configuración (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).
4. Agrega esos valores en tu archivo `.env` (o en las variables de entorno de tu plataforma de publicación):
   ```env
   VITE_FIREBASE_API_KEY="tu_api_key"
   VITE_FIREBASE_AUTH_DOMAIN="tu-proyecto.firebaseapp.com"
   VITE_FIREBASE_PROJECT_ID="tu-proyecto"
   VITE_FIREBASE_STORAGE_BUCKET="tu-proyecto.firebasestorage.app"
   VITE_FIREBASE_MESSAGING_SENDER_ID="123456789"
   VITE_FIREBASE_APP_ID="1:123456789:web:abcdef"
   VITE_FIREBASE_DATABASE_ID="(default)"
   ```

### Paso B: Habilitar inicio de sesión con Google y dominios autorizados
1. En el menú lateral de Firebase Console ve a **Compilación → Authentication → Comenzar**.
2. En la pestaña **Sign-in method**, selecciona **Google**, actívalo, elige un correo de asistencia y guarda.
3. Ve a la pestaña **Settings → Dominios autorizados** (*Authorized domains*).
4. Haz clic en **Agregar dominio** y añade el dominio exacto donde publiques la aplicación (por ejemplo `tu-app.run.app`, `tu-dominio.com` o `tu-app.web.app`). `localhost` ya viene incluido para pruebas locales.

### Paso C: Crear Cloud Firestore y aplicar las reglas de seguridad
1. En el menú lateral ve a **Compilación → Firestore Database → Crear base de datos**.
2. Elige tu región (por ejemplo `us-central1` o `nam5`) y crea la base en **modo de producción**.
3. En la pestaña **Reglas**, copia y publica el contenido exacto del archivo `firestore.rules` incluido en este repositorio (o despliégalo con Firebase CLI: `firebase deploy --only firestore:rules`).

Las reglas garantizan que cada usuario autenticado con correo verificado solo pueda leer y escribir sus propios documentos en `users/{uid}` y `users/{uid}/intentos/{intentoId}`, con validación estricta de esquema, tipos y marcas de tiempo del servidor. Antes de compartir tu aplicación ampliamente, te recomendamos revisar y auditar las reglas en la consola de Firebase.

---

## 4. Cómo compilar y publicar

1. Verifica tipos y genera el paquete de producción:
   ```bash
   npm run lint
   npm run build
   ```
2. En producción, ejecuta el servidor completo (que sirve `dist/` y los endpoints `/api/quiz` y `/api/chat` manteniendo `GEMINI_API_KEY` solo en el servidor):
   ```bash
   NODE_ENV=production npm start
   ```
3. Si publicas desde **Google AI Studio**, usa el botón de publicación de la plataforma; si publicas en **Cloud Run**, **Render** o **Railway**, configura `GEMINI_API_KEY` como variable secreta del servidor, tus variables `VITE_FIREBASE_*` en tiempo de build y agrega la URL pública final a **Dominios autorizados** en Firebase Authentication.
