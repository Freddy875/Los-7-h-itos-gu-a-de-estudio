import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Send,
  Volume2,
  Pause,
  BookOpen,
  MessageSquare,
  Loader2,
  Mic,
  Square,
  ChevronDown,
  ChevronUp,
  Minus,
} from 'lucide-react';
import type { MensajeGuia } from '../types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function obtenerSpeechRecognition(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface GuideChatPanelProps {
  abierto: boolean;
  mensajes: MensajeGuia[];
  enviando: boolean;
  error: string | null;
  mensajeHablandoId: string | null;
  onAbrir: () => void;
  onEnviar: (texto: string) => void;
  onAlternarLecturaMensaje: (mensaje: MensajeGuia) => void;
  onIrACapitulo: (capituloId: string) => void;
  onIniciarDictado?: () => void;
  onCerrar: () => void;
}

const SUGERENCIAS_RAPIDAS = [
  '¿De qué trata?',
  '¿Qué capítulos hay?',
  '¿Cómo aplico la proactividad en el trabajo?',
];

const MENSAJE_BIENVENIDA: MensajeGuia = {
  id: 'guia-bienvenida',
  rol: 'guia',
  texto: '¡Hola! Soy tu guía. Pregúntame del libro, de un hábito o de cómo usar el sitio.',
};

/**
 * Ventana flotante compacta, arrastrable y minimizable del chat "Guía de los 7 hábitos".
 * Admite escritura manual y dictado por voz en español, con 3 sugerencias que se comprimen
 * al instante al preguntar o responder.
 */
