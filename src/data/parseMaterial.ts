import materialCrudo from './material.md?raw';
import type { BloqueMaterial, CapituloMaterial, TipoIconoHabito } from '../types';

/**
 * Asigna el icono de línea dorado que corresponde a cada capítulo del material,
 * respetando exactamente el catálogo visual del diseño.
 */
function asignarIconosCapitulo(titulo: string): {
  icono: TipoIconoHabito;
  iconoSecundario?: TipoIconoHabito;
} {
  const t = titulo.toLowerCase();

  if (t.includes('extracto')) {
    return { icono: 'libro' };
  }
  if (t.includes('secreto del éxito')) {
    return { icono: 'comillas' };
  }
  if (t.includes('paradigmas')) {
    return { icono: 'ojo' };
  }
  if (t.includes('proactiva')) {
    return { icono: 'rayo', iconoSecundario: 'circulos' };
  }
  if (t.includes('imágenes mentales')) {
    return { icono: 'bandera' };
  }
  if (t.includes('prioridades')) {
    return { icono: 'matriz', iconoSecundario: 'flechas' };
  }
  if (t.includes('cuentas bancarias emocionales')) {
    return { icono: 'corazon', iconoSecundario: 'dialogo' };
  }
  if (t.includes('sinergia')) {
    return { icono: 'sinergia' };
  }
  if (t.includes('física, espiritual')) {
    return { icono: 'hacha' };
  }
  if (t.includes('conclusión')) {
    return { icono: 'libro' };
  }
  if (t.includes('prueba esto')) {
    return { icono: 'dialogo' };
  }

  return { icono: 'libro' };
}

/**
 * Analiza src/data/material.md sin alterar, corregir ni reordenar una sola palabra.
 * Cada encabezado `##` forma un capítulo, `###` una subsección y `>` una cita.
 */
export function parsearMaterial(markdown: string = materialCrudo): {
  tituloLibro: string;
  capitulos: CapituloMaterial[];
} {
  const lineas = markdown.replace(/\r\n/g, '\n').split('\n');
  let tituloLibro = 'Los 7 hábitos de la gente altamente efectiva';
  const capitulos: CapituloMaterial[] = [];

  let capituloActual: CapituloMaterial | null = null;
  let bloqueContador = 0;
  let i = 0;

  while (i < lineas.length) {
    const linea = lineas[i];
    const recortada = linea.trim();

    if (!recortada) {
      i += 1;
      continue;
    }

    // Título principal del libro (# ...)
    if (recortada.startsWith('# ') && !recortada.startsWith('## ')) {
      tituloLibro = recortada.slice(2);
      i += 1;
      continue;
    }

    // Nuevo capítulo (## ...)
    if (recortada.startsWith('## ') && !recortada.startsWith('### ')) {
      const titulo = recortada.slice(3);
      const index = capitulos.length;
      const { icono, iconoSecundario } = asignarIconosCapitulo(titulo);
      capituloActual = {
        id: `capitulo-${index}`,
        index,
        titulo,
        icono,
        iconoSecundario,
        bloques: [],
        palabras: 0,
        tiempoLecturaMin: 1,
        tiempoAudioBaseSeg: 30,
      };
      capitulos.push(capituloActual);
      bloqueContador = 0;
      i += 1;
      continue;
    }

    if (!capituloActual) {
      i += 1;
      continue;
    }

    // Subsección (### ...)
    if (recortada.startsWith('### ')) {
      const texto = recortada.slice(4);
      const bloque: BloqueMaterial = {
        id: `${capituloActual.id}-b-${bloqueContador++}`,
        capituloIndex: capituloActual.index,
        tipo: 'subtitulo',
        texto,
        iconoSubtitulo: texto.toLowerCase().includes('ganar') ? 'flechas' : undefined,
      };
      capituloActual.bloques.push(bloque);
      i += 1;
      continue;
    }

    // Cita (> ...)
    if (recortada.startsWith('> ')) {
      const lineasCita: string[] = [];
      while (i < lineas.length && lineas[i].trim().startsWith('> ')) {
        lineasCita.push(lineas[i].trim().slice(2));
        i += 1;
      }
      capituloActual.bloques.push({
        id: `${capituloActual.id}-b-${bloqueContador++}`,
        capituloIndex: capituloActual.index,
        tipo: 'cita',
        texto: lineasCita.join(' '),
      });
      continue;
    }

    // Lista numerada (1. ...)
    if (/^\d+\.\s+/.test(recortada)) {
      const items: string[] = [];
      while (i < lineas.length && /^\d+\.\s+/.test(lineas[i].trim())) {
        items.push(lineas[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      capituloActual.bloques.push({
        id: `${capituloActual.id}-b-${bloqueContador++}`,
        capituloIndex: capituloActual.index,
        tipo: 'lista-numerada',
        items,
      });
      continue;
    }

    // Lista de viñetas (- ...)
    if (recortada.startsWith('- ')) {
      const items: string[] = [];
      while (i < lineas.length && lineas[i].trim().startsWith('- ')) {
        items.push(lineas[i].trim().slice(2));
        i += 1;
      }
      capituloActual.bloques.push({
        id: `${capituloActual.id}-b-${bloqueContador++}`,
        capituloIndex: capituloActual.index,
        tipo: 'lista-vinetas',
        items,
      });
      continue;
    }

    // Párrafo normal (tal cual, sin modificar ortografía ni texto)
    capituloActual.bloques.push({
      id: `${capituloActual.id}-b-${bloqueContador++}`,
      capituloIndex: capituloActual.index,
      tipo: 'parrafo',
      texto: recortada,
    });
    i += 1;
  }

  // Calcular palabras y tiempos estimados de lectura (~200 ppm) y audio (~155 ppm a 1.0x)
  for (const cap of capitulos) {
    const textoTotal = [cap.titulo, ...cap.bloques.map(textoLegibleDeBloque)].join(' ');
    const palabras = textoTotal.trim().split(/\s+/).filter(Boolean).length;
    cap.palabras = palabras;
    cap.tiempoLecturaMin = Math.max(1, Math.ceil(palabras / 200));
    cap.tiempoAudioBaseSeg = Math.max(15, Math.round((palabras / 155) * 60));
  }

  return { tituloLibro, capitulos };
}

export const MATERIAL_COMPLETO = parsearMaterial(materialCrudo);
export const TEXTO_MATERIAL_CRUDO = materialCrudo;

/**
 * Convierte un bloque en texto plano para lectura en voz alta sin modificar el contenido.
 */
export function textoLegibleDeBloque(bloque: BloqueMaterial): string {
  if (bloque.texto) return bloque.texto;
  if (bloque.items && bloque.items.length > 0) {
    if (bloque.tipo === 'lista-numerada') {
      return bloque.items.map((item, idx) => `${idx + 1}. ${item}`).join('. ');
    }
    return bloque.items.join('. ');
  }
  return '';
}
