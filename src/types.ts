/**
 * Tipos compartidos de la aplicación de estudio de "Los 7 hábitos de la gente altamente efectiva".
 */

export type TipoIconoHabito =
  | 'libro'
  | 'comillas'
  | 'ojo'
  | 'rayo'
  | 'circulos'
  | 'bandera'
  | 'matriz'
  | 'flechas'
  | 'corazon'
  | 'dialogo'
  | 'sinergia'
  | 'hacha';

export type TipoBloque = 'subtitulo' | 'parrafo' | 'cita' | 'lista-numerada' | 'lista-vinetas';

export interface BloqueMaterial {
  id: string;
  capituloIndex: number;
  tipo: TipoBloque;
  texto?: string;
  items?: string[];
  iconoSubtitulo?: TipoIconoHabito;
}

export interface CapituloMaterial {
  id: string;
  index: number;
  titulo: string;
  icono: TipoIconoHabito;
  iconoSecundario?: TipoIconoHabito;
  bloques: BloqueMaterial[];
  palabras: number;
  tiempoLecturaMin: number;
  tiempoAudioBaseSeg: number;
}

export interface PreguntaCuestionario {
  pregunta: string;
  opciones: [string, string, string, string];
  correcta: number;
  explicacion: string;
  capitulo: string;
}

export interface IntentoCuestionario {
  id: string;
  uid: string;
  puntaje: number;
  total: number;
  origen: 'gemini' | 'respaldo';
  preguntas: string[];
  capitulos: string[];
  fechaMs: number;
}

export interface PreferenciasUsuario {
  vozNombre: string;
  velocidad: number;
  leerGuiaAuto: boolean;
}

export interface PosicionAudio {
  capituloIndex: number;
  segmentoIndex: number;
}

export interface MensajeGuia {
  id: string;
  rol: 'usuario' | 'guia';
  texto: string;
  capituloId?: string | null;
  capituloTitulo?: string | null;
}

export type VistaActiva = 'cuestionario' | 'resultados' | 'resumen';
