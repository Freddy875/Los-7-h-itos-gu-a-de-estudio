import React from 'react';
import { RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  mensaje: string;
}

/**
 * Límite de errores global para mostrar una pantalla de recuperación clara en español.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, mensaje: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      mensaje: error?.message || 'Ocurrió un error inesperado en la aplicación.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary capturó un error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#7b3fa0] text-white flex items-center justify-center p-6">
          <div className="tarjeta-habito max-w-lg w-full p-8 text-center space-y-5">
            <h1 className="text-2xl font-bold text-[#d4af37]">
              Algo no salió como esperábamos
            </h1>
            <p className="text-white/90 text-sm leading-relaxed">
              Se presentó un inconveniente al cargar tu sesión o tus datos. Puedes recargar la página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] font-bold transition-colors cursor-pointer"
            >
              <RefreshCw size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>Recargar aplicación</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
