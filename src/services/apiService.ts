import { seleccionarPreguntasRespaldo } from '../data/fallbackQuiz';
import type { MensajeGuia, PreguntaCuestionario } from '../types';

/**
 * Mezcla aleatoriamente el orden de las 4 opciones de una pregunta
 * manteniendo sincronizado el índice de la respuesta correcta.
 */
export function mezclarOpcionesPregunta(pregunta: PreguntaCuestionario): PreguntaCuestionario {
  const pares = pregunta.opciones.map((texto, idx) => ({
    texto,
    esCorrecta: idx === pregunta.correcta,
  }));

  for (let i = pares.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pares[i], pares[j]] = [pares[j], pares[i]];
  }

  const nuevoCorrecta = pares.findIndex((p) => p.esCorrecta);
  return {
    ...pregunta,
    opciones: [pares[0].texto, pares[1].texto, pares[2].texto, pares[3].texto],
    correcta: nuevoCorrecta >= 0 ? nuevoCorrecta : 0,
  };
}

/**
 * Solicita 6 preguntas nuevas al backend de Gemini. Si falla la red, el servidor
 * o la validación, recurre automáticamente al banco de respaldo local de 24 preguntas.
 */
export async function generarCuestionario(evitarPreguntas: string[]): Promise<{
  preguntas: PreguntaCuestionario[];
  origen: 'gemini' | 'respaldo';
}> {
  try {
    const resp = await fetch('/api/quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ evitarPreguntas: evitarPreguntas.slice(0, 30) }),
    });

    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }

    const data = (await resp.json()) as {
      preguntas?: PreguntaCuestionario[];
      origen?: 'gemini';
    };

    if (!Array.isArray(data.preguntas) || data.preguntas.length !== 6) {
      throw new Error('Formato de cuestionario inválido');
    }

    // Validación extra en cliente antes de presentar al usuario
    const validas = data.preguntas.every(
      (q) =>
        typeof q.pregunta === 'string' &&
        q.pregunta.trim().length > 0 &&
        Array.isArray(q.opciones) &&
        q.opciones.length === 4 &&
        new Set(q.opciones.map((o) => o.trim().toLowerCase())).size === 4 &&
        Number.isInteger(q.correcta) &&
        q.correcta >= 0 &&
        q.correcta <= 3 &&
        typeof q.explicacion === 'string' &&
        typeof q.capitulo === 'string'
    );

    if (!validas) {
      throw new Error('Preguntas no pasaron la validación de cliente');
    }

    return {
      preguntas: data.preguntas.map(mezclarOpcionesPregunta),
      origen: 'gemini',
    };
  } catch {
    const respaldo = seleccionarPreguntasRespaldo(evitarPreguntas);
    return {
      preguntas: respaldo.map(mezclarOpcionesPregunta),
      origen: 'respaldo',
    };
  }
}

/**
 * Envía una pregunta al guía de estudio (Gemini) manteniendo el historial de la sesión.
 */
export async function preguntarAlGuia(
  mensaje: string,
  historial: MensajeGuia[]
): Promise<{
  respuesta: string;
  capituloId: string | null;
  capituloTitulo: string | null;
}> {
  const resp = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mensaje,
      historial: historial.map((m) => ({ rol: m.rol, texto: m.texto })),
    }),
  });

  if (!resp.ok) {
    let detalle = 'No se pudo conectar con el guía en este momento.';
    try {
      const errJson = (await resp.json()) as { error?: string };
      if (errJson.error) detalle = errJson.error;
    } catch {
      // mantener mensaje por defecto
    }
    throw new Error(detalle);
  }

  return (await resp.json()) as {
    respuesta: string;
    capituloId: string | null;
    capituloTitulo: string | null;
  };
}
