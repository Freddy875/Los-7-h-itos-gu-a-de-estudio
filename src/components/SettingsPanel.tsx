import React from 'react';
import { X, Volume2, Gauge, MessageSquare } from 'lucide-react';
import { elegirVozOptima, ordenarVoces } from '../services/speechService';
import type { PreferenciasUsuario } from '../types';

interface SettingsPanelProps {
  abierto: boolean;
  voces: SpeechSynthesisVoice[];
  preferencias: PreferenciasUsuario;
  onCambiarPreferencias: (nuevas: PreferenciasUsuario) => void;
  onCerrar: () => void;
}

const VELOCIDADES = [0.75, 1.0, 1.25, 1.5];

/**
 * Panel de Configuración (icono de engranaje):
 * selección de voz del navegador (español primero, femenina es-MX por defecto),
 * velocidad de lectura (0.75× a 1.5×) y lectura automática de respuestas del guía.
 */
export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  abierto,
  voces,
  preferencias,
  onCambiarPreferencias,
  onCerrar,
}) => {
  if (!abierto) return null;

  const vocesOrdenadas = ordenarVoces(voces);
  const vozActiva = elegirVozOptima(voces, preferencias.vozNombre);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-configuracion"
      className="fixed inset-0 z-50 flex items-start justify-end bg-black/55 p-3 sm:p-6 pt-16 sm:pt-20"
      onClick={onCerrar}
    >
      <div
        className="w-full max-w-md bg-[#382044] border-2 border-[#b08d57] rounded-[15px] shadow-[0_18px_40px_rgba(0,0,0,0.45)] p-6 space-y-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#b08d57]/50 pb-3.5">
          <h2 id="titulo-configuracion" className="text-xl font-extrabold text-[#d4af37]">
            Configuración
          </h2>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar configuración"
            className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center text-[#d4af37] hover:bg-[#5f2d79] cursor-pointer"
          >
            <X size={20} strokeWidth={1.85} aria-hidden="true" />
          </button>
        </div>

        {/* Selección de voz */}
        <div className="space-y-2">
          <label
            htmlFor="select-voz-navegador"
            className="flex items-center gap-2 text-sm font-bold text-[#e6c85c]"
          >
            <Volume2 size={17} strokeWidth={1.75} aria-hidden="true" />
            <span>Voz de lectura</span>
          </label>

          {vocesOrdenadas.length === 0 ? (
            <p className="text-xs text-white/75 bg-[#5f2d79] rounded-xl p-3 border border-[#b08d57]/60">
              Cargando voces del navegador o no hay voces disponibles en este dispositivo.
            </p>
          ) : (
            <select
              id="select-voz-navegador"
              value={preferencias.vozNombre || vozActiva?.name || ''}
              onChange={(e) =>
                onCambiarPreferencias({
                  ...preferencias,
                  vozNombre: e.target.value,
                })
              }
              className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-[#5f2d79] text-white text-sm border border-[#b08d57] hover:border-[#d4af37] cursor-pointer"
            >
              {vocesOrdenadas.map((v) => (
                <option key={`${v.name}-${v.lang}`} value={v.name} className="bg-[#382044] text-white">
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          )}
          <p className="text-xs text-white/70">
            Se muestran primero las voces en español; por defecto se elige una voz femenina en español de México.
          </p>
        </div>

        {/* Velocidad de lectura */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <label
              htmlFor="rango-velocidad"
              className="flex items-center gap-2 font-bold text-[#e6c85c]"
            >
              <Gauge size={17} strokeWidth={1.75} aria-hidden="true" />
              <span>Velocidad de lectura</span>
            </label>
            <span className="font-extrabold text-[#d4af37] tabular-nums">
              {preferencias.velocidad.toFixed(2)}×
            </span>
          </div>

          <input
            id="rango-velocidad"
            type="range"
            min={0.75}
            max={1.5}
            step={0.05}
            value={preferencias.velocidad}
            onChange={(e) =>
              onCambiarPreferencias({
                ...preferencias,
                velocidad: Number(e.target.value),
              })
            }
            className="w-full accent-[#d4af37] cursor-pointer"
          />

          <div className="grid grid-cols-4 gap-2">
            {VELOCIDADES.map((vel) => {
              const activa = Math.abs(preferencias.velocidad - vel) < 0.03;
              return (
                <button
                  key={vel}
                  type="button"
                  onClick={() =>
                    onCambiarPreferencias({
                      ...preferencias,
                      velocidad: vel,
                    })
                  }
                  className={`min-h-[40px] rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer border ${
                    activa
                      ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c]'
                      : 'bg-[#5f2d79] text-white border-[#b08d57]/70 hover:border-[#d4af37]'
                  }`}
                >
                  {vel}×
                </button>
              );
            })}
          </div>
        </div>

        {/* Lectura automática de respuestas del guía */}
        <div className="pt-1 border-t border-[#b08d57]/40">
          <div className="flex items-center justify-between gap-4 pt-3">
            <div className="space-y-1">
              <span className="flex items-center gap-2 text-sm font-bold text-[#e6c85c]">
                <MessageSquare size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Leer respuestas del guía</span>
              </span>
              <p className="text-xs text-white/75 leading-snug">
                Reproduce automáticamente en voz alta cada respuesta nueva del guía.
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={preferencias.leerGuiaAuto}
              aria-label="Activar o desactivar lectura automática de respuestas del guía"
              onClick={() =>
                onCambiarPreferencias({
                  ...preferencias,
                  leerGuiaAuto: !preferencias.leerGuiaAuto,
                })
              }
              className={`relative w-14 h-8 rounded-full transition-colors shrink-0 cursor-pointer border-2 ${
                preferencias.leerGuiaAuto
                  ? 'bg-[#d4af37] border-[#e6c85c]'
                  : 'bg-[#5f2d79] border-[#b08d57]'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full transition-transform ${
                  preferencias.leerGuiaAuto
                    ? 'translate-x-6 bg-[#3b2147]'
                    : 'translate-x-1 bg-white'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
