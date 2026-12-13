import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODELO_GEMINI = 'gemini-4-hydrogen';
const MODELO_GEMINI_RESPALDO = 'gemini-3.5-flash-lite';

// Cargar el material original tal cual desde disco una sola vez
const RUTA_MATERIAL = path.resolve(__dirname, 'src/data/material.md');
const MATERIAL_MD = fs.readFileSync(RUTA_MATERIAL, 'utf-8');

// Extraer títulos exactos de capítulos (## ...) para que Gemini los referencie con precisión
const TITULOS_CAPITULOS = MATERIAL_MD.split('\n')
  .filter((linea) => linea.startsWith('## ') && !linea.startsWith('### '))
  .map((linea, idx) => ({ index: idx, titulo: linea.slice(3).trim() }));

const INDICE_CAPITULOS_TEXTO = TITULOS_CAPITULOS.map(
  (c) => `${c.index}: ${c.titulo}`
).join('\n');

const GUIA_USO_APP = `
GUÍA DE USO DE LA APLICACIÓN:
- Barra superior fija: contiene "Resumen" (abre el tablero principal del resumen sin arrancar el audio automáticamente), "Cuestionario" (genera un nuevo cuestionario de 6 preguntas), icono de engranaje "Configuración" y el menú del usuario (foto o inicial) con "Cerrar sesión" y "Eliminar mi cuenta". El chat del guía se abre y cierra desde el botón flotante en la esquina inferior derecha, y puede moverse o reducirse con "_".
- Pantalla del resumen y capítulos: muestra la portada, sus datos, "¿Qué hay adentro?", los botones dorados "Escuchar" y "Leer" y la lista compacta de capítulos. Al entrar a cualquier capítulo tienes un selector desplegable para cambiar directamente de capítulo, además del botón "Escuchar" ahí mismo. Cada capítulo se marca completo automáticamente al terminar de escucharlo, y al finalizar todos los capítulos la app pregunta si deseas repetir el cuestionario o volver al inicio.
- Reproductor de audio: lee el material en voz alta frase por frase usando la voz del navegador y guarda tu última posición en tu cuenta. Tiene botones para capítulo anterior, atrasar 10 segundos, reproducir/pausar, adelantar 10 segundos y siguiente capítulo (deshabilitados al inicio y al final), además de selector de capítulo y barra de progreso. También puedes hacer doble clic en cualquier párrafo para escucharlo desde ahí.
- Cuestionario: al entrar presenta 6 preguntas de opción múltiple (4 opciones) basadas en el libro y sin repetir intentos recientes. Al responder marca la correcta en dorado y la incorrecta en negro con una explicación breve. Al final muestra puntaje, récord, promedio e historial con barras. También puedes ir al menú de capítulos con el enlace discreto.
- Configuración (engranaje): permite elegir la voz del navegador (primero las de español, por defecto voz femenina en español de México), ajustar la velocidad de lectura entre 0.75× y 1.5×, y activar o desactivar que el guía lea sus respuestas en voz alta automáticamente. Se guarda en tu cuenta (Firestore) y en el navegador.
- Sesión y cuenta: el acceso está protegido con Google. Desde tu foto o inicial en la barra superior puedes cerrar sesión o elegir "Eliminar mi cuenta" (escribiendo ELIMINAR para borrar cuenta, historial, avance y preferencias de forma definitiva).
`;

function obtenerClienteGemini(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function obtenerStatusErrorGemini(error: unknown): number | null {
  if (!error || typeof error !== 'object') return null;
  const errObj = error as { status?: unknown; code?: unknown; message?: unknown };
  if (typeof errObj.status === 'number') return errObj.status;
  if (typeof errObj.code === 'number') return errObj.code;
  const msg = typeof errObj.message === 'string' ? errObj.message : String(error);
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('"code":429') || msg.includes('429')) {
    return 429;
  }
  if (
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('"code":403')
  ) {
    return 403;
  }
  return null;
}

/**
 * Ejecuta generateContent con el modelo principal (gemini-4-hydrogen) y, si su cuota diaria
 * gratuita se agotó (429), reintenta automáticamente con gemini-3.5-flash-lite.
 */
async function generarConRespaldoModelo(
  ai: GoogleGenAI,
  params: {
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    systemInstruction: string;
    responseMimeType: string;
    responseSchema: NonNullable<
      Parameters<GoogleGenAI['models']['generateContent']>[0]['config']
    >['responseSchema'];
  }
) {
  try {
    return await ai.models.generateContent({
      model: MODELO_GEMINI,
      contents: params.contents,
      config: {
        systemInstruction: params.systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: params.responseMimeType,
        responseSchema: params.responseSchema,
      },
    });
  } catch (error) {
    const status = obtenerStatusErrorGemini(error);
    if (status === 429) {
      return await ai.models.generateContent({
        model: MODELO_GEMINI_RESPALDO,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: params.responseMimeType,
          responseSchema: params.responseSchema,
        },
      });
    }
    throw error;
  }
}