export const GuideChatPanel: React.FC<GuideChatPanelProps> = ({
  abierto,
  mensajes,
  enviando,
  error,
  mensajeHablandoId,
  onAbrir,
  onEnviar,
  onAlternarLecturaMensaje,
  onIrACapitulo,
  onIniciarDictado,
  onCerrar,
}) => {
  const [entrada, setEntrada] = useState('');
  const [dictando, setDictando] = useState(false);
  const [errorDictado, setErrorDictado] = useState<string | null>(null);
  const [sugerenciasAbiertas, setSugerenciasAbiertas] = useState(() => mensajes.length === 0);

  // Posición libre de la ventana flotante (null = esquina inferior derecha por defecto)
  const [posicion, setPosicion] = useState<{ x: number; y: number } | null>(null);
  const [arrastrando, setArrastrando] = useState(false);

  const panelRef = useRef<HTMLElement | null>(null);
  const finListaRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const textoBaseDictadoRef = useRef('');
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  const detenerDictado = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // Ignorar si ya estaba detenido
      }
      recognitionRef.current = null;
    }
    setDictando(false);
  }, []);

  // Comprimir sugerencias en cuanto hay preguntas, respuestas o envío en curso
  useEffect(() => {
    if (mensajes.length > 0 || enviando) {
      setSugerenciasAbiertas(false);
    }
  }, [mensajes.length, enviando]);

  useEffect(() => {
    if (abierto) {
      finListaRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      detenerDictado();
      setErrorDictado(null);
    }
  }, [mensajes, enviando, abierto, detenerDictado]);

  useEffect(() => {
    return () => {
      detenerDictado();
    };
  }, [detenerDictado]);

  // Mantener la ventana dentro de los límites visibles si cambia el tamaño de la pantalla
  useEffect(() => {
    if (!posicion) return;
    const ajustarLimites = () => {
      const rect = panelRef.current?.getBoundingClientRect();
      const ancho = rect?.width ?? 360;
      const alto = rect?.height ?? 510;
      const margen = 8;
      setPosicion((prev) => {
        if (!prev) return null;
        return {
          x: Math.min(Math.max(margen, prev.x), Math.max(margen, window.innerWidth - ancho - margen)),
          y: Math.min(Math.max(margen, prev.y), Math.max(margen, window.innerHeight - alto - margen)),
        };
      });
    };
    window.addEventListener('resize', ajustarLimites);
    return () => window.removeEventListener('resize', ajustarLimites);
  }, [posicion]);

  // Movimiento libre por arrastre desde la barra de título (mouse y táctil)
  useEffect(() => {
    if (!arrastrando) return;

    const manejarPointerMove = (e: PointerEvent) => {
      const offset = dragOffsetRef.current;
      const rect = panelRef.current?.getBoundingClientRect();
      if (!offset || !rect) return;

      const margen = 8;
      const maxX = Math.max(margen, window.innerWidth - rect.width - margen);
      const maxY = Math.max(margen, window.innerHeight - rect.height - margen);

      const nuevaX = Math.min(Math.max(margen, e.clientX - offset.dx), maxX);
      const nuevaY = Math.min(Math.max(margen, e.clientY - offset.dy), maxY);
      setPosicion({ x: nuevaX, y: nuevaY });
    };

    const manejarPointerUp = () => {
      dragOffsetRef.current = null;
      setArrastrando(false);
    };

    window.addEventListener('pointermove', manejarPointerMove);
    window.addEventListener('pointerup', manejarPointerUp);
    window.addEventListener('pointercancel', manejarPointerUp);
    return () => {
      window.removeEventListener('pointermove', manejarPointerMove);
      window.removeEventListener('pointerup', manejarPointerUp);
      window.removeEventListener('pointercancel', manejarPointerUp);
    };
  }, [arrastrando]);

  if (!abierto) {
    return (
      <button
        type="button"
        onClick={onAbrir}
        aria-label="Abrir chat del guía"
        title="Abrir chat del guía"
        className="fixed bottom-24 lg:bottom-5 right-4 z-40 w-14 h-14 rounded-full bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] border-2 border-[#382044] shadow-[0_10px_28px_rgba(0,0,0,0.45)] inline-flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
      >
        <MessageSquare size={24} strokeWidth={2.1} aria-hidden="true" />
      </button>
    );
  }

  const iniciarArrastre = (e: React.PointerEvent<HTMLDivElement>) => {
    // No iniciar arrastre si se tocó un botón dentro del encabezado
    if ((e.target as HTMLElement | null)?.closest('button')) return;
    const rect = panelRef.current?.getBoundingClientRect();
    if (!rect) return;

    dragOffsetRef.current = {
      dx: e.clientX - rect.left,
      dy: e.clientY - rect.top,
    };
    setPosicion({ x: rect.left, y: rect.top });
    setArrastrando(true);
  };

  const alternarDictado = () => {
    if (dictando) {
      detenerDictado();
      return;
    }

    setErrorDictado(null);
    setSugerenciasAbiertas(false);
    const RecognitionCtor = obtenerSpeechRecognition();
    if (!RecognitionCtor) {
      setErrorDictado(
        'Tu navegador no admite dictado por voz. Puedes escribir tu pregunta o usar Chrome, Edge o Safari.'
      );
      return;
    }

    onIniciarDictado?.();

    try {
      const rec = new RecognitionCtor();
      rec.lang = 'es-MX';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      const baseInicial = entrada.trim();
      textoBaseDictadoRef.current = baseInicial;

      rec.onstart = () => {
        setDictando(true);
      };

      rec.onresult = (event) => {
        let transcrito = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const res = event.results[i];
          if (res && res[0]?.transcript) {
            transcrito += res[0].transcript;
          }
        }
        const limpio = transcrito.trim();
        const combinado = textoBaseDictadoRef.current
          ? `${textoBaseDictadoRef.current} ${limpio}`.trim()
          : limpio;
        setEntrada(combinado.slice(0, 600));
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorDictado(
            'Permite el acceso al micrófono en tu navegador para dictar por voz.'
          );
        } else if (event.error === 'no-speech') {
          setErrorDictado('No se escuchó voz. Intenta dictar de nuevo.');
        } else if (event.error === 'audio-capture') {
          setErrorDictado('No se encontró un micrófono disponible.');
        } else if (event.error !== 'aborted') {
          setErrorDictado('No se pudo completar el dictado. Intenta otra vez.');
        }
        setDictando(false);
        recognitionRef.current = null;
      };

      rec.onend = () => {
        setDictando(false);
        recognitionRef.current = null;
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setDictando(false);
      recognitionRef.current = null;
      setErrorDictado('No se pudo iniciar el micrófono. Revisa los permisos del navegador.');
    }
  };

  const manejarEnvio = (e: React.FormEvent) => {
    e.preventDefault();
    if (dictando) {
      detenerDictado();
    }
    const limpio = entrada.trim();
    if (!limpio || enviando) return;
    setErrorDictado(null);
    setSugerenciasAbiertas(false);
    setEntrada('');
    onEnviar(limpio);
  };

  const bienvenidaHablando = mensajeHablandoId === MENSAJE_BIENVENIDA.id;

  const estiloPosicion: React.CSSProperties | undefined = posicion
    ? { left: `${posicion.x}px`, top: `${posicion.y}px`, right: 'auto', bottom: 'auto' }
    : undefined;

  return (
    <aside
      ref={panelRef}
      style={estiloPosicion}
      aria-label="Chat Guía de los 7 hábitos"
      className={`fixed z-50 w-[calc(100vw-2rem)] sm:w-[375px] h-[510px] max-h-[76vh] bg-[#382044] border-2 border-[#d4af37] rounded-[18px] shadow-[0_18px_44px_rgba(0,0,0,0.55)] flex flex-col overflow-hidden ${
        posicion ? '' : 'bottom-4 right-4'
      }`}
    >
      {/* Encabezado arrastrable con un único botón de reducir (_) */}
      <div
        onPointerDown={iniciarArrastre}
        title="Arrastra para mover el chat"
        className={`px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 select-none touch-none border-b border-[#b08d57]/70 ${
          arrastrando ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <MessageSquare
            size={18}
            strokeWidth={1.85}
            className="text-[#d4af37] shrink-0"
            aria-hidden="true"
          />
          <h2 className="text-sm sm:text-base font-extrabold text-[#d4af37] truncate">
            Guía de los 7 hábitos
          </h2>
        </div>

        <button
          type="button"
          onClick={() => {
            detenerDictado();
            onCerrar();
          }}
          aria-label="Reducir chat del guía"
          title="Reducir"
          className="w-9 h-9 rounded-full border border-[#b08d57] inline-flex items-center justify-center text-[#d4af37] hover:bg-[#5f2d79] transition-colors cursor-pointer shrink-0"
        >
          <Minus size={17} strokeWidth={2.1} aria-hidden="true" />
        </button>
      </div>

      {/* Historial compacto */}
          <div className="flex-1 overflow-y-auto px-3.5 py-3.5 space-y-3">
            {/* Mensaje de bienvenida fijo con su botón de bocina / pausa */}
            <div className="flex flex-col items-start">
              <div className="max-w-[94%] bg-[#5f2d79] text-white border border-[#b08d57] rounded-2xl px-3.5 py-3 text-sm leading-relaxed flex items-start gap-2.5">
                <p className="flex-1 font-semibold">{MENSAJE_BIENVENIDA.texto}</p>
                <button
                  type="button"
                  onClick={() => onAlternarLecturaMensaje(MENSAJE_BIENVENIDA)}
                  aria-label={
                    bienvenidaHablando
                      ? 'Pausar lectura de bienvenida'
                      : 'Escuchar mensaje de bienvenida'
                  }
                  title={bienvenidaHablando ? 'Pausar' : 'Escuchar'}
                  className={`w-9 h-9 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    bienvenidaHablando
                      ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c]'
                      : 'bg-[#382044] text-[#d4af37] border-[#b08d57] hover:bg-[#492a59]'
                  }`}
                >
                  {bienvenidaHablando ? (
                    <Pause size={15} strokeWidth={2.2} aria-hidden="true" />
                  ) : (
                    <Volume2 size={15} strokeWidth={1.9} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Mensajes de la sesión */}
            {mensajes.map((m) => {
              const esUsuario = m.rol === 'usuario';
              const hablando = mensajeHablandoId === m.id;

              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${esUsuario ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      esUsuario
                        ? 'bg-[#d4af37] text-[#3b2147] font-semibold'
                        : 'bg-[#5f2d79] text-white border border-[#b08d57]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <p className="flex-1 whitespace-pre-line">{m.texto}</p>
                      {!esUsuario && (
                        <button
                          type="button"
                          onClick={() => onAlternarLecturaMensaje(m)}
                          aria-label={
                            hablando
                              ? 'Pausar lectura de esta respuesta'
                              : 'Escuchar esta respuesta en voz alta'
                          }
                          title={hablando ? 'Pausar' : 'Escuchar'}
                          className={`w-9 h-9 rounded-full border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                            hablando
                              ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c]'
                              : 'bg-[#382044] text-[#d4af37] border-[#b08d57] hover:bg-[#492a59]'
                          }`}
                        >
                          {hablando ? (
                            <Pause size={15} strokeWidth={2.2} aria-hidden="true" />
                          ) : (
                            <Volume2 size={15} strokeWidth={1.9} aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>

                    {!esUsuario && m.capituloId && (
                      <div className="mt-2 pt-2 border-t border-[#b08d57]/40">
                        <button
                          type="button"
                          onClick={() => onIrACapitulo(m.capituloId!)}
                          className="min-h-[36px] px-3 rounded-lg bg-[#d4af37] hover:bg-[#e6c85c] text-[#3b2147] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <BookOpen size={14} strokeWidth={2} aria-hidden="true" />
                          <span>Ir al capítulo</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {enviando && (
              <div className="flex items-center gap-2 text-xs text-[#e6c85c] px-1">
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                <span>El guía está respondiendo...</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="bg-[#000000] border border-[#d4af37] rounded-xl px-3 py-2 text-xs text-white"
              >
                {error}
              </div>
            )}

            <div ref={finListaRef} />
          </div>

          {/* 3 sugerencias rápidas: se comprimen al instante al preguntar o responder */}
          <div className="px-3.5 py-2 border-t border-[#b08d57]/40 shrink-0">
            {!sugerenciasAbiertas ? (
              <button
                type="button"
                onClick={() => setSugerenciasAbiertas(true)}
                aria-expanded={false}
                className="w-full min-h-[30px] px-2.5 py-1 rounded-lg hover:bg-[#5f2d79]/70 text-xs font-semibold text-[#e6c85c] inline-flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span>Ver preguntas sugeridas</span>
                <ChevronUp size={15} strokeWidth={2} className="text-[#d4af37]" aria-hidden="true" />
              </button>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-white/70">
                    Preguntas sugeridas
                  </span>
                  <button
                    type="button"
                    onClick={() => setSugerenciasAbiertas(false)}
                    aria-expanded={true}
                    aria-label="Ocultar preguntas sugeridas"
                    className="px-2 py-0.5 rounded-md hover:bg-[#5f2d79]/70 text-[11px] font-semibold text-[#e6c85c] inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Ocultar</span>
                    <ChevronDown size={14} strokeWidth={2} className="text-[#d4af37]" aria-hidden="true" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SUGERENCIAS_RAPIDAS.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      disabled={enviando}
                      onClick={() => {
                        if (dictando) detenerDictado();
                        setSugerenciasAbiertas(false);
                        onEnviar(sug);
                      }}
                      className="min-h-[32px] px-3 py-1 rounded-full bg-[#382044] hover:bg-[#5f2d79] disabled:opacity-50 border border-[#b08d57] text-xs font-semibold text-[#e6c85c] text-left transition-colors cursor-pointer"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Aviso breve de dictado activo o error de micrófono */}
          {(dictando || errorDictado) && (
            <div
              role={errorDictado ? 'alert' : 'status'}
              aria-live="polite"
              className={`px-3.5 py-1.5 border-t text-xs font-semibold flex items-center gap-2 shrink-0 ${
                errorDictado
                  ? 'bg-[#000000] border-[#d4af37] text-white'
                  : 'bg-[#5f2d79]/80 border-[#b08d57]/60 text-[#e6c85c]'
              }`}
            >
              {dictando && !errorDictado && (
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-[#d4af37] animate-pulse motion-reduce:animate-none shrink-0"
                />
              )}
              <span>
                {errorDictado ?? 'Escuchando... habla tu pregunta y pulsa detener o enviar.'}
              </span>
            </div>
          )}

          {/* Campo de texto, botón de dictado por voz y botón circular de envío */}
          <form
            onSubmit={manejarEnvio}
            className="p-3 border-t border-[#b08d57]/60 flex items-center gap-2 shrink-0"
          >
            <label htmlFor="input-guia" className="sr-only">
              Escribe o dicta tu pregunta para el guía
            </label>
            <input
              id="input-guia"
              type="text"
              value={entrada}
              onChange={(e) => {
                const val = e.target.value;
                setEntrada(val);
                if (val.trim().length > 0 && sugerenciasAbiertas) {
                  setSugerenciasAbiertas(false);
                }
                if (errorDictado) setErrorDictado(null);
              }}
              maxLength={600}
              placeholder={dictando ? 'Escuchando...' : 'Escribe o dicta tu pregunta...'}
              className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#5f2d79] text-white placeholder:text-white/60 text-sm border-2 border-[#b08d57] focus:border-[#e6c85c]"
            />
            <button
              type="button"
              disabled={enviando}
              onClick={alternarDictado}
              aria-pressed={dictando}
              aria-label={dictando ? 'Detener dictado por voz' : 'Dictar pregunta por voz'}
              title={dictando ? 'Detener dictado' : 'Dictar por voz'}
              className={`w-11 h-11 rounded-full border inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-45 ${
                dictando
                  ? 'bg-[#d4af37] text-[#3b2147] border-[#e6c85c] ring-2 ring-[#e6c85c]/60'
                  : 'bg-[#382044] text-[#d4af37] border-[#b08d57] hover:bg-[#5f2d79]'
              }`}
            >
              {dictando ? (
                <Square size={15} strokeWidth={2.2} aria-hidden="true" />
              ) : (
                <Mic size={17} strokeWidth={1.9} aria-hidden="true" />
              )}
            </button>
            <button
              type="submit"
              disabled={!entrada.trim() || enviando}
              aria-label="Enviar pregunta"
              className="w-11 h-11 rounded-full bg-[#382044] hover:bg-[#d4af37] hover:text-[#3b2147] disabled:opacity-45 text-[#d4af37] border border-[#b08d57] inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Send size={17} strokeWidth={1.9} aria-hidden="true" />
            </button>
      </form>
    </aside>
  );
};
