import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Check,
  Volume2,
  Headphones,
  Pause,
} from 'lucide-react';
import { MATERIAL_COMPLETO } from '../data/parseMaterial';
import { HabitIcon } from './HabitIcons';

interface ChapterReaderViewProps {
  capituloIndex: number;
  completado: boolean;
  reproductorAbierto: boolean;
  estaEscuchandoEsteCapitulo: boolean;
  bloqueActivoId: string | null;
  onVolverAlResumen: () => void;
  onCambiarCapitulo: (nuevoIndex: number) => void;
  onEscucharCapitulo: (capituloIndex: number) => void;
  onDobleClicBloque: (capituloIndex: number, bloqueId: string) => void;
  onAlternarCompletado: (capituloId: string) => void;
  onFinalizarResumen: () => void;
}

/**
 * Modo lectura y escucha individual de un capítulo completo y palabra por palabra.
 * El capítulo se marca completo automáticamente al terminar de escucharlo
 * y también puede alternarse manualmente al pie.
 */
export const ChapterReaderView: React.FC<ChapterReaderViewProps> = ({
  capituloIndex,
  completado,
  reproductorAbierto,
  estaEscuchandoEsteCapitulo,
  bloqueActivoId,
  onVolverAlResumen,
  onCambiarCapitulo,
  onEscucharCapitulo,
  onDobleClicBloque,
  onAlternarCompletado,
  onFinalizarResumen,
}) => {
  const totalCapitulos = MATERIAL_COMPLETO.capitulos.length;
  const capitulo = MATERIAL_COMPLETO.capitulos[capituloIndex] ?? MATERIAL_COMPLETO.capitulos[0];
  const tieneAnterior = capitulo.index > 0;
  const tieneSiguiente = capitulo.index < totalCapitulos - 1;

  const touchInicioRef = useRef<{ x: number; y: number } | null>(null);
  const ultimoGestoWheelRef = useRef<number>(0);

  // Al cambiar de capítulo, subir al inicio
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [capitulo.id]);

  // Navegación con flechas ← → del teclado
  useEffect(() => {
    const manejarTecla = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'ArrowLeft' && tieneAnterior) {
        e.preventDefault();
        onCambiarCapitulo(capitulo.index - 1);
      } else if (e.key === 'ArrowRight' && tieneSiguiente) {
        e.preventDefault();
        onCambiarCapitulo(capitulo.index + 1);
      }
    };

    window.addEventListener('keydown', manejarTecla);
    return () => window.removeEventListener('keydown', manejarTecla);
  }, [capitulo.index, tieneAnterior, tieneSiguiente, onCambiarCapitulo]);

  // Navegación con gesto horizontal del mouse/trackpad y botones laterales atrás/adelante
  useEffect(() => {
    const manejarWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('aside, [role="dialog"]')) return;

      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);
      if (absX < 40 || absX < absY * 1.5) return;

      const ahora = Date.now();
      if (ahora - ultimoGestoWheelRef.current < 650) return;

      if (e.deltaX > 0 && tieneSiguiente) {
        ultimoGestoWheelRef.current = ahora;
        onCambiarCapitulo(capitulo.index + 1);
      } else if (e.deltaX < 0 && tieneAnterior) {
        ultimoGestoWheelRef.current = ahora;
        onCambiarCapitulo(capitulo.index - 1);
      }
    };

    const manejarMouseBotones = (e: MouseEvent) => {
      if (e.button === 3 && tieneAnterior) {
        e.preventDefault();
        onCambiarCapitulo(capitulo.index - 1);
      } else if (e.button === 4 && tieneSiguiente) {
        e.preventDefault();
        onCambiarCapitulo(capitulo.index + 1);
      }
    };

    window.addEventListener('wheel', manejarWheel, { passive: true });
    window.addEventListener('mouseup', manejarMouseBotones);
    return () => {
      window.removeEventListener('wheel', manejarWheel);
      window.removeEventListener('mouseup', manejarMouseBotones);
    };
  }, [capitulo.index, tieneAnterior, tieneSiguiente, onCambiarCapitulo]);

  // Navegación por gesto táctil (deslizar horizontalmente en celular)
  const manejarTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchInicioRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const manejarTouchEnd = (e: React.TouchEvent) => {
    const inicio = touchInicioRef.current;
    touchInicioRef.current = null;
    if (!inicio || e.changedTouches.length !== 1) return;

    const dx = e.changedTouches[0].clientX - inicio.x;
    const dy = Math.abs(e.changedTouches[0].clientY - inicio.y);

    // Solo disparar si fue un deslizamiento horizontal claro
    if (Math.abs(dx) < 65 || dy > 55) return;

    if (dx > 0 && tieneAnterior) {
      onCambiarCapitulo(capitulo.index - 1);
    } else if (dx < 0 && tieneSiguiente) {
      onCambiarCapitulo(capitulo.index + 1);
    }
  };

  const tituloLeyendo = bloqueActivoId === capitulo.id;

  return (
    <main
      onTouchStart={manejarTouchStart}
      onTouchEnd={manejarTouchEnd}
      className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5"
    >
      {/* Barra superior del modo lectura y escucha */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onVolverAlResumen}
          className="min-h-[44px] px-4 rounded-xl bg-[#382044] hover:bg-[#5f2d79] border border-[#b08d57] text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft size={17} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
          <span>Volver al resumen</span>
        </button>

        {/* Menú selector del capítulo actual (visible cuando el reproductor superior está cerrado) */}
        {!reproductorAbierto ? (
          <div className="flex-1 min-w-[200px] max-w-md">
            <label htmlFor="selector-capitulo-lectura" className="sr-only">
              Seleccionar capítulo
            </label>
            <select
              id="selector-capitulo-lectura"
              value={capitulo.index}
              onChange={(e) => onCambiarCapitulo(Number(e.target.value))}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#382044] text-white text-sm font-semibold border border-[#b08d57] hover:border-[#d4af37] cursor-pointer"
            >
              {MATERIAL_COMPLETO.capitulos.map((cap) => (
                <option key={cap.id} value={cap.index} className="bg-[#382044] text-white">
                  {cap.index + 1}. {cap.titulo}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <span className="text-xs sm:text-sm font-semibold text-white/85 tabular-nums">
            Capítulo {capitulo.index + 1} de {totalCapitulos}
          </span>
        )}

        <button
          type="button"
          onClick={() => onEscucharCapitulo(capitulo.index)}
          aria-pressed={estaEscuchandoEsteCapitulo}
          className="min-h-[44px] px-4 rounded-[15px] bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] text-sm font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          {estaEscuchandoEsteCapitulo ? (
            <>
              <Pause size={17} strokeWidth={2.2} aria-hidden="true" />
              <span>Pausar</span>
            </>
          ) : (
            <>
              <Headphones size={17} strokeWidth={2.1} aria-hidden="true" />
              <span>Escuchar</span>
            </>
          )}
        </button>
      </div>

      {/* Tarjeta del capítulo completo palabra por palabra */}
      <article
        id={capitulo.id}
        className="tarjeta-habito p-6 sm:p-8 space-y-5 scroll-mt-36"
      >
        <header
          onDoubleClick={() => onDobleClicBloque(capitulo.index, capitulo.id)}
          title="Doble clic para escuchar desde este capítulo"
          className={`flex items-start gap-3.5 pb-4 border-b border-[#b08d57]/60 cursor-pointer transition-colors ${
            tituloLeyendo ? 'bloque-leyendo p-2 -mx-2' : ''
          }`}
        >
          <div className="w-11 h-11 rounded-xl bg-[#382044] border border-[#b08d57] flex items-center justify-center shrink-0 mt-0.5">
            <HabitIcon tipo={capitulo.icono} size={23} className="text-[#d4af37]" />
          </div>

          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#d4af37] leading-snug">
              {capitulo.titulo}
            </h1>
          </div>

          {completado && (
            <span
              title="Capítulo completado"
              aria-label="Capítulo completado"
              className="w-8 h-8 rounded-full bg-[#d4af37] text-[#3b2147] inline-flex items-center justify-center shrink-0 mt-0.5"
            >
              <Check size={17} strokeWidth={2.75} aria-hidden="true" />
            </span>
          )}
        </header>

        <p className="text-xs text-white/75 flex items-center gap-2">
          <Volume2 size={14} strokeWidth={1.75} className="text-[#d4af37] shrink-0" aria-hidden="true" />
          <span>Haz doble clic en cualquier párrafo para escucharlo desde ahí.</span>
        </p>

        {/* Contenido verbatim del capítulo */}
        <div className="space-y-4">
          {capitulo.bloques.map((bloque) => {
            const estaLeyendo = bloqueActivoId === bloque.id;
            const claseLectura = estaLeyendo ? 'bloque-leyendo' : '';

            if (bloque.tipo === 'subtitulo') {
              return (
                <h2
                  key={bloque.id}
                  id={bloque.id}
                  onDoubleClick={() => onDobleClicBloque(capitulo.index, bloque.id)}
                  className={`pt-3 text-lg sm:text-xl font-bold text-[#e6c85c] flex items-center gap-2.5 cursor-pointer scroll-mt-36 px-2 py-1 -mx-2 rounded-lg hover:bg-white/5 transition-colors ${claseLectura}`}
                >
                  {bloque.iconoSubtitulo && (
                    <span className="w-8 h-8 rounded-lg bg-[#382044] border border-[#b08d57] inline-flex items-center justify-center shrink-0">
                      <HabitIcon
                        tipo={bloque.iconoSubtitulo}
                        size={18}
                        className="text-[#d4af37]"
                      />
                    </span>
                  )}
                  <span>{bloque.texto}</span>
                </h2>
              );
            }

            if (bloque.tipo === 'cita') {
              return (
                <blockquote
                  key={bloque.id}
                  id={bloque.id}
                  onDoubleClick={() => onDobleClicBloque(capitulo.index, bloque.id)}
                  title="Doble clic para escuchar desde esta cita"
                  className={`cita-covey my-5 flex items-start gap-3.5 cursor-pointer scroll-mt-36 transition-transform ${claseLectura}`}
                >
                  <HabitIcon
                    tipo="comillas"
                    size={22}
                    className="text-[#d4af37] shrink-0 mt-0.5"
                  />
                  <p className="text-base sm:text-[17px] font-semibold text-white leading-relaxed">
                    {bloque.texto}
                  </p>
                </blockquote>
              );
            }

            if (bloque.tipo === 'lista-numerada' && bloque.items) {
              return (
                <ol
                  key={bloque.id}
                  id={bloque.id}
                  onDoubleClick={() => onDobleClicBloque(capitulo.index, bloque.id)}
                  title="Doble clic para escuchar desde esta lista"
                  className={`lista-numerada-dorada space-y-3 my-4 cursor-pointer scroll-mt-36 ${
                    estaLeyendo ? 'ring-4 ring-white/80' : ''
                  }`}
                >
                  {bloque.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="w-7 h-7 rounded-full bg-[#382044] text-[#d4af37] font-extrabold text-sm flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                      >
                        {idx + 1}
                      </span>
                      <span className="text-[15px] sm:text-base font-semibold text-[#3b2147] leading-relaxed">
                        {item}
                      </span>
                    </li>
                  ))}
                </ol>
              );
            }

            if (bloque.tipo === 'lista-vinetas' && bloque.items) {
              return (
                <ul
                  key={bloque.id}
                  id={bloque.id}
                  onDoubleClick={() => onDobleClicBloque(capitulo.index, bloque.id)}
                  title="Doble clic para escuchar desde esta lista"
                  className={`space-y-2.5 pl-1 my-3 cursor-pointer scroll-mt-36 px-2 py-1.5 -mx-2 rounded-lg hover:bg-white/5 transition-colors ${claseLectura}`}
                >
                  {bloque.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span aria-hidden="true" className="rombo-dorado" />
                      <span className="text-base text-white/95 leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              );
            }

            return (
              <p
                key={bloque.id}
                id={bloque.id}
                onDoubleClick={() => onDobleClicBloque(capitulo.index, bloque.id)}
                title="Doble clic para escuchar desde este párrafo"
                className={`text-base sm:text-[16.5px] text-white/95 leading-[1.72] cursor-pointer scroll-mt-36 px-2 py-1 -mx-2 rounded-lg hover:bg-white/5 transition-colors ${claseLectura}`}
              >
                {bloque.texto}
              </p>
            );
          })}
        </div>

        {/* Pie del capítulo: estado de completado y ayuda de navegación */}
        <div className="pt-5 border-t border-[#b08d57]/50 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onAlternarCompletado(capitulo.id)}
            aria-pressed={completado}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer border ${
              completado
                ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c]'
                : 'bg-[#382044] text-white border-[#b08d57] hover:border-[#d4af37]'
            }`}
          >
            <Check size={17} strokeWidth={2.5} aria-hidden="true" />
            <span>{completado ? 'Capítulo completado' : 'Marcar como completado'}</span>
          </button>

          <div className="flex flex-wrap items-center gap-3">
            {!tieneSiguiente ? (
              <button
                type="button"
                onClick={onFinalizarResumen}
                className="min-h-[44px] px-5 rounded-[15px] bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] text-sm font-extrabold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Check size={17} strokeWidth={2.5} aria-hidden="true" />
                <span>Finalizar resumen</span>
              </button>
            ) : (
              <p className="text-xs text-white/70">
                Se marca completo automáticamente al terminar de escucharlo.
              </p>
            )}
          </div>
        </div>
      </article>

      {/* Controles inferiores: Anterior y Siguiente */}
      <nav
        aria-label="Navegación entre capítulos"
        className="flex flex-wrap items-center justify-between gap-3 pt-1"
      >
        <button
          type="button"
          disabled={!tieneAnterior}
          onClick={() => onCambiarCapitulo(capitulo.index - 1)}
          className="min-h-[48px] px-5 rounded-xl bg-[#382044] hover:bg-[#5f2d79] disabled:opacity-40 disabled:cursor-not-allowed border-2 border-[#b08d57] text-sm font-bold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ChevronLeft size={19} strokeWidth={2} className="text-[#d4af37]" aria-hidden="true" />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          disabled={!tieneSiguiente}
          onClick={() => onCambiarCapitulo(capitulo.index + 1)}
          className="min-h-[48px] px-5 rounded-xl bg-[#d4af37] hover:bg-[#e6c85c] disabled:opacity-40 disabled:cursor-not-allowed text-sm font-extrabold text-[#3b2147] inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <span>Siguiente</span>
          <ChevronRight size={19} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </nav>
    </main>
  );
};
