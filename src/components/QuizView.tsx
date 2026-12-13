import React, { useState } from 'react';
import { ArrowRight, Check, X, Loader2 } from 'lucide-react';
import type { PreguntaCuestionario } from '../types';

interface QuizViewProps {
  preguntas: PreguntaCuestionario[];
  cargando: boolean;
  onTerminar: (puntaje: number) => void;
  onIrAlResumenSinContestar: () => void;
}

const LETRAS = ['A', 'B', 'C', 'D'] as const;

/**
 * Cuestionario dinámico de exactamente 6 preguntas con 4 opciones mezcladas.
 * Al contestar marca la correcta en dorado (#d4af37) y la incorrecta en negro (#000000),
 * mostrando una explicación de una línea y botón "Siguiente" / "Ver resultado".
 */
export const QuizView: React.FC<QuizViewProps> = ({
  preguntas,
  cargando,
  onTerminar,
  onIrAlResumenSinContestar,
}) => {
  const [indice, setIndice] = useState(0);
  const [seleccion, setSeleccion] = useState<number | null>(null);
  const [aciertos, setAciertos] = useState(0);

  if (cargando) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-10">
        <div className="tarjeta-habito p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#382044] border-2 border-[#d4af37] mx-auto flex items-center justify-center">
            <Loader2
              size={24}
              strokeWidth={1.75}
              className="text-[#d4af37] animate-spin"
              aria-hidden="true"
            />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#d4af37]">
              Preparando tus 6 preguntas nuevas...
            </h1>
            <p className="text-white/90 text-sm max-w-md mx-auto">
              Estamos generando preguntas distintas a partir de tus notas de lectura para que pongas a prueba tu dominio.
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onIrAlResumenSinContestar}
              className="text-sm text-[#e6c85c] hover:underline underline-offset-4 cursor-pointer min-h-[44px] px-3"
            >
              Ir al resumen sin contestar
            </button>
          </div>
        </div>
      </section>
    );
  }

  const actual = preguntas[indice];
  if (!actual) return null;

  const respondida = seleccion !== null;
  const esUltima = indice === preguntas.length - 1;

  const elegirOpcion = (optIdx: number) => {
    if (respondida) return;
    setSeleccion(optIdx);
    if (optIdx === actual.correcta) {
      setAciertos((prev) => prev + 1);
    }
  };

  const avanzar = () => {
    if (!respondida) return;
    if (esUltima) {
      onTerminar(aciertos);
    } else {
      setIndice((prev) => prev + 1);
      setSeleccion(null);
    }
  };

  const porcentajeProgreso = Math.round(((indice + (respondida ? 1 : 0)) / preguntas.length) * 100);

  return (
    <section
      aria-labelledby="pregunta-actual"
      className="max-w-3xl mx-auto px-4 py-8 sm:py-10 space-y-5"
    >
      {/* Encabezado limpio con progreso tabular */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-white/90 tabular-nums">
          <span className="font-bold text-[#d4af37]">
            Pregunta {indice + 1} de {preguntas.length}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-white/80 truncate max-w-[260px] sm:max-w-md">
            {actual.capitulo}
          </span>
        </div>

        <button
          type="button"
          onClick={onIrAlResumenSinContestar}
          className="text-xs sm:text-sm text-white/80 hover:text-[#e6c85c] underline underline-offset-4 min-h-[44px] px-2 cursor-pointer transition-colors"
        >
          Ir al resumen sin contestar
        </button>
      </div>

      {/* Barra de progreso del cuestionario */}
      <div
        role="progressbar"
        aria-valuenow={indice + 1}
        aria-valuemin={1}
        aria-valuemax={preguntas.length}
        className="w-full h-2.5 bg-[#382044] rounded-full overflow-hidden border border-[#b08d57]/70"
      >
        <div
          className="h-full bg-[#d4af37] transition-all duration-200"
          style={{ width: `${porcentajeProgreso}%` }}
        />
      </div>

      {/* Tarjeta principal de pregunta */}
      <div className="tarjeta-habito p-6 sm:p-8 space-y-6">
        <h1
          id="pregunta-actual"
          className="text-xl sm:text-2xl font-bold text-white leading-snug"
        >
          {actual.pregunta}
        </h1>

        <div className="space-y-3" role="radiogroup" aria-label="Opciones de respuesta">
          {actual.opciones.map((opcion, optIdx) => {
            const esCorrecta = optIdx === actual.correcta;
            const fueElegida = optIdx === seleccion;

            let estilos =
              'bg-[#382044] text-white border-2 border-[#b08d57]/80 hover:border-[#e6c85c] hover:bg-[#462855]';
            let badgeEstilos = 'bg-[#5f2d79] text-[#d4af37] border border-[#b08d57]';

            if (respondida) {
              if (esCorrecta) {
                // Correcta en dorado
                estilos = 'bg-[#d4af37] text-[#3b2147] border-2 border-[#e6c85c] font-semibold';
                badgeEstilos = 'bg-[#3b2147] text-[#d4af37]';
              } else if (fueElegida) {
                // Incorrecta elegida en negro
                estilos = 'bg-[#000000] text-white border-2 border-[#b08d57]';
                badgeEstilos = 'bg-[#382044] text-white border border-white/40';
              } else {
                estilos = 'bg-[#382044]/60 text-white/60 border-2 border-[#b08d57]/35';
                badgeEstilos = 'bg-[#5f2d79]/60 text-white/60';
              }
            }

            return (
              <button
                key={optIdx}
                type="button"
                disabled={respondida}
                onClick={() => elegirOpcion(optIdx)}
                className={`w-full min-h-[52px] text-left px-4 py-3.5 rounded-xl flex items-center gap-3.5 transition-colors ${
                  respondida ? 'cursor-default' : 'cursor-pointer'
                } ${estilos}`}
              >
                <span
                  className={`w-8 h-8 rounded-full text-sm font-extrabold flex items-center justify-center shrink-0 ${badgeEstilos}`}
                >
                  {LETRAS[optIdx]}
                </span>
                <span className="flex-1 text-base leading-snug">{opcion}</span>
                {respondida && esCorrecta && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide shrink-0">
                    <Check size={18} strokeWidth={2.5} aria-hidden="true" />
                    <span className="hidden sm:inline">Correcta</span>
                  </span>
                )}
                {respondida && fueElegida && !esCorrecta && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-white shrink-0">
                    <X size={18} strokeWidth={2.5} aria-hidden="true" />
                    <span className="hidden sm:inline">Incorrecta</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Explicación breve de una línea y botón siguiente */}
        {respondida && (
          <div className="pt-2 space-y-5">
            <div
              role="status"
              className="bg-[#382044] border-2 border-[#d4af37] rounded-xl px-4 py-3 text-sm sm:text-base text-white leading-relaxed"
            >
              <span className="font-bold text-[#d4af37] mr-1.5">
                {seleccion === actual.correcta ? 'Correcto:' : 'Recuerda:'}
              </span>
              <span>{actual.explicacion}</span>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={avanzar}
                className="min-h-[48px] px-6 py-3 rounded-xl bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] font-bold text-base inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <span>{esUltima ? 'Ver resultado' : 'Siguiente'}</span>
                <ArrowRight size={19} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
