import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react';
import { MATERIAL_COMPLETO } from '../data/parseMaterial';
import { formatearTiempo, soportaVoz } from '../services/speechService';

interface AudioPlayerBarProps {
  capituloIndex: number;
  reproduciendo: boolean;
  segundosTranscurridos: number;
  duracionTotal: number;
  onAnteriorCapitulo: () => void;
  onAtrasar10: () => void;
  onTogglePlay: () => void;
  onAdelantar10: () => void;
  onSiguienteCapitulo: () => void;
  onCambiarCapitulo: (idx: number) => void;
  onBuscarSegundo: (seg: number) => void;
  onCerrar: () => void;
}

/**
 * Reproductor de audio superior y cerrable con controles mínimos:
 * atrasar 10 s, play/pausa, adelantar 10 s, siguiente capítulo (sin botón stop),
 * único selector de capítulo y barra de progreso con tiempo transcurrido y total estimado.
 */
export const AudioPlayerBar: React.FC<AudioPlayerBarProps> = ({
  capituloIndex,
  reproduciendo,
  segundosTranscurridos,
  duracionTotal,
  onAnteriorCapitulo,
  onAtrasar10,
  onTogglePlay,
  onAdelantar10,
  onSiguienteCapitulo,
  onCambiarCapitulo,
  onBuscarSegundo,
  onCerrar,
}) => {
  const compatible = soportaVoz();
  const totalCapitulos = MATERIAL_COMPLETO.capitulos.length;
  const tieneAnterior = capituloIndex > 0;
  const tieneSiguiente = capituloIndex < totalCapitulos - 1;
  const porcentaje =
    duracionTotal > 0
      ? Math.min(100, Math.max(0, (segundosTranscurridos / duracionTotal) * 100))
      : 0;

  return (
    <section
      aria-label="Reproductor de audio del resumen"
      className="sticky top-[62px] z-30 bg-[#382044] border-b-2 border-[#d4af37] shadow-[0_8px_22px_rgba(18,8,26,0.4)]"
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-3 space-y-2.5">
        {!compatible ? (
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-white/90">
              Tu navegador no admite lectura en voz alta con Web Speech API.
            </p>
            <button
              type="button"
              onClick={onCerrar}
              aria-label="Cerrar reproductor de audio"
              className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center text-[#d4af37] hover:bg-[#5f2d79] cursor-pointer"
            >
              <X size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <>
            {/* Fila superior: controles, único selector de capítulo y cerrar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Controles de reproducción sin botón de stop */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  disabled={!tieneAnterior}
                  onClick={onAnteriorCapitulo}
                  aria-label="Capítulo anterior"
                  title="Capítulo anterior"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#5f2d79] hover:bg-[#7b3fa0] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#5f2d79] border border-[#b08d57] text-[#d4af37] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <SkipBack size={18} strokeWidth={1.85} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onAtrasar10}
                  aria-label="Atrasar 10 segundos"
                  title="Atrasar 10 s"
                  className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-[#5f2d79] hover:bg-[#7b3fa0] border border-[#b08d57] text-white inline-flex items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer"
                >
                  <RotateCcw size={16} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
                  <span>10</span>
                </button>

                <button
                  type="button"
                  onClick={onTogglePlay}
                  aria-label={reproduciendo ? 'Pausar lectura' : 'Reproducir lectura'}
                  className="min-h-[44px] min-w-[44px] rounded-full bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] inline-flex items-center justify-center transition-colors cursor-pointer shadow-sm"
                >
                  {reproduciendo ? (
                    <Pause size={20} strokeWidth={2.2} aria-hidden="true" />
                  ) : (
                    <Play size={20} strokeWidth={2.2} className="ml-0.5" aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onAdelantar10}
                  aria-label="Adelantar 10 segundos"
                  title="Adelantar 10 s"
                  className="min-h-[44px] min-w-[44px] px-2 rounded-xl bg-[#5f2d79] hover:bg-[#7b3fa0] border border-[#b08d57] text-white inline-flex items-center justify-center gap-1 text-xs font-bold transition-colors cursor-pointer"
                >
                  <RotateCw size={16} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
                  <span>10</span>
                </button>

                <button
                  type="button"
                  disabled={!tieneSiguiente}
                  onClick={onSiguienteCapitulo}
                  aria-label="Siguiente capítulo"
                  title="Siguiente capítulo"
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-[#5f2d79] hover:bg-[#7b3fa0] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-[#5f2d79] border border-[#b08d57] text-[#d4af37] inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <SkipForward size={18} strokeWidth={1.85} aria-hidden="true" />
                </button>
              </div>

              {/* Único selector de capítulo de la aplicación */}
              <div className="flex-1 min-w-[200px] max-w-md">
                <label htmlFor="selector-capitulo-audio" className="sr-only">
                  Elegir capítulo
                </label>
                <select
                  id="selector-capitulo-audio"
                  value={capituloIndex}
                  onChange={(e) => onCambiarCapitulo(Number(e.target.value))}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#5f2d79] text-white text-sm font-semibold border border-[#b08d57] hover:border-[#d4af37] cursor-pointer"
                >
                  {MATERIAL_COMPLETO.capitulos.map((cap) => (
                    <option key={cap.id} value={cap.index} className="bg-[#382044] text-white">
                      {cap.index + 1}. {cap.titulo}
                    </option>
                  ))}
                </select>
              </div>

              {/* Botón cerrar reproductor */}
              <button
                type="button"
                onClick={onCerrar}
                aria-label="Cerrar reproductor de audio"
                title="Cerrar reproductor"
                className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center text-[#d4af37] hover:bg-[#5f2d79] border border-transparent hover:border-[#b08d57] transition-colors cursor-pointer shrink-0"
              >
                <X size={20} strokeWidth={1.85} aria-hidden="true" />
              </button>
            </div>

            {/* Barra de progreso con tiempo transcurrido y total estimado */}
            <div className="flex items-center gap-3 text-xs font-semibold tabular-nums text-white/90">
              <span className="w-10 text-right">{formatearTiempo(segundosTranscurridos)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.round(duracionTotal))}
                value={Math.min(Math.round(duracionTotal), Math.round(segundosTranscurridos))}
                onChange={(e) => onBuscarSegundo(Number(e.target.value))}
                aria-label="Progreso de lectura del capítulo"
                className="flex-1 accent-[#d4af37] h-2 cursor-pointer"
                style={{
                  background: `linear-gradient(to right, #d4af37 ${porcentaje}%, #5f2d79 ${porcentaje}%)`,
                }}
              />
              <span className="w-10 text-left text-white/75">{formatearTiempo(duracionTotal)}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
};
