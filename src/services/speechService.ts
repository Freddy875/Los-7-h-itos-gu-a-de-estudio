/**
 * Utilidades de Web Speech API (speechSynthesis) para narración frase por frase
 * y selección inteligente de voces en español (priorizando voz femenina es-MX).
 */

const NOMBRES_VOCES_FEMENINAS_ES = [
  'dalia',
  'sabina',
  'paulina',
  'helena',
  'laura',
  'mónica',
  'monica',
  'sofia',
  'sofía',
  'lucia',
  'lucía',
  'elena',
  'carmen',
  'paloma',
  'marisol',
  'angelica',
  'angélica',
  'ximena',
  'valeria',
  'camila',
  'conchita',
  'penelope',
  'lupe',
  'mia',
  'google español',
  'female',
];

export function soportaVoz(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Ordena las voces disponibles colocando primero las de español (es-MX al inicio)
 * y luego el resto alfabéticamente.
 */
export function ordenarVoces(voces: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  return [...voces].sort((a, b) => {
    const aEs = a.lang.toLowerCase().startsWith('es');
    const bEs = b.lang.toLowerCase().startsWith('es');
    if (aEs && !bEs) return -1;
    if (!aEs && bEs) return 1;

    const aMx = a.lang.toLowerCase() === 'es-mx';
    const bMx = b.lang.toLowerCase() === 'es-mx';
    if (aMx && !bMx) return -1;
    if (!aMx && bMx) return 1;

    return a.name.localeCompare(b.name, 'es');
  });
}

function esVozFemeninaPorNombre(nombre: string): boolean {
  const lower = nombre.toLowerCase();
  return NOMBRES_VOCES_FEMENINAS_ES.some((n) => lower.includes(n));
}

/**
 * Selecciona la voz activa respetando la preferencia del usuario o eligiendo por defecto
 * una voz femenina en español (priorizando es-MX).
 */
export function elegirVozOptima(
  voces: SpeechSynthesisVoice[],
  vozPreferidaNombre?: string
): SpeechSynthesisVoice | null {
  if (voces.length === 0) return null;

  if (vozPreferidaNombre) {
    const exacta = voces.find((v) => v.name === vozPreferidaNombre);
    if (exacta) return exacta;
  }

  const vocesEs = voces.filter((v) => v.lang.toLowerCase().startsWith('es'));
  const vocesMx = vocesEs.filter((v) => v.lang.toLowerCase() === 'es-mx');

  // 1. Voz femenina en es-MX
  const femMx = vocesMx.find((v) => esVozFemeninaPorNombre(v.name));
  if (femMx) return femMx;

  // 2. Cualquier voz femenina en español
  const femEs = vocesEs.find((v) => esVozFemeninaPorNombre(v.name));
  if (femEs) return femEs;

  // 3. Cualquier voz en es-MX
  if (vocesMx.length > 0) return vocesMx[0];

  // 4. Cualquier voz en español
  if (vocesEs.length > 0) return vocesEs[0];

  return voces[0];
}

/**
 * Divide un texto en frases cortas (~180 caracteres máx.) para evitar cortes
 * en motores de speechSynthesis de navegadores.
 */
export function dividirEnFrases(texto: string): string[] {
  const limpio = texto.replace(/\s+/g, ' ').trim();
  if (!limpio) return [];

  const partes = limpio
    .split(/(?<=[.!?;:])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const frases: string[] = [];
  for (const parte of partes) {
    if (parte.length <= 210) {
      frases.push(parte);
    } else {
      // Subdividir frases muy largas por comas para evitar interrupciones
      const sub = parte.split(/(?<=,)\s+/);
      let acum = '';
      for (const s of sub) {
        if ((acum + ' ' + s).trim().length > 200 && acum) {
          frases.push(acum.trim());
          acum = s;
        } else {
          acum = (acum + ' ' + s).trim();
        }
      }
      if (acum.trim()) frases.push(acum.trim());
    }
  }

  return frases;
}

/**
 * Estima la duración en segundos de una frase según la velocidad de lectura
 * (~155 palabras por minuto a 1.0x).
 */
export function estimarSegundosTexto(texto: string, velocidad: number): number {
  const palabras = texto.trim().split(/\s+/).filter(Boolean).length;
  const palabrasPorSegundo = (155 / 60) * Math.max(0.5, velocidad);
  return Math.max(0.8, palabras / palabrasPorSegundo);
}

export function formatearTiempo(segundos: number): string {
  const s = Math.max(0, Math.round(segundos));
  const min = Math.floor(s / 60);
  const seg = s % 60;
  return `${min}:${seg.toString().padStart(2, '0')}`;
}
