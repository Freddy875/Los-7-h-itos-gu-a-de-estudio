import React, { useEffect, useState } from 'react';
import { AlertTriangle, Trash2, X, Loader2 } from 'lucide-react';

interface DeleteAccountModalProps {
  abierto: boolean;
  eliminando: boolean;
  error: string | null;
  onConfirmar: () => void;
  onCerrar: () => void;
}

/**
 * Diálogo propio de confirmación (sin window.confirm) para eliminar cuenta y datos.
 * Requiere escribir exactamente "ELIMINAR" para habilitar la acción irreversible.
 */
export const DeleteAccountModal: React.FC<DeleteAccountModalProps> = ({
  abierto,
  eliminando,
  error,
  onConfirmar,
  onCerrar,
}) => {
  const [confirmacion, setConfirmacion] = useState('');

  useEffect(() => {
    if (!abierto) {
      setConfirmacion('');
    }
  }, [abierto]);

  useEffect(() => {
    if (!abierto || eliminando) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCerrar();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [abierto, eliminando, onCerrar]);

  if (!abierto) return null;

  const textoValido = confirmacion.trim() === 'ELIMINAR';

  const manejarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textoValido || eliminando) return;
    onConfirmar();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-eliminar-cuenta"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={() => {
        if (!eliminando) onCerrar();
      }}
    >
      <div
        className="w-full max-w-md bg-[#382044] border-2 border-[#b08d57] rounded-[15px] shadow-[0_20px_48px_rgba(0,0,0,0.55)] p-6 space-y-5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#000000] border border-[#d4af37] flex items-center justify-center shrink-0">
              <AlertTriangle size={22} strokeWidth={1.75} className="text-[#d4af37]" aria-hidden="true" />
            </div>
            <h2 id="titulo-eliminar-cuenta" className="text-xl font-extrabold text-[#d4af37]">
              Eliminar mi cuenta
            </h2>
          </div>

          <button
            type="button"
            disabled={eliminando}
            onClick={onCerrar}
            aria-label="Cerrar diálogo de eliminación"
            className="min-h-[44px] min-w-[44px] rounded-xl inline-flex items-center justify-center text-[#d4af37] hover:bg-[#5f2d79] disabled:opacity-50 cursor-pointer"
          >
            <X size={20} strokeWidth={1.85} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2.5 text-sm text-white/95 leading-relaxed">
          <p>
            Al eliminar tu cuenta se borrarán de forma permanente tu perfil, todos tus puntajes, tu historial de cuestionarios, tu avance de capítulos leídos y tus preferencias de audio.
          </p>
          <p className="font-bold text-[#e6c85c]">
            Esta acción no se puede deshacer.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-[#000000] border border-[#d4af37] rounded-xl px-4 py-3 text-sm text-white"
          >
            {error}
          </div>
        )}

        <form onSubmit={manejarSubmit} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="input-confirmar-eliminar"
              className="block text-sm font-semibold text-white/90"
            >
              Escribe <span className="font-extrabold text-[#d4af37]">ELIMINAR</span> para confirmar:
            </label>
            <input
              id="input-confirmar-eliminar"
              type="text"
              autoComplete="off"
              disabled={eliminando}
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              placeholder="ELIMINAR"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#5f2d79] text-white placeholder:text-white/45 text-sm font-bold tracking-wide border-2 border-[#b08d57] focus:border-[#e6c85c]"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={eliminando}
              onClick={onCerrar}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#5f2d79] hover:bg-[#7b3fa0] disabled:opacity-50 border border-[#b08d57] text-sm font-semibold text-white cursor-pointer transition-colors"
            >
              Cancelar
            </button>

            <button
              type="submit"
              disabled={!textoValido || eliminando}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#000000] hover:bg-[#1a1a1a] disabled:opacity-45 border-2 border-[#d4af37] text-sm font-bold text-[#d4af37] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {eliminando ? (
                <>
                  <Loader2 size={17} className="animate-spin" aria-hidden="true" />
                  <span>Eliminando...</span>
                </>
              ) : (
                <>
                  <Trash2 size={17} strokeWidth={1.85} aria-hidden="true" />
                  <span>Eliminar cuenta</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
