import React, { useMemo, useState } from 'react';
import {
  AlignLeft,
  Check,
  ChevronRight,
  Clock,
  Headphones,
  List,
  Zap,
} from 'lucide-react';
import { MATERIAL_COMPLETO, textoLegibleDeBloque } from '../data/parseMaterial';
import portadaSvgUrl from '../assets/portada.svg';

interface ChapterMenuViewProps {
  capitulosCompletados: string[];
  velocidadAudio: number;
  onAbrirCapitulo: (capituloIndex: number) => void;
  onEscucharResumen: () => void;
  onLeerResumen: () => void;
}

/**
 * Pantalla principal del resumen:
 * - Portada SVG oficial, etiqueta RESUMEN, título, autor y fila de datos.
 * - Sección "¿Qué hay adentro?" con el Extracto verbatim recortado a 4 líneas y "Ver más".
 * - Dos botones únicos (Escuchar y Leer) fijos abajo en celular y bajo los datos en escritorio.
 * - Lista compacta de capítulos en una sola columna dentro de una caja morada con borde bronce.
 */
export const ChapterMenuView: React.FC<ChapterMenuViewProps> = ({
  capitulosCompletados,
  velocidadAudio,
  onAbrirCapitulo,
  onEscucharResumen,
  onLeerResumen,
}) => {
  const [extractoExpandido, setExtractoExpandido] = useState(false);

  const totalCapitulos = MATERIAL_COMPLETO.capitulos.length;
  const completadosSet = useMemo(() => new Set(capitulosCompletados), [capitulosCompletados]);

  // Duración total estimada del audio en minutos según la velocidad configurada
  const minutosAudioTotales = useMemo(() => {
    const vel = Math.max(0.75, velocidadAudio);
    const totalSeg = MATERIAL_COMPLETO.capitulos.reduce(
      (acum, cap) => acum + cap.tiempoAudioBaseSeg / vel,
      0
    );
    return Math.max(1, Math.round(totalSeg / 60));
  }, [velocidadAudio]);

  // Texto exacto, palabra por palabra, del capítulo Extracto
  const textoExtracto = useMemo(() => {
    const extractoCap =
      MATERIAL_COMPLETO.capitulos.find((c) => c.titulo.toLowerCase().includes('extracto')) ??
      MATERIAL_COMPLETO.capitulos[0];
    if (!extractoCap) return '';
    return extractoCap.bloques
      .map(textoLegibleDeBloque)
      .filter(Boolean)
      .join(' ');
  }, []);

  const botonesAccion = (
    <div className="grid grid-cols-2 gap-3.5 w-full">
      <button
        type="button"
        onClick={onEscucharResumen}
        className="min-h-[56px] px-4 rounded-[15px] bg-[#d4af37] hover:bg-[#e6c85c] active:scale-[0.99] text-[#3b2147] text-base font-extrabold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow-[0_8px_20px_rgba(24,10,36,0.3)]"
      >
        <Headphones size={20} strokeWidth={2.1} aria-hidden="true" />
        <span>Escuchar</span>
      </button>

      <button
        type="button"
        onClick={onLeerResumen}
        className="min-h-[56px] px-4 rounded-[15px] bg-[#d4af37] hover:bg-[#e6c85c] active:scale-[0.99] text-[#3b2147] text-base font-extrabold inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer shadow-[0_8px_20px_rgba(24,10,36,0.3)]"
      >
        <AlignLeft size={20} strokeWidth={2.1} aria-hidden="true" />
        <span>Leer</span>
      </button>
    </div>
  );

  return (
    <>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-7 sm:pt-10 pb-28 lg:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,420px)_1fr] gap-8 lg:gap-10 items-start">
          {/* Columna izquierda (arriba en celular): portada, metadatos, "¿Qué hay adentro?" y botones en escritorio */}
          <div className="space-y-7">
            <section className="flex flex-col items-center text-center space-y-4">
              {/* Portada SVG oficial sin modificar, esquinas redondeadas y sombra dorada suave */}
              <div className="w-44 sm:w-52 overflow-hidden rounded-[15px] shadow-[0_14px_34px_rgba(212,175,55,0.28)]">
                <img
                  src={portadaSvgUrl}
                  alt="Portada de Los 7 hábitos de la gente altamente efectiva de Stephen R. Covey"
                  className="w-full h-auto block"
                />
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#b08d57]">
                  RESUMEN
                </p>

                <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                  Los 7 hábitos de la gente altamente efectiva
                </h1>

                <p className="text-sm sm:text-base font-semibold text-white/85 pt-0.5">
                  Stephen R. Covey
                </p>
              </div>

              {/* Fila de datos con iconos de línea en dorado */}
              <div
                aria-label="Datos del resumen"
                className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1 text-sm font-semibold text-white/95 tabular-nums"
              >
                <span className="inline-flex items-center gap-1.5">
                  <List size={17} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
                  <span>{totalCapitulos} capítulos</span>
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Clock size={17} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
                  <span>{minutosAudioTotales} min</span>
                </span>

                <span className="inline-flex items-center gap-1.5">
                  <Zap size={17} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
                  <span>7 hábitos</span>
                </span>
              </div>
            </section>

            {/* Sección "¿Qué hay adentro?" con el Extracto verbatim */}
            <section
              aria-labelledby="que-hay-adentro-titulo"
              className="bg-[#5f2d79] border-2 border-[#b08d57] rounded-[15px] p-5 space-y-2.5 text-left"
            >
              <h2
                id="que-hay-adentro-titulo"
                className="text-base font-extrabold text-[#d4af37] tracking-tight"
              >
                ¿Qué hay adentro?
              </h2>

              <p
                className={`text-sm sm:text-[15px] text-white/95 leading-relaxed ${
                  extractoExpandido ? '' : 'line-clamp-4'
                }`}
              >
                {textoExtracto}
              </p>

              <button
                type="button"
                onClick={() => setExtractoExpandido((prev) => !prev)}
                aria-expanded={extractoExpandido}
                className="inline-flex items-center text-sm font-bold text-[#d4af37] hover:text-[#e6c85c] underline underline-offset-4 cursor-pointer py-1 transition-colors"
              >
                {extractoExpandido ? 'Ver menos' : 'Ver más'}
              </button>
            </section>

            {/* En escritorio, los dos botones van debajo de los datos */}
            <div className="hidden lg:block">{botonesAccion}</div>
          </div>

          {/* Columna derecha (debajo en celular): lista compacta de capítulos en una sola columna */}
          <section aria-labelledby="capitulos-lista-titulo" className="space-y-3">
            <h2
              id="capitulos-lista-titulo"
              className="text-lg font-extrabold text-[#d4af37] tracking-tight"
            >
              Capítulos
            </h2>

            <div className="bg-[#5f2d79] border-2 border-[#b08d57] rounded-[15px] overflow-hidden divide-y divide-[#b08d57]/55">
              {MATERIAL_COMPLETO.capitulos.map((cap) => {
                const completado = completadosSet.has(cap.id);
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => onAbrirCapitulo(cap.index)}
                    aria-label={`Abrir capítulo ${cap.index + 1}: ${cap.titulo}${
                      completado ? ' (completado)' : ''
                    }`}
                    className="w-full min-h-[64px] px-4 sm:px-5 py-3 flex items-center gap-4 text-left hover:bg-[#6d368a] focus-visible:bg-[#6d368a] transition-colors cursor-pointer group"
                  >
                    <span className="text-xl sm:text-2xl font-extrabold text-[#d4af37] tabular-nums w-8 text-left shrink-0 leading-none">
                      {cap.index + 1}
                    </span>

                    <span className="flex-1 min-w-0 text-sm sm:text-[15px] font-semibold text-white leading-snug line-clamp-2">
                      {cap.titulo}
                    </span>

                    <span className="inline-flex items-center gap-2 shrink-0">
                      {completado && (
                        <Check
                          size={18}
                          strokeWidth={2.5}
                          className="text-[#d4af37]"
                          aria-label="Completado"
                        />
                      )}
                      <ChevronRight
                        size={20}
                        strokeWidth={2}
                        className="text-[#b08d57] group-hover:text-[#d4af37] group-focus-visible:text-[#d4af37] transition-colors"
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </main>

      {/* En celular, los dos botones permanecen fijos abajo respetando el área segura */}
      <div className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-[#382044]/95 backdrop-blur-sm border-t-2 border-[#b08d57] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="max-w-xl mx-auto">{botonesAccion}</div>
      </div>
    </>
  );
};
