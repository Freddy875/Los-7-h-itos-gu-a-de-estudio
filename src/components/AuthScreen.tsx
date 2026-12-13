import React from 'react';
import { LogIn, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import portadaSvgUrl from '../assets/portada.svg';

interface AuthScreenProps {
  cargando: boolean;
  error: string | null;
  mensajeInfo?: string | null;
  onGoogleAuth: () => void;
}

/**
 * Pantalla de acceso inicial con portada SVG oficial y dos botones de Google
 * ("Iniciar sesión con Google" y "Crear cuenta con Google") que ejecutan el mismo flujo.
 */
export const AuthScreen: React.FC<AuthScreenProps> = ({
  cargando,
  error,
  mensajeInfo,
  onGoogleAuth,
}) => {
  return (
    <main className="min-h-screen bg-[#7b3fa0] flex flex-col items-center justify-center px-4 py-7">
      <div className="w-full max-w-md space-y-5">
        {/* Portada oficial en formato SVG vertical */}
        <div className="w-48 sm:w-56 mx-auto overflow-hidden rounded-[15px] shadow-[0_14px_32px_rgba(24,10,34,0.4)]">
          <img
            src={portadaSvgUrl}
            alt="Portada de Los 7 hábitos de la gente altamente efectiva de Stephen R. Covey"
            className="w-full h-auto block"
          />
        </div>

        {/* Tarjeta de acceso */}
        <section
          aria-labelledby="titulo-acceso"
          className="tarjeta-habito p-6 sm:p-8 text-center space-y-5"
        >
          <div className="space-y-2 max-w-md mx-auto">
            <h1
              id="titulo-acceso"
              className="text-2xl font-extrabold text-[#d4af37] tracking-tight"
            >
              Tu guía interactiva de estudio
            </h1>
            <p className="text-white/95 text-sm sm:text-base leading-relaxed">
              Accede con tu cuenta de Google para responder un cuestionario distinto en cada visita,
              guardar tu historial, escuchar el resumen en voz alta y consultar al guía.
            </p>
          </div>

          {mensajeInfo && (
            <div
              role="status"
              className="max-w-md mx-auto bg-[#382044] border-2 border-[#d4af37] rounded-xl p-4 text-left flex items-center gap-3 text-sm font-semibold text-[#e6c85c]"
            >
              <CheckCircle2
                size={20}
                strokeWidth={1.85}
                className="text-[#d4af37] shrink-0"
                aria-hidden="true"
              />
              <span>{mensajeInfo}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="max-w-md mx-auto bg-[#000000] border-2 border-[#d4af37] rounded-xl p-4 text-left flex items-start gap-3 text-sm text-white"
            >
              <AlertCircle
                size={20}
                strokeWidth={1.75}
                className="text-[#d4af37] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
          )}

          {/* Botones de Google apilados verticalmente uno debajo del otro */}
          <div className="flex flex-col items-stretch justify-center gap-3 pt-1 max-w-sm mx-auto">
            <button
              type="button"
              onClick={onGoogleAuth}
              disabled={cargando}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#d4af37] hover:bg-[#e6c85c] disabled:opacity-60 text-[#3b2147] font-bold text-base inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LogIn size={20} strokeWidth={1.85} aria-hidden="true" />
              <span>{cargando ? 'Conectando...' : 'Iniciar sesión con Google'}</span>
            </button>

            <button
              type="button"
              onClick={onGoogleAuth}
              disabled={cargando}
              className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#382044] hover:bg-[#492a59] disabled:opacity-60 text-white border-2 border-[#d4af37] font-semibold text-base inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <UserPlus size={20} strokeWidth={1.85} className="text-[#d4af37]" aria-hidden="true" />
              <span>{cargando ? 'Conectando...' : 'Crear cuenta con Google'}</span>
            </button>
          </div>

          <p className="text-xs text-white/75">
            Si es tu primera vez, tu cuenta se crea automáticamente al acceder con Google.
          </p>
        </section>
      </div>
    </main>
  );
};
