import React from 'react';
import {
  RotateCcw,
  BookOpen,
  Award,
  BarChart3,
  TrendingUp,
  TrendingDown,
  Equal,
} from 'lucide-react';
import type { IntentoCuestionario } from '../types';

interface QuizResultsViewProps {
  puntajeActual: number;
  puntajeAnterior: number | null;
  intentos: IntentoCuestionario[];
  guardando: boolean;
  onRepetir: () => void;
  onIrAlResumen: () => void;
}

function obtenerMensajeBreve(puntaje: number): string {
  if (puntaje === 6) return 'Excelente dominio. Has integrado con claridad las ideas clave del libro.';
  if (puntaje === 5) return 'Muy buen resultado. Solo un detalle más para alcanzar la puntuación perfecta.';
  if (puntaje >= 3) return 'Vas por buen camino. Repasar el resumen reforzará los conceptos restantes.';
  return 'Buen punto de partida. Lee o escucha el resumen y vuelve a intentarlo.';
}

function formatearFechaCorta(ms: number): string {
  try {
    return new Intl.DateTimeFormat('es-MX', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

/**
 * Pantalla de resultados: puntaje x/6, mensaje breve, récord, total de cuestionarios,
 * promedio, historial con fecha y barra por intento, y botones "Repetir" e "Ir al resumen".
 */
export const QuizResultsView: React.FC<QuizResultsViewProps> = ({
  puntajeActual,
  puntajeAnterior,
  intentos,
  guardando,
  onRepetir,
  onIrAlResumen,
}) => {
  const totalHechos = intentos.length;
  const record =
    totalHechos > 0
      ? Math.max(...intentos.map((i) => i.puntaje), puntajeActual)
      : puntajeActual;
  const promedio =
    totalHechos > 0
      ? intentos.reduce((acc, i) => acc + i.puntaje, 0) / totalHechos
      : puntajeActual;

  const diferencia = puntajeAnterior !== null ? puntajeActual - puntajeAnterior : null;

  return (
    <section
      aria-labelledby="titulo-resultados"
      className="max-w-3xl mx-auto px-4 py-8 sm:py-10 space-y-6"
    >
      {/* Tarjeta principal de puntaje */}
      <div className="tarjeta-habito p-7 sm:p-9 text-center space-y-6">
        <div className="w-14 h-14 rounded-full bg-[#382044] border-2 border-[#d4af37] mx-auto flex items-center justify-center">
          <Award size={28} strokeWidth={1.75} className="text-[#d4af37]" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold text-[#e6c85c]">Resultado del cuestionario</p>
          <h1
            id="titulo-resultados"
            className="text-5xl sm:text-6xl font-extrabold text-[#d4af37] tabular-nums"
          >
            {puntajeActual}/6
          </h1>
          <p className="text-white/95 text-base max-w-lg mx-auto leading-relaxed pt-1">
            {obtenerMensajeBreve(puntajeActual)}
          </p>

          {diferencia !== null && puntajeAnterior !== null && (
            <div className="pt-2 flex justify-center">
              <div
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold tabular-nums ${
                  diferencia > 0
                    ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c]'
                    : diferencia === 0
                    ? 'bg-[#382044] text-[#e6c85c] border-[#d4af37]'
                    : 'bg-[#000000] text-white border-[#b08d57]'
                }`}
              >
                {diferencia > 0 ? (
                  <>
                    <TrendingUp size={17} strokeWidth={2.2} aria-hidden="true" />
                    <span>
                      Tuviste más aciertos (+{diferencia} respecto a tu intento anterior de{' '}
                      {puntajeAnterior}/6)
                    </span>
                  </>
                ) : diferencia === 0 ? (
                  <>
                    <Equal size={17} strokeWidth={2.2} aria-hidden="true" />
                    <span>
                      Tuviste los mismos resultados ({puntajeActual}/6, igual que tu intento anterior)
                    </span>
                  </>
                ) : (
                  <>
                    <TrendingDown size={17} strokeWidth={2.2} className="text-[#e6c85c]" aria-hidden="true" />
                    <span>
                      Tuviste menos aciertos ({diferencia} respecto a tu intento anterior de{' '}
                      {puntajeAnterior}/6)
                    </span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Estadísticas clave */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-2">
          <div className="bg-[#382044] border border-[#b08d57] rounded-xl p-3.5 sm:p-4">
            <p className="text-xs text-white/75">Récord</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#d4af37] tabular-nums mt-1">
              {record}/6
            </p>
          </div>

          <div className="bg-[#382044] border border-[#b08d57] rounded-xl p-3.5 sm:p-4">
            <p className="text-xs text-white/75">Hechos</p>
            <p className="text-xl sm:text-2xl font-extrabold text-white tabular-nums mt-1">
              {totalHechos || 1}
            </p>
          </div>

          <div className="bg-[#382044] border border-[#b08d57] rounded-xl p-3.5 sm:p-4">
            <p className="text-xs text-white/75">Promedio</p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#e6c85c] tabular-nums mt-1">
              {promedio.toFixed(1)}/6
            </p>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
          <button
            type="button"
            onClick={onRepetir}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] font-bold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            <span>Repetir</span>
          </button>

          <button
            type="button"
            onClick={onIrAlResumen}
            className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-[#382044] hover:bg-[#492a59] text-white border-2 border-[#d4af37] font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <BookOpen size={18} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
            <span>Ir al resumen</span>
          </button>
        </div>

        {guardando && (
          <p className="text-xs text-white/70">Guardando tu intento en tu historial...</p>
        )}
      </div>

      {/* Historial de intentos con fecha y barra por intento */}
      <div className="tarjeta-habito p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <BarChart3 size={20} strokeWidth={1.75} className="text-[#d4af37]" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#d4af37]">Historial de intentos</h2>
        </div>

        {intentos.length === 0 ? (
          <p className="text-sm text-white/80">
            Este es tu primer intento registrado. Con cada cuestionario verás tu progreso aquí.
          </p>
        ) : (
          <ul className="space-y-3">
            {intentos.slice(0, 12).map((intento, idx) => {
              const porcentaje = Math.round((intento.puntaje / (intento.total || 6)) * 100);
              return (
                <li
                  key={intento.id}
                  className="bg-[#382044] border border-[#b08d57]/70 rounded-xl px-4 py-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-3 text-sm tabular-nums">
                    <span className="text-white/90">
                      Intento #{intentos.length - idx}{' '}
                      <span className="text-white/65 ml-1.5">
                        · {formatearFechaCorta(intento.fechaMs)}
                      </span>
                    </span>
                    <span className="font-bold text-[#d4af37]">
                      {intento.puntaje}/{intento.total || 6}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#5f2d79] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#d4af37] rounded-full transition-all duration-300"
                      style={{ width: `${Math.max(6, porcentaje)}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
