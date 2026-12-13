import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BookOpen,
  ClipboardList,
  Settings,
  LogOut,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import type { VistaActiva } from '../types';

interface TopBarProps {
  user: User;
  vistaActiva: VistaActiva;
  configAbierta: boolean;
  onAbrirResumen: () => void;
  onAbrirCuestionario: () => void;
  onToggleConfig: () => void;
  onCerrarSesion: () => void;
  onAbrirEliminarCuenta: () => void;
}

/**
 * Barra superior fija simplificada con iconos de línea minimalistas:
 * Resumen (tablero principal), Cuestionario, Configuración (engranaje) y
 * menú del usuario con Cerrar sesión y Eliminar mi cuenta.
 */
export const TopBar: React.FC<TopBarProps> = ({
  user,
  vistaActiva,
  configAbierta,
  onAbrirResumen,
  onAbrirCuestionario,
  onToggleConfig,
  onCerrarSesion,
  onAbrirEliminarCuenta,
}) => {
  const [errorFoto, setErrorFoto] = useState(false);
  const [menuUsuarioAbierto, setMenuUsuarioAbierto] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const nombreUsuario = user.displayName?.trim() || user.email?.split('@')[0] || 'Estudiante';
  const primerNombre = nombreUsuario.split(' ')[0];
  const inicial = nombreUsuario.charAt(0).toUpperCase();

  // Cerrar el menú del usuario al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!menuUsuarioAbierto) return;

    const manejarClicFuera = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuUsuarioAbierto(false);
      }
    };

    const manejarTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuUsuarioAbierto(false);
      }
    };

    document.addEventListener('mousedown', manejarClicFuera);
    document.addEventListener('keydown', manejarTecla);
    return () => {
      document.removeEventListener('mousedown', manejarClicFuera);
      document.removeEventListener('keydown', manejarTecla);
    };
  }, [menuUsuarioAbierto]);

  return (
    <header className="sticky top-0 z-40 bg-[#382044] border-b-2 border-[#b08d57] shadow-[0_6px_18px_rgba(18,8,26,0.35)]">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 min-h-[60px] flex items-center justify-between gap-2 sm:gap-4">
        {/* Controles principales de estudio */}
        <nav
          aria-label="Navegación principal"
          className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto"
        >
          <button
            type="button"
            onClick={onAbrirResumen}
            aria-current={vistaActiva === 'resumen' ? 'page' : undefined}
            aria-label="Resumen"
            className={`min-h-[44px] min-w-[44px] px-3 sm:px-3.5 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              vistaActiva === 'resumen'
                ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c]'
                : 'bg-transparent text-white border-transparent hover:bg-[#5f2d79] hover:border-[#b08d57]'
            }`}
          >
            <BookOpen
              size={19}
              strokeWidth={1.75}
              className={vistaActiva === 'resumen' ? 'text-[#3b2147]' : 'text-[#d4af37]'}
              aria-hidden="true"
            />
            <span className="hidden md:inline">Resumen</span>
          </button>

          <button
            type="button"
            onClick={onAbrirCuestionario}
            aria-current={vistaActiva === 'cuestionario' ? 'page' : undefined}
            aria-label="Cuestionario"
            className={`min-h-[44px] min-w-[44px] px-3 sm:px-3.5 rounded-xl inline-flex items-center justify-center gap-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              vistaActiva === 'cuestionario'
                ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c]'
                : 'bg-transparent text-white border-transparent hover:bg-[#5f2d79] hover:border-[#b08d57]'
            }`}
          >
            <ClipboardList
              size={19}
              strokeWidth={1.75}
              className={vistaActiva === 'cuestionario' ? 'text-[#3b2147]' : 'text-[#d4af37]'}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Cuestionario</span>
          </button>

          <button
            type="button"
            onClick={onToggleConfig}
            aria-expanded={configAbierta}
            aria-label="Configuración"
            className={`min-h-[44px] min-w-[44px] px-2.5 rounded-xl inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer border ${
              configAbierta
                ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c]'
                : 'bg-transparent text-[#d4af37] border-transparent hover:bg-[#5f2d79] hover:border-[#b08d57]'
            }`}
          >
            <Settings size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </nav>

        {/* Menú desplegable del usuario: Cerrar sesión y Eliminar mi cuenta */}
        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuUsuarioAbierto((prev) => !prev)}
            aria-haspopup="menu"
            aria-expanded={menuUsuarioAbierto}
            aria-label={`Menú de cuenta de ${nombreUsuario}`}
            className={`min-h-[44px] pl-1.5 pr-2.5 py-1 rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer border ${
              menuUsuarioAbierto
                ? 'bg-[#5f2d79] border-[#d4af37]'
                : 'bg-transparent border-transparent hover:bg-[#5f2d79] hover:border-[#b08d57]'
            }`}
          >
            {user.photoURL && !errorFoto ? (
              <img
                src={user.photoURL}
                alt={`Foto de ${nombreUsuario}`}
                referrerPolicy="no-referrer"
                onError={() => setErrorFoto(true)}
                className="w-9 h-9 rounded-full object-cover border-2 border-[#d4af37] shrink-0"
              />
            ) : (
              <div
                aria-hidden="true"
                className="w-9 h-9 rounded-full bg-[#d4af37] text-[#3b2147] font-extrabold text-sm flex items-center justify-center border-2 border-[#b08d57] shrink-0"
              >
                {inicial}
              </div>
            )}
            <span className="hidden lg:inline text-sm font-semibold text-white max-w-[140px] truncate">
              {primerNombre}
            </span>
            <ChevronDown
              size={16}
              strokeWidth={1.85}
              className={`text-[#d4af37] transition-transform ${
                menuUsuarioAbierto ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {menuUsuarioAbierto && (
            <div
              role="menu"
              aria-label="Opciones de cuenta"
              className="absolute right-0 mt-2 w-64 bg-[#382044] border-2 border-[#b08d57] rounded-[15px] shadow-[0_16px_36px_rgba(0,0,0,0.45)] p-2 space-y-1 z-50"
            >
              <div className="px-3 py-2 border-b border-[#b08d57]/40 mb-1">
                <p className="text-sm font-bold text-white truncate">{nombreUsuario}</p>
                {user.email && (
                  <p className="text-xs text-white/70 truncate">{user.email}</p>
                )}
              </div>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuUsuarioAbierto(false);
                  onCerrarSesion();
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-left text-sm font-semibold text-white hover:bg-[#5f2d79] inline-flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <LogOut size={18} strokeWidth={1.75} className="text-[#d4af37] shrink-0" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuUsuarioAbierto(false);
                  onAbrirEliminarCuenta();
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl text-left text-sm font-semibold text-white hover:bg-[#000000] border border-transparent hover:border-[#b08d57] inline-flex items-center gap-2.5 transition-colors cursor-pointer"
              >
                <Trash2 size={18} strokeWidth={1.75} className="text-[#e6c85c] shrink-0" aria-hidden="true" />
                <span>Eliminar mi cuenta</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