interface PreguntaCruda {
  pregunta: string;
  opciones: string[];
  correcta: number;
  explicacion: string;
  capitulo: string;
}

/**
 * Valida estrictamente la salida estructurada de Gemini para el cuestionario:
 * exactamente 6 preguntas, 4 opciones distintas, índice correcto válido (0-3)
 * y sin duplicados respecto a intentos recientes.
 */
function validarPreguntas(
  crudo: unknown,
  evitarPreguntas: string[]
): PreguntaCruda[] | null {
  if (!Array.isArray(crudo) || crudo.length !== 6) {
    return null;
  }

  const evitarSet = new Set(evitarPreguntas.map((p) => p.trim().toLowerCase()));
  const vistasEnLote = new Set<string>();
  const validas: PreguntaCruda[] = [];

  for (const item of crudo) {
    if (!item || typeof item !== 'object') return null;
    const q = item as Record<string, unknown>;

    const pregunta = typeof q.pregunta === 'string' ? q.pregunta.trim() : '';
    const explicacion = typeof q.explicacion === 'string' ? q.explicacion.trim() : '';
    const capitulo = typeof q.capitulo === 'string' ? q.capitulo.trim() : '';
    const correcta = typeof q.correcta === 'number' ? q.correcta : -1;
    const opciones = Array.isArray(q.opciones)
      ? q.opciones.map((o) => (typeof o === 'string' ? o.trim() : ''))
      : [];

    if (!pregunta || pregunta.length > 300) return null;
    if (!explicacion || explicacion.length > 260) return null;
    if (!capitulo) return null;
    if (!Number.isInteger(correcta) || correcta < 0 || correcta > 3) return null;
    if (opciones.length !== 4 || opciones.some((o) => !o)) return null;

    // Verificar 4 opciones distintas
    const opcionesUnicas = new Set(opciones.map((o) => o.toLowerCase()));
    if (opcionesUnicas.size !== 4) return null;

    // Verificar que no toque temas personales ni referencias excluidas
    const textoCompleto = `${pregunta} ${opciones.join(' ')} ${explicacion}`.toLowerCase();
    const patronExcluido =
      /\b(alicia|gato\s+ris[oó]n|fredy|platzi|fern|jaguar|serratos|sinerg[eé]ticos|regil|gokart|gotcha|team\s+building|berchmarking|benchmarking|okrs?|mi\s+manager|canal\s+de\s+res[uú]menes|mark\s+ma[ns]on|plegaria\s+de\s+la\s+serenidad|eliminar\s+la\s+promesa)\b/i;
    if (patronExcluido.test(textoCompleto)) {
      return null;
    }

    // Verificar que no se repita en el lote ni con intentos recientes
    const clavePregunta = pregunta.toLowerCase();
    if (vistasEnLote.has(clavePregunta) || evitarSet.has(clavePregunta)) {
      return null;
    }
    vistasEnLote.add(clavePregunta);

    validas.push({
      pregunta,
      opciones,
      correcta,
      explicacion,
      capitulo,
    });
  }

  return validas;
}

