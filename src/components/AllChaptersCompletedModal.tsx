import React, { useEffect } from 'react';
import { Award, ClipboardList, Home } from 'lucide-react';

interface AllChaptersCompletedModalProps {
  abierto: boolean;
  onRepetirCuestionario: () => void;
  onVolverAlInicio: () => void;
}

/**
 * Diálogo propio al completar todos los capítulos del resumen:
 * pregunta si desea volver a hacer el cuestionario (Sí / No).
 */
export const AllChaptersCompletedModal: React.FC<AllChaptersCompletedModalProps> = ({
  abierto,
  onRepetirCuestionario,
  onVolverAlInicio,
}) => {
  useEffect(() => {
    if (!abierto) return;
    const manejarEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onVolverAlInicio();
      }
    };
    window.addEventListener('keydown', manejarEscape);
    return () => window.removeEventListener('keydown', manejarEscape);
  }, [abierto, onVolverAlInicio]);

  if (!abierto) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-capitulos-completados"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#382044] border-2 border-[#d4af37] rounded-[18px] shadow-[0_20px_50px_rgba(0,0,0,0.6)] p-6 sm:p-7 text-center space-y-5">
        <div className="w-14 h-14 rounded-full bg-[#5f2d79] border-2 border-[#d4af37] mx-auto flex items-center justify-center">
          <Award size={28} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h2
            id="titulo-capitulos-completados"
            className="text-xl sm:text-2xl font-extrabold text-[#d4af37] leading-tight"
          >
            ¡Completaste todos los capítulos!
          </h2>
          <p className="text-sm sm:text-base text-white/95 leading-relaxed">
            ¿Quieres volver a hacer el cuestionario para ver si mejoraste tus resultados?
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onRepetirCuestionario}
            className="min-h-[48px] px-4 rounded-[15px] bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <ClipboardList size={18} strokeWidth={2.1} aria-hidden="true" />
            <span>Sí, hacer cuestionario</span>
          </button>

          <button
            type="button"
            onClick={onVolverAlInicio}
            className="min-h-[48px] px-4 rounded-[15px] bg-[#5f2d79] hover:bg-[#6d368a] border border-[#b08d57] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Home size={18} strokeWidth={1.9} className="text-[#d4af37]" aria-hidden="true" />
            <span>No, volver al inicio</span>
          </button>
        </div>
      </div>
    </div>
  );
};
