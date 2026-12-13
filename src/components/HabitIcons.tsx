import React from 'react';
import {
  Zap,
  Flag,
  MessageCircle,
  BookOpen,
  Quote,
  Eye,
  Heart,
} from 'lucide-react';
import type { TipoIconoHabito } from '../types';

interface HabitIconProps {
  tipo: TipoIconoHabito;
  className?: string;
  size?: number;
}

/**
 * Iconos de línea delgados en dorado (#d4af37) sobre morado para cada hábito y sección.
 * Incluye el catálogo completo: rayo (1), bandera (2), matriz de 4 cuadrantes (3),
 * dos flechas hacia arriba (4), globo de diálogo (5), tres círculos (6), hacha (7),
 * libro, comillas, ojo (paradigmas), círculos concéntricos (influencia) y corazón (banco emocional).
 */
export const HabitIcon: React.FC<HabitIconProps> = ({
  tipo,
  className = 'text-[#d4af37]',
  size = 24,
}) => {
  const strokeProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  switch (tipo) {
    case 'rayo':
      return <Zap size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;

    case 'bandera':
      return <Flag size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;

    case 'matriz':
      // Matriz de 4 cuadrantes (Eisenhower — Hábito 3)
      return (
        <svg {...strokeProps}>
          <rect x="3" y="3" width="18" height="18" rx="2.5" />
          <line x1="12" y1="3" x2="12" y2="21" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <circle cx="16.5" cy="7.5" r="1.25" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'flechas':
      // Dos flechas hacia arriba (Ganar-ganar — Hábito 4)
      return (
        <svg {...strokeProps}>
          <path d="M8 19V6" />
          <path d="M4.5 9.5L8 6l3.5 3.5" />
          <path d="M16 19V6" />
          <path d="M12.5 9.5L16 6l3.5 3.5" />
        </svg>
      );

    case 'dialogo':
      return <MessageCircle size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;

    case 'sinergia':
      // Tres círculos entrelazados (Sinergia — Hábito 6)
      return (
        <svg {...strokeProps}>
          <circle cx="12" cy="8.2" r="4.6" />
          <circle cx="8.2" cy="14.8" r="4.6" />
          <circle cx="15.8" cy="14.8" r="4.6" />
        </svg>
      );

    case 'hacha':
      // Hacha de línea fina (Afilar el hacha — Hábito 7)
      return (
        <svg {...strokeProps}>
          <path d="M14.5 9.5L5 19" />
          <path d="M13 6.5l4.5 4.5c2.2-1.8 3-4.6 2-7.2-2.6-1-5.4-.2-7.2 2z" />
          <path d="M11.5 8l4.5 4.5" />
        </svg>
      );

    case 'libro':
      return <BookOpen size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;

    case 'comillas':
      return <Quote size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;

    case 'ojo':
      return <Eye size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;

    case 'circulos':
      // Círculos concéntricos (Preocupación e Influencia)
      return (
        <svg {...strokeProps}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'corazon':
      return <Heart size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;

    default:
      return <BookOpen size={size} strokeWidth={1.75} className={className} aria-hidden="true" />;
  }
};