async function iniciarServidor() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Endpoint 1: Generación de cuestionario de 6 preguntas estructuradas con Gemini
  app.post('/api/quiz', async (req, res) => {
    const ai = obtenerClienteGemini();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY no configurada en el servidor.',
      });
      return;
    }

    const evitarRaw: unknown[] = Array.isArray(req.body?.evitarPreguntas)
      ? req.body.evitarPreguntas
      : [];
    const evitarPreguntas: string[] = evitarRaw
      .filter((x: unknown): x is string => typeof x === 'string' && x.trim().length > 0)
      .slice(0, 30);

    const bloqueNoRepetir =
      evitarPreguntas.length > 0
        ? `\nNO REPITAS ni reformules de manera casi idéntica ninguna de estas preguntas recientes:\n${evitarPreguntas
            .map((p: string, idx: number) => `${idx + 1}. ${p}`)
            .join('\n')}`
        : '';

    const systemInstruction = `Eres un generador experto de cuestionarios de estudio en español de México.
Tu ÚNICA fuente de verdad son los conceptos, principios, citas y ejemplos del libro "Los 7 hábitos de la gente altamente efectiva" de Stephen R. Covey contenidos en el siguiente material.

REGLAS ESTRICTAS:
1. Genera EXACTAMENTE 6 preguntas de opción múltiple.
2. Cada pregunta debe tener EXACTAMENTE 4 opciones distintas y plausibles, con UNA SOLA respuesta correcta (índice "correcta" de 0 a 3).
3. Todo debe estar basado estrictamente en las enseñanzas de Stephen R. Covey presentes en el material; no inventes hechos externos.
4. PROHIBIDO ABSOLUTAMENTE incluir preguntas, ejemplos ni opciones de respuesta relacionados con:
   - Alicia, "Alicia en el país de las maravillas" o el gato risón.
   - Fredy Vega o Platzi.
   - El propósito o misión de vida personal del autor de las notas ni su canal de resúmenes de libros.
   - Anécdotas o experiencias personales del autor de las notas ("Fern el Jaguar Negro", su Manager, OKRs/IA/Benchmarking, la comida en el trabajo, sesiones de Team Building/GoKart/Gotcha, recomendaciones de podcasts como Jorge Serratos/Sinergéticos o Marco Antonio Regil, la plegaria de la serenidad o Mark Manson).
5. Concéntrate exclusivamente en los conceptos de Covey, los 7 hábitos, paradigmas, el ejemplo del metro de Covey, Victor Frankl, círculos de preocupación e influencia, planificación y declaración de ideología, matriz Eisenhower, ganar-ganar, banco emocional, escucha empática, sinergia, David Lilienthal, las 4 dimensiones y afilar el hacha.
6. Varía los capítulos (usa al menos 5 capítulos distintos) y mezcla tipos de pregunta: concepto, ejemplo del libro, cita de Covey y aplicación práctica.
7. La "explicacion" debe ser de UNA sola línea clara y concreta basada en el material.
8. En "capitulo", usa el título exacto de uno de estos capítulos:\n${INDICE_CAPITULOS_TEXTO}
9. Responde exclusivamente en español de México.${bloqueNoRepetir}

MATERIAL DE ESTUDIO:
${MATERIAL_MD}`;

    try {
      const response = await generarConRespaldoModelo(ai, {
        contents:
          'Genera un cuestionario nuevo de 6 preguntas variadas y distintas basadas estrictamente en el material.',
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              pregunta: {
                type: Type.STRING,
                description: 'Enunciado claro de la pregunta basado en el material.',
              },
              opciones: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exactamente 4 opciones distintas de respuesta.',
              },
              correcta: {
                type: Type.INTEGER,
                description: 'Índice de la opción correcta entre 0 y 3.',
              },
              explicacion: {
                type: Type.STRING,
                description: 'Explicación de una sola línea basada en el material.',
              },
              capitulo: {
                type: Type.STRING,
                description: 'Título exacto del capítulo del material.',
              },
            },
            required: ['pregunta', 'opciones', 'correcta', 'explicacion', 'capitulo'],
          },
        },
      });

      const textoJson = (response.text ?? '').trim();
      const parsed = JSON.parse(textoJson);
      const validadas = validarPreguntas(parsed, evitarPreguntas);

      if (!validadas) {
        res.status(502).json({
          error: 'La respuesta del modelo no pasó la validación estricta de 6 preguntas.',
        });
        return;
      }

      res.json({ preguntas: validadas, origen: 'gemini' });
    } catch (error) {
      const status = obtenerStatusErrorGemini(error);
      if (status === 429) {
        res.status(429).json({
          error:
            'Se alcanzó el límite diario gratuito de la API de Gemini. Puedes configurar una clave con facturación en Settings > Secrets o intentarlo más tarde.',
        });
        return;
      }
      if (status === 403) {
        res.status(403).json({
          error:
            'La clave de API de Gemini no tiene permisos válidos. Revísala en Settings > Secrets.',
        });
        return;
      }
      console.error('Error al generar cuestionario con Gemini:', error);
      res.status(502).json({
        error: 'No se pudo generar el cuestionario con Gemini.',
      });
    }
  });

  // Endpoint 2: Chat "Preguntar al guía" con contexto de sesión
  app.post('/api/chat', async (req, res) => {
    const ai = obtenerClienteGemini();
    if (!ai) {
      res.status(503).json({
        error: 'El servicio del guía no está disponible porque falta GEMINI_API_KEY.',
      });
      return;
    }

    const mensaje = typeof req.body?.mensaje === 'string' ? req.body.mensaje.trim() : '';
    if (!mensaje || mensaje.length > 600) {
      res.status(400).json({ error: 'Escribe una pregunta válida de hasta 600 caracteres.' });
      return;
    }

    const historialRaw: unknown[] = Array.isArray(req.body?.historial)
      ? req.body.historial
      : [];
    const historialLimpio: Array<{ rol: 'usuario' | 'guia'; texto: string }> = historialRaw
      .slice(-12)
      .filter(
        (m: unknown): m is { rol: 'usuario' | 'guia'; texto: string } =>
          Boolean(
            m &&
              typeof m === 'object' &&
              ((m as { rol?: unknown }).rol === 'usuario' ||
                (m as { rol?: unknown }).rol === 'guia') &&
              typeof (m as { texto?: unknown }).texto === 'string'
          )
      );

    const systemInstruction = `Eres el guía de estudio de la aplicación "Los 7 hábitos de la gente altamente efectiva".
Responde SIEMPRE en español de México, en 1 o 2 frases concretas, cálidas y directas.

REGLAS OBLIGATORIAS:
1. Bása tus respuestas ÚNICAMENTE en el MATERIAL DE ESTUDIO y la GUÍA DE USO DE LA APLICACIÓN que aparecen abajo.
2. Si el usuario pregunta algo que NO está en el material ni en la guía de la app, dilo con honestidad en UNA sola frase.
3. Puedes explicar de qué trata el libro, qué capítulos hay, qué resume cada capítulo, cómo usar la app (audio, cuestionario, configuración, sesión) y cómo aplicar un hábito en el trabajo, la familia, el estudio o la búsqueda de empleo usando solo las ideas del material.
4. En el campo JSON "capituloIndex": devuelve el número entero del capítulo (0 a ${TITULOS_CAPITULOS.length - 1}) SOLO cuando la respuesta trate principalmente sobre un capítulo específico del libro. Si la pregunta es general sobre todo el libro, la lista de capítulos o el uso de la app, devuelve -1.
5. Cuando menciones o enumeres títulos de capítulos o extractos del material, conserva SIEMPRE los títulos exactos del ÍNDICE DE CAPÍTULOS tal como están escritos en el material de origen, sin cambiarlos ni acortarlos.

ÍNDICE DE CAPÍTULOS:
${INDICE_CAPITULOS_TEXTO}

${GUIA_USO_APP}

MATERIAL DE ESTUDIO:
${MATERIAL_MD}`;

    const contents = [
      ...historialLimpio.map((m: { rol: 'usuario' | 'guia'; texto: string }) => ({
        role: m.rol === 'usuario' ? 'user' : 'model',
        parts: [{ text: m.texto }],
      })),
      {
        role: 'user',
        parts: [{ text: mensaje }],
      },
    ];

    try {
      const response = await generarConRespaldoModelo(ai, {
        contents,
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            respuesta: {
              type: Type.STRING,
              description: 'Respuesta concreta en 1 o 2 frases en español de México.',
            },
            capituloIndex: {
              type: Type.INTEGER,
              description:
                'Índice entero del capítulo relacionado (0 a 10) o -1 si no aplica un capítulo específico.',
            },
          },
          required: ['respuesta', 'capituloIndex'],
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        respuesta?: string;
        capituloIndex?: number;
      };

      const textoRespuesta =
        typeof parsed.respuesta === 'string' && parsed.respuesta.trim()
          ? parsed.respuesta.trim()
          : 'No pude formular una respuesta en este momento; intenta de nuevo.';

      const capIdx =
        typeof parsed.capituloIndex === 'number' &&
        Number.isInteger(parsed.capituloIndex) &&
        parsed.capituloIndex >= 0 &&
        parsed.capituloIndex < TITULOS_CAPITULOS.length
          ? parsed.capituloIndex
          : -1;

      res.json({
        respuesta: textoRespuesta,
        capituloId: capIdx >= 0 ? `capitulo-${capIdx}` : null,
        capituloTitulo: capIdx >= 0 ? TITULOS_CAPITULOS[capIdx].titulo : null,
      });
    } catch (error) {
      const status = obtenerStatusErrorGemini(error);
      if (status === 429) {
        res.status(429).json({
          error:
            'Se alcanzó el límite diario gratuito de la API de Gemini. Puedes configurar una clave con facturación en Settings > Secrets o intentarlo más tarde.',
        });
        return;
      }
      if (status === 403) {
        res.status(403).json({
          error:
            'La clave de API de Gemini no tiene permisos válidos. Revísala en Settings > Secrets.',
        });
        return;
      }
      console.error('Error en el chat del guía con Gemini:', error);
      res.status(502).json({
        error: 'El guía no pudo responder en este momento. Intenta de nuevo en unos segundos.',
      });
    }
  });

  // Montar Vite en desarrollo o servir el bundle de producción desde dist/
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor listo en http://0.0.0.0:${PORT}`);
  });
}

void iniciarServidor();
