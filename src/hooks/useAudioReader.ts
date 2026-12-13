import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MATERIAL_COMPLETO, textoLegibleDeBloque } from '../data/parseMaterial';
import {
  dividirEnFrases,
  elegirVozOptima,
  estimarSegundosTexto,
  soportaVoz,
} from '../services/speechService';
import type { PosicionAudio, PreferenciasUsuario } from '../types';

interface SegmentoFrase {
  bloqueId: string;
  texto: string;
  inicioSeg: number;
  duracionSeg: number;
}

/**
 * Hook de lectura en voz alta frase por frase con Web Speech API (speechSynthesis).
 * Evita cortes en capítulos largos, estima duración/progreso, permite saltar ±10 s,
 * cambiar de capítulo, reanudar desde una posición guardada y comenzar con doble clic.
 */
export function useAudioReader(
  voces: SpeechSynthesisVoice[],
  preferencias: PreferenciasUsuario,
  opciones?: {
    onCapituloCompletado?: (capituloId: string) => void;
    onCambioCapituloAuto?: (nuevoCapIdx: number) => void;
    onPosicionCambio?: (pos: PosicionAudio) => void;
    onFinResumenAudio?: () => void;
  }
) {
  const [capituloIndex, setCapituloIndex] = useState(0);
  const [reproduciendo, setReproduciendo] = useState(false);
  const [segmentoIndex, setSegmentoIndex] = useState(0);
  const [bloqueActivoId, setBloqueActivoId] = useState<string | null>(null);
  const [segundosTranscurridos, setSegundosTranscurridos] = useState(0);

  const reproduciendoRef = useRef(false);
  const capituloRef = useRef(0);
  const segmentoRef = useRef(0);
  const generacionRef = useRef(0);
  const vocesRef = useRef(voces);
  const prefsRef = useRef(preferencias);
  const onCompletadoRef = useRef(opciones?.onCapituloCompletado);
  const onCambioAutoRef = useRef(opciones?.onCambioCapituloAuto);
  const onPosicionCambioRef = useRef(opciones?.onPosicionCambio);
  const onFinResumenRef = useRef(opciones?.onFinResumenAudio);

  useEffect(() => {
    vocesRef.current = voces;
  }, [voces]);

  useEffect(() => {
    prefsRef.current = preferencias;
  }, [preferencias]);

  useEffect(() => {
    onCompletadoRef.current = opciones?.onCapituloCompletado;
    onCambioAutoRef.current = opciones?.onCambioCapituloAuto;
    onPosicionCambioRef.current = opciones?.onPosicionCambio;
    onFinResumenRef.current = opciones?.onFinResumenAudio;
  }, [
    opciones?.onCapituloCompletado,
    opciones?.onCambioCapituloAuto,
    opciones?.onPosicionCambio,
    opciones?.onFinResumenAudio,
  ]);

  // Construir segmentos frase por frase para el capítulo activo
  const construirSegmentos = useCallback(
    (capIdx: number, velocidad: number): { segmentos: SegmentoFrase[]; duracionTotal: number } => {
      const cap = MATERIAL_COMPLETO.capitulos[capIdx];
      if (!cap) return { segmentos: [], duracionTotal: 0 };

      const segmentos: SegmentoFrase[] = [];
      let acumulado = 0;

      // Incluir el título del capítulo como primera frase
      const frasesTitulo = dividirEnFrases(cap.titulo);
      for (const frase of frasesTitulo) {
        const dur = estimarSegundosTexto(frase, velocidad);
        segmentos.push({
          bloqueId: cap.id,
          texto: frase,
          inicioSeg: acumulado,
          duracionSeg: dur,
        });
        acumulado += dur;
      }

      // Agregar cada bloque del capítulo dividido en frases
      for (const bloque of cap.bloques) {
        const textoBloque = textoLegibleDeBloque(bloque);
        const frases = dividirEnFrases(textoBloque);
        for (const frase of frases) {
          const dur = estimarSegundosTexto(frase, velocidad);
          segmentos.push({
            bloqueId: bloque.id,
            texto: frase,
            inicioSeg: acumulado,
            duracionSeg: dur,
          });
          acumulado += dur;
        }
      }

      return { segmentos, duracionTotal: acumulado };
    },
    []
  );

  const { segmentos, duracionTotal } = useMemo(
    () => construirSegmentos(capituloIndex, preferencias.velocidad),
    [capituloIndex, preferencias.velocidad, construirSegmentos]
  );

  // Desplazar suavemente hacia el bloque que se está leyendo
  const enfocarBloque = useCallback((bloqueId: string) => {
    const el = document.getElementById(bloqueId);
    if (!el) return;
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
      behavior: reduceMotion ? 'auto' : 'smooth',
      block: 'center',
    });
  }, []);

  const cancelarVoz = useCallback(() => {
    generacionRef.current += 1;
    if (soportaVoz()) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const hablarDesde = useCallback(
    (capIdx: number, segIdx: number) => {
      if (!soportaVoz()) return;

      const { segmentos: lista } = construirSegmentos(capIdx, prefsRef.current.velocidad);
      if (lista.length === 0) return;

      const idxValido = Math.max(0, Math.min(segIdx, lista.length - 1));
      cancelarVoz();
      const miGeneracion = generacionRef.current;

      capituloRef.current = capIdx;
      segmentoRef.current = idxValido;
      reproduciendoRef.current = true;

      setCapituloIndex(capIdx);
      setSegmentoIndex(idxValido);
      setReproduciendo(true);

      const reproducirPaso = (paso: number) => {
        if (miGeneracion !== generacionRef.current || !reproduciendoRef.current) return;

        if (paso >= lista.length) {
          // Marcar este capítulo como escuchado completo
          const capTerminado = MATERIAL_COMPLETO.capitulos[capIdx];
          if (capTerminado) {
            onCompletadoRef.current?.(capTerminado.id);
          }

          // Pasar automáticamente al siguiente capítulo si existe; si era el último, avisar fin del resumen
          if (capIdx + 1 < MATERIAL_COMPLETO.capitulos.length) {
            onCambioAutoRef.current?.(capIdx + 1);
            hablarDesde(capIdx + 1, 0);
          } else {
            reproduciendoRef.current = false;
            setReproduciendo(false);
            setBloqueActivoId(null);
            setSegundosTranscurridos(lista[lista.length - 1]?.inicioSeg ?? 0);
            onFinResumenRef.current?.();
          }
          return;
        }

        const seg = lista[paso];
        segmentoRef.current = paso;
        setSegmentoIndex(paso);
        setBloqueActivoId(seg.bloqueId);
        setSegundosTranscurridos(seg.inicioSeg);
        onPosicionCambioRef.current?.({ capituloIndex: capIdx, segmentoIndex: paso });
        enfocarBloque(seg.bloqueId);

        const utterance = new SpeechSynthesisUtterance(seg.texto);
        const voz = elegirVozOptima(vocesRef.current, prefsRef.current.vozNombre);
        if (voz) {
          utterance.voice = voz;
          utterance.lang = voz.lang;
        } else {
          utterance.lang = 'es-MX';
        }
        utterance.rate = prefsRef.current.velocidad;

        utterance.onend = () => {
          if (miGeneracion !== generacionRef.current || !reproduciendoRef.current) return;
          reproducirPaso(paso + 1);
        };

        utterance.onerror = (ev) => {
          // Ignorar interrupciones intencionales (cancel)
          if (ev.error === 'interrupted' || ev.error === 'canceled') return;
          if (miGeneracion !== generacionRef.current) return;
          reproduciendoRef.current = false;
          setReproduciendo(false);
        };

        window.speechSynthesis.speak(utterance);
      };

      reproducirPaso(idxValido);
    },
    [cancelarVoz, construirSegmentos, enfocarBloque]
  );

  // Actualizar reloj suave mientras reproduce
  useEffect(() => {
    if (!reproduciendo) return;
    const timer = window.setInterval(() => {
      setSegundosTranscurridos((prev) => Math.min(duracionTotal, prev + 0.5));
    }, 500);
    return () => window.clearInterval(timer);
  }, [reproduciendo, duracionTotal]);

  const pausar = useCallback(() => {
    reproduciendoRef.current = false;
    setReproduciendo(false);
    cancelarVoz();
  }, [cancelarVoz]);

  const togglePlay = useCallback(() => {
    if (reproduciendoRef.current) {
      pausar();
    } else {
      hablarDesde(capituloRef.current, segmentoRef.current);
    }
  }, [hablarDesde, pausar]);

  const saltarSegundos = useCallback(
    (delta: number) => {
      const { segmentos: lista, duracionTotal: total } = construirSegmentos(
        capituloRef.current,
        prefsRef.current.velocidad
      );
      if (lista.length === 0) return;

      const objetivoSeg = Math.max(0, Math.min(total, segundosTranscurridos + delta));
      let nuevoIdx = 0;
      for (let i = 0; i < lista.length; i += 1) {
        if (lista[i].inicioSeg <= objetivoSeg) {
          nuevoIdx = i;
        } else {
          break;
        }
      }

      segmentoRef.current = nuevoIdx;
      setSegmentoIndex(nuevoIdx);
      setSegundosTranscurridos(lista[nuevoIdx].inicioSeg);
      setBloqueActivoId(lista[nuevoIdx].bloqueId);

      if (reproduciendoRef.current) {
        hablarDesde(capituloRef.current, nuevoIdx);
      } else {
        enfocarBloque(lista[nuevoIdx].bloqueId);
      }
    },
    [construirSegmentos, enfocarBloque, hablarDesde, segundosTranscurridos]
  );

  const irASegundo = useCallback(
    (objetivoSeg: number) => {
      const { segmentos: lista } = construirSegmentos(
        capituloRef.current,
        prefsRef.current.velocidad
      );
      if (lista.length === 0) return;

      let nuevoIdx = 0;
      for (let i = 0; i < lista.length; i += 1) {
        if (lista[i].inicioSeg <= objetivoSeg) {
          nuevoIdx = i;
        } else {
          break;
        }
      }

      segmentoRef.current = nuevoIdx;
      setSegmentoIndex(nuevoIdx);
      setSegundosTranscurridos(lista[nuevoIdx].inicioSeg);
      setBloqueActivoId(lista[nuevoIdx].bloqueId);

      if (reproduciendoRef.current) {
        hablarDesde(capituloRef.current, nuevoIdx);
      }
    },
    [construirSegmentos, hablarDesde]
  );

  const seleccionarCapitulo = useCallback(
    (nuevoCapIdx: number, iniciarSiPausado = false) => {
      const valido = Math.max(
        0,
        Math.min(nuevoCapIdx, MATERIAL_COMPLETO.capitulos.length - 1)
      );
      capituloRef.current = valido;
      segmentoRef.current = 0;
      setCapituloIndex(valido);
      setSegmentoIndex(0);
      setSegundosTranscurridos(0);

      const cap = MATERIAL_COMPLETO.capitulos[valido];
      if (cap) {
        setBloqueActivoId(cap.id);
        enfocarBloque(cap.id);
      }

      if (reproduciendoRef.current || iniciarSiPausado) {
        hablarDesde(valido, 0);
      }
    },
    [enfocarBloque, hablarDesde]
  );

  const siguienteCapitulo = useCallback(() => {
    const siguiente = (capituloRef.current + 1) % MATERIAL_COMPLETO.capitulos.length;
    seleccionarCapitulo(siguiente, reproduciendoRef.current);
  }, [seleccionarCapitulo]);

  const leerDesdeBloque = useCallback(
    (capIdx: number, bloqueId: string) => {
      const { segmentos: lista } = construirSegmentos(capIdx, prefsRef.current.velocidad);
      const encontrado = lista.findIndex((s) => s.bloqueId === bloqueId);
      hablarDesde(capIdx, encontrado >= 0 ? encontrado : 0);
    },
    [construirSegmentos, hablarDesde]
  );

  const reproducirDesdePosicion = useCallback(
    (capIdx: number, segIdx: number) => {
      const capValido = Math.max(
        0,
        Math.min(capIdx, MATERIAL_COMPLETO.capitulos.length - 1)
      );
      hablarDesde(capValido, Math.max(0, segIdx));
    },
    [hablarDesde]
  );

  const detenerYLimpiar = useCallback(() => {
    reproduciendoRef.current = false;
    setReproduciendo(false);
    setBloqueActivoId(null);
    cancelarVoz();
  }, [cancelarVoz]);

  // Si cambia la voz o velocidad mientras está reproduciendo, reiniciar en la frase actual
  const prevVozRef = useRef(preferencias.vozNombre);
  const prevVelRef = useRef(preferencias.velocidad);
  useEffect(() => {
    if (
      prevVozRef.current !== preferencias.vozNombre ||
      prevVelRef.current !== preferencias.velocidad
    ) {
      prevVozRef.current = preferencias.vozNombre;
      prevVelRef.current = preferencias.velocidad;
      if (reproduciendoRef.current) {
        hablarDesde(capituloRef.current, segmentoRef.current);
      }
    }
  }, [preferencias.vozNombre, preferencias.velocidad, hablarDesde]);

  // Limpiar al desmontar
  useEffect(() => {
    return () => {
      cancelarVoz();
    };
  }, [cancelarVoz]);

  return {
    capituloIndex,
    reproduciendo,
    segmentoIndex,
    totalSegmentos: segmentos.length,
    bloqueActivoId,
    segundosTranscurridos,
    duracionTotal,
    togglePlay,
    pausar,
    saltarSegundos,
    irASegundo,
    seleccionarCapitulo,
    siguienteCapitulo,
    leerDesdeBloque,
    reproducirDesdePosicion,
    detenerYLimpiar,
  };
}
