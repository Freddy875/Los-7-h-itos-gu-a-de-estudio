import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteUser,
  getRedirectResult,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth, googleProvider } from './firebaseConfig';
import {
  asegurarPerfilUsuario,
  cargarAvanceLocal,
  cargarPosicionLocal,
  cargarPreferenciasLocales,
  eliminarDatosUsuarioFirestore,
  guardarAvanceLocal,
  guardarCapitulosCompletados,
  guardarIntentoUsuario,
  guardarPosicionAudio,
  guardarPosicionLocal,
  guardarPreferenciasLocales,
  guardarPreferenciasUsuario,
  guardarUltimoCapituloLeido,
  limpiarAlmacenamientoLocal,
  obtenerIntentosUsuario,
  POSICION_AUDIO_DEFECTO,
  PREFERENCIAS_DEFECTO,
} from './services/firestoreService';
import { generarCuestionario, preguntarAlGuia } from './services/apiService';
import { elegirVozOptima, soportaVoz } from './services/speechService';
import { useAudioReader } from './hooks/useAudioReader';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthScreen } from './components/AuthScreen';
import { TopBar } from './components/TopBar';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { QuizView } from './components/QuizView';
import { QuizResultsView } from './components/QuizResultsView';
import { ChapterMenuView } from './components/ChapterMenuView';
import { ChapterReaderView } from './components/ChapterReaderView';
import { SettingsPanel } from './components/SettingsPanel';
import { GuideChatPanel } from './components/GuideChatPanel';
import { DeleteAccountModal } from './components/DeleteAccountModal';
import { AllChaptersCompletedModal } from './components/AllChaptersCompletedModal';
import { MATERIAL_COMPLETO } from './data/parseMaterial';
import type {
  IntentoCuestionario,
  MensajeGuia,
  PosicionAudio,
  PreferenciasUsuario,
  PreguntaCuestionario,
  VistaActiva,
} from './types';

function AppContenido() {
  // Estado de autenticación con Google
  const [authLista, setAuthLista] = useState(false);
  const [usuario, setUsuario] = useState<User | null>(null);
  const [autenticando, setAutenticando] = useState(false);
  const [errorAuth, setErrorAuth] = useState<string | null>(null);
  const [mensajeInfoAuth, setMensajeInfoAuth] = useState<string | null>(null);

  // Diálogo de eliminación de cuenta y diálogo de capítulos completados
  const [modalEliminarAbierto, setModalEliminarAbierto] = useState(false);
  const [eliminandoCuenta, setEliminandoCuenta] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null);
  const [modalTodosCompletosAbierto, setModalTodosCompletosAbierto] = useState(false);

  // Vistas y paneles activos
  const [vistaActiva, setVistaActiva] = useState<VistaActiva>('cuestionario');
  // null = menú interactivo de capítulos; 0..10 = modo lectura de ese capítulo
  const [capituloAbiertoIndex, setCapituloAbiertoIndex] = useState<number | null>(null);
  const [reproductorAbierto, setReproductorAbierto] = useState(false);
  const [chatAbierto, setChatAbierto] = useState(false);
  const [configAbierta, setConfigAbierta] = useState(false);

  // Cuestionario e historial del usuario
  const [preguntas, setPreguntas] = useState<PreguntaCuestionario[]>([]);
  const [origenPreguntas, setOrigenPreguntas] = useState<'gemini' | 'respaldo'>('gemini');
  const [cargandoQuiz, setCargandoQuiz] = useState(false);
  const [quizKey, setQuizKey] = useState(0);
  const [puntajeUltimo, setPuntajeUltimo] = useState(0);
  const [puntajeAnterior, setPuntajeAnterior] = useState<number | null>(null);
  const [guardandoIntento, setGuardandoIntento] = useState(false);
  const [intentos, setIntentos] = useState<IntentoCuestionario[]>([]);

  // Preferencias, avance de capítulos y voces del navegador
  const [preferencias, setPreferencias] = useState<PreferenciasUsuario>(
    cargarPreferenciasLocales
  );
  const [capitulosCompletados, setCapitulosCompletados] = useState<string[]>(
    cargarAvanceLocal
  );
  const [ultimoCapituloLeido, setUltimoCapituloLeido] = useState<number>(
    () => cargarPosicionLocal().ultimoCapituloLeido
  );
  const [ultimaPosicionAudio, setUltimaPosicionAudio] = useState<PosicionAudio>(
    () => cargarPosicionLocal().ultimaPosicionAudio
  );
  const [voces, setVoces] = useState<SpeechSynthesisVoice[]>([]);

  // Chat "Preguntar al guía" (contexto de sesión)
  const [mensajesGuia, setMensajesGuia] = useState<MensajeGuia[]>([]);
  const [enviandoGuia, setEnviandoGuia] = useState(false);
  const [errorGuia, setErrorGuia] = useState<string | null>(null);
  const [mensajeHablandoId, setMensajeHablandoId] = useState<string | null>(null);

  const debouncePrefsRef = useRef<number | null>(null);
  const debounceAudioPosRef = useRef<number | null>(null);
  const usuarioRef = useRef<User | null>(null);
  const eliminandoRef = useRef(false);
  const ultimaPosicionAudioRef = useRef<PosicionAudio>(ultimaPosicionAudio);

  useEffect(() => {
    usuarioRef.current = usuario;
  }, [usuario]);

  useEffect(() => {
    ultimaPosicionAudioRef.current = ultimaPosicionAudio;
  }, [ultimaPosicionAudio]);

  useEffect(() => {
    return () => {
      if (debouncePrefsRef.current) window.clearTimeout(debouncePrefsRef.current);
      if (debounceAudioPosRef.current) window.clearTimeout(debounceAudioPosRef.current);
    };
  }, []);

  const ultimoCapituloId =
    MATERIAL_COMPLETO.capitulos[MATERIAL_COMPLETO.capitulos.length - 1]?.id ?? '';

  // Persistir avance de capítulos completados en Firestore y localStorage;
  // si ya se completaron todos los capítulos, preguntar si desea repetir el cuestionario
  const marcarCapituloCompletado = useCallback(
    (capituloId: string) => {
      setCapitulosCompletados((prev) => {
        const yaEstaba = prev.includes(capituloId);
        const actualizado = yaEstaba ? prev : [...prev, capituloId];

        if (!yaEstaba) {
          guardarAvanceLocal(actualizado);
          const uid = usuarioRef.current?.uid;
          if (uid && !eliminandoRef.current) {
            void guardarCapitulosCompletados(uid, actualizado).catch((err) => {
              console.error('No se pudo guardar el avance en Firestore:', err);
            });
          }
        }

        const todosAhora = MATERIAL_COMPLETO.capitulos.every((c) => actualizado.includes(c.id));
        const todosAntes = MATERIAL_COMPLETO.capitulos.every((c) => prev.includes(c.id));
        if (todosAhora && (!todosAntes || capituloId === ultimoCapituloId)) {
          window.setTimeout(() => {
            setModalTodosCompletosAbierto(true);
          }, 150);
        }

        return actualizado;
      });
    },
    [ultimoCapituloId]
  );

  const alternarCapituloCompletado = useCallback((capituloId: string) => {
    setCapitulosCompletados((prev) => {
      const existe = prev.includes(capituloId);
      const actualizado = existe
        ? prev.filter((id) => id !== capituloId)
        : [...prev, capituloId];
      guardarAvanceLocal(actualizado);
      const uid = usuarioRef.current?.uid;
      if (uid && !eliminandoRef.current) {
        void guardarCapitulosCompletados(uid, actualizado).catch((err) => {
          console.error('No se pudo actualizar el avance en Firestore:', err);
        });
      }

      const todosAhora = MATERIAL_COMPLETO.capitulos.every((c) => actualizado.includes(c.id));
      const todosAntes = MATERIAL_COMPLETO.capitulos.every((c) => prev.includes(c.id));
      if (todosAhora && !todosAntes) {
        window.setTimeout(() => {
          setModalTodosCompletosAbierto(true);
        }, 150);
      }

      return actualizado;
    });
  }, []);

  // Guardar último capítulo abierto en modo lectura (localStorage + Firestore)
  const registrarUltimoCapituloLeido = useCallback((capIdx: number) => {
    const valido = Math.max(
      0,
      Math.min(capIdx, MATERIAL_COMPLETO.capitulos.length - 1)
    );
    setUltimoCapituloLeido(valido);
    guardarPosicionLocal({ ultimoCapituloLeido: valido });
    const uid = usuarioRef.current?.uid;
    if (uid && !eliminandoRef.current) {
      void guardarUltimoCapituloLeido(uid, valido).catch((err) => {
        console.error('No se pudo guardar el último capítulo leído en Firestore:', err);
      });
    }
  }, []);

  // Guardar posición exacta del audio de inmediato (al pausar, cerrar o cambiar capítulo)
  const persistirPosicionAudioInmediata = useCallback((pos: PosicionAudio) => {
    if (debounceAudioPosRef.current) {
      window.clearTimeout(debounceAudioPosRef.current);
      debounceAudioPosRef.current = null;
    }
    setUltimaPosicionAudio(pos);
    ultimaPosicionAudioRef.current = pos;
    guardarPosicionLocal({ ultimaPosicionAudio: pos });
    const uid = usuarioRef.current?.uid;
    if (uid && !eliminandoRef.current) {
      void guardarPosicionAudio(uid, pos).catch((err) => {
        console.error('No se pudo guardar la posición de audio en Firestore:', err);
      });
    }
  }, []);

  // Guardar posición del audio durante reproducción con debounce para cuidar la cuota de Firestore
  const manejarPosicionAudioCambio = useCallback((pos: PosicionAudio) => {
    setUltimaPosicionAudio(pos);
    ultimaPosicionAudioRef.current = pos;
    guardarPosicionLocal({ ultimaPosicionAudio: pos });

    const uid = usuarioRef.current?.uid;
    if (!uid || eliminandoRef.current) return;

    if (debounceAudioPosRef.current) {
      window.clearTimeout(debounceAudioPosRef.current);
    }
    debounceAudioPosRef.current = window.setTimeout(() => {
      debounceAudioPosRef.current = null;
      const uidActual = usuarioRef.current?.uid;
      if (uidActual && !eliminandoRef.current) {
        void guardarPosicionAudio(uidActual, pos).catch((err) => {
          console.error('No se pudo sincronizar la posición de audio en Firestore:', err);
        });
      }
    }, 2000);
  }, []);

  // Sincronizar capítulo visible cuando el reproductor avanza automáticamente al siguiente
  const manejarCambioCapituloAutoAudio = useCallback(
    (nuevoCapIdx: number) => {
      setCapituloAbiertoIndex((prev) => (prev !== null ? nuevoCapIdx : prev));
      registrarUltimoCapituloLeido(nuevoCapIdx);
    },
    [registrarUltimoCapituloLeido]
  );

  // Motor de lectura en voz alta del resumen
  const audio = useAudioReader(voces, preferencias, {
    onCapituloCompletado: marcarCapituloCompletado,
    onCambioCapituloAuto: manejarCambioCapituloAutoAudio,
    onPosicionCambio: manejarPosicionAudioCambio,
    onFinResumenAudio: () => {
      setModalTodosCompletosAbierto(true);
    },
  });

  // Cargar voces del navegador (Web Speech API)
  useEffect(() => {
    if (!soportaVoz()) return;
    const cargarVoces = () => {
      const disponibles = window.speechSynthesis.getVoices();
      if (disponibles.length > 0) {
        setVoces(disponibles);
      }
    };
    cargarVoces();
    window.speechSynthesis.onvoiceschanged = cargarVoces;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  // Extraer las preguntas recientes de los últimos intentos para no repetirlas
  const recopilarPreguntasRecientes = useCallback((lista: IntentoCuestionario[]): string[] => {
    return lista.slice(0, 5).flatMap((i) => i.preguntas).slice(0, 30);
  }, []);

  // Iniciar un cuestionario nuevo de 6 preguntas
  const iniciarNuevoCuestionario = useCallback(
    async (intentosBase: IntentoCuestionario[]) => {
      setVistaActiva('cuestionario');
      setCapituloAbiertoIndex(null);
      setCargandoQuiz(true);
      const evitar = recopilarPreguntasRecientes(intentosBase);
      const resultado = await generarCuestionario(evitar);
      setPreguntas(resultado.preguntas);
      setOrigenPreguntas(resultado.origen);
      setQuizKey((k) => k + 1);
      setCargandoQuiz(false);
    },
    [recopilarPreguntasRecientes]
  );

  // Resolver posible resultado de signInWithRedirect y escuchar cambios de sesión
  useEffect(() => {
    getRedirectResult(auth).catch((err) => {
      console.error('Error al completar inicio con redirección:', err);
    });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUsuario(user);
      setAuthLista(true);

      if (!user) {
        if (debouncePrefsRef.current) window.clearTimeout(debouncePrefsRef.current);
        if (debounceAudioPosRef.current) window.clearTimeout(debounceAudioPosRef.current);
        setIntentos([]);
        setPreguntas([]);
        setMensajesGuia([]);
        setCapitulosCompletados([]);
        setUltimoCapituloLeido(0);
        setUltimaPosicionAudio(POSICION_AUDIO_DEFECTO);
        setCapituloAbiertoIndex(null);
        setReproductorAbierto(false);
        setChatAbierto(false);
        setConfigAbierta(false);
        setModalEliminarAbierto(false);
        setModalTodosCompletosAbierto(false);
        setPuntajeAnterior(null);
        return;
      }

      // Evitar recrear el documento mientras se elimina la cuenta
      if (eliminandoRef.current) return;

      setMensajeInfoAuth(null);

      try {
        const perfil = await asegurarPerfilUsuario(user);
        setPreferencias(perfil.preferencias);
        setCapitulosCompletados(perfil.capitulosCompletados);
        setUltimoCapituloLeido(perfil.ultimoCapituloLeido);
        setUltimaPosicionAudio(perfil.ultimaPosicionAudio);
      } catch (err) {
        console.error('Error al asegurar perfil en Firestore:', err);
      }

      let historial: IntentoCuestionario[] = [];
      try {
        historial = await obtenerIntentosUsuario(user.uid);
        setIntentos(historial);
      } catch (err) {
        console.error('Error al cargar intentos previos:', err);
      }

      // Al iniciar sesión, lo primero siempre es el cuestionario de 6 preguntas
      await iniciarNuevoCuestionario(historial);
    });

    return () => unsubscribe();
  }, [iniciarNuevoCuestionario]);

  // Detener lectura de una respuesta del guía
  const detenerVozGuia = useCallback(() => {
    setMensajeHablandoId(null);
    if (soportaVoz()) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Autenticación con Google (popup con respaldo automático de redirect si se bloquea)
  const manejarAccesoGoogle = async () => {
    setErrorAuth(null);
    setMensajeInfoAuth(null);
    setAutenticando(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const codigo =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code: string }).code)
          : '';

      if (
        codigo === 'auth/popup-blocked' ||
        codigo === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirError) {
          console.error('Error en signInWithRedirect:', redirError);
          setErrorAuth('No se pudo abrir el inicio de sesión con Google en este navegador.');
        }
      } else if (codigo === 'auth/popup-closed-by-user') {
        setErrorAuth('Cerraste la ventana de Google antes de terminar. Intenta de nuevo.');
      } else if (codigo === 'auth/unauthorized-domain') {
        setErrorAuth(
          'Este dominio aún no está autorizado en Firebase Authentication. Agrégalo en Consola de Firebase > Authentication > Settings > Dominios autorizados.'
        );
      } else {
        setErrorAuth('No se pudo iniciar sesión con Google. Revisa tu conexión e intenta de nuevo.');
      }
    } finally {
      setAutenticando(false);
    }
  };

  // Cerrar sesión: detiene audio, cierra chat y vuelve a la pantalla de acceso
  const manejarCerrarSesion = async () => {
    audio.detenerYLimpiar();
    detenerVozGuia();
    setReproductorAbierto(false);
    setChatAbierto(false);
    setConfigAbierta(false);
    setMensajeInfoAuth(null);
    await signOut(auth);
  };

  // Eliminar cuenta y todos los datos asociados en Firestore, Auth y localStorage
  const manejarEliminarCuenta = async () => {
    const userActual = auth.currentUser;
    if (!userActual) return;

    setErrorEliminar(null);
    setEliminandoCuenta(true);
    eliminandoRef.current = true;
    if (debouncePrefsRef.current) window.clearTimeout(debouncePrefsRef.current);
    if (debounceAudioPosRef.current) window.clearTimeout(debounceAudioPosRef.current);

    audio.detenerYLimpiar();
    detenerVozGuia();
    setReproductorAbierto(false);
    setChatAbierto(false);
    setConfigAbierta(false);

    try {
      // 1. Borrar todos los documentos de users/{uid}/intentos y luego users/{uid}
      await eliminarDatosUsuarioFirestore(userActual.uid);

      // 2. Eliminar usuario de Firebase Authentication (reautenticando si expiró la sesión reciente)
      try {
        await deleteUser(userActual);
      } catch (authError: unknown) {
        const codigo =
          authError && typeof authError === 'object' && 'code' in authError
            ? String((authError as { code: string }).code)
            : '';

        if (codigo === 'auth/requires-recent-login') {
          await reauthenticateWithPopup(userActual, googleProvider);
          await deleteUser(userActual);
        } else {
          throw authError;
        }
      }

      // 3. Limpiar localStorage y regresar a la pantalla de acceso con mensaje claro
      limpiarAlmacenamientoLocal();
      setPreferencias(PREFERENCIAS_DEFECTO);
      setCapitulosCompletados([]);
      setUltimoCapituloLeido(0);
      setUltimaPosicionAudio(POSICION_AUDIO_DEFECTO);
      setIntentos([]);
      setMensajesGuia([]);
      setModalEliminarAbierto(false);
      setMensajeInfoAuth('Tu cuenta se eliminó');
    } catch (err: unknown) {
      const codigo =
        err && typeof err === 'object' && 'code' in err
          ? String((err as { code: string }).code)
          : '';
      if (codigo === 'auth/popup-closed-by-user') {
        setErrorEliminar(
          'Cerraste la ventana de verificación de Google. Vuelve a confirmar para terminar de eliminar tu cuenta.'
        );
      } else {
        setErrorEliminar(
          'No se pudo completar la eliminación de la cuenta. Intenta de nuevo en unos momentos.'
        );
      }
      console.error('Error al eliminar cuenta:', err);
    } finally {
      eliminandoRef.current = false;
      setEliminandoCuenta(false);
    }
  };

  // Reproducir una respuesta del guía usando la voz y velocidad configuradas
  const reproducirMensajeGuia = useCallback(
    (mensaje: MensajeGuia) => {
      if (!soportaVoz()) return;
      audio.pausar();
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(mensaje.texto);
      const voz = elegirVozOptima(voces, preferencias.vozNombre);
      if (voz) {
        utterance.voice = voz;
        utterance.lang = voz.lang;
      } else {
        utterance.lang = 'es-MX';
      }
      utterance.rate = preferencias.velocidad;
      utterance.onend = () => setMensajeHablandoId((id) => (id === mensaje.id ? null : id));
      utterance.onerror = () => setMensajeHablandoId((id) => (id === mensaje.id ? null : id));

      setMensajeHablandoId(mensaje.id);
      window.speechSynthesis.speak(utterance);
    },
    [audio, preferencias.velocidad, preferencias.vozNombre, voces]
  );

  const alternarLecturaMensajeGuia = useCallback(
    (mensaje: MensajeGuia) => {
      if (mensajeHablandoId === mensaje.id) {
        detenerVozGuia();
      } else {
        reproducirMensajeGuia(mensaje);
      }
    },
    [detenerVozGuia, mensajeHablandoId, reproducirMensajeGuia]
  );

  // Finalizar cuestionario y guardar el intento en Firestore
  const manejarTerminarQuiz = async (puntaje: number) => {
    const anterior = intentos.length > 0 ? intentos[0].puntaje : null;
    setPuntajeAnterior(anterior);
    setPuntajeUltimo(puntaje);
    setVistaActiva('resultados');

    if (!usuario) return;
    setGuardandoIntento(true);
    try {
      const nuevoIntento = await guardarIntentoUsuario(usuario.uid, {
        puntaje,
        origen: origenPreguntas,
        preguntas: preguntas.map((p) => p.pregunta),
        capitulos: preguntas.map((p) => p.capitulo),
      });
      setIntentos((prev) => [nuevoIntento, ...prev]);
    } catch (err) {
      console.error('Error al guardar el intento en Firestore:', err);
    } finally {
      setGuardandoIntento(false);
    }
  };

  // Guardar preferencias en localStorage al instante y en Firestore con debounce
  const manejarCambiarPreferencias = (nuevas: PreferenciasUsuario) => {
    setPreferencias(nuevas);
    guardarPreferenciasLocales(nuevas);

    if (!usuario) return;
    if (debouncePrefsRef.current) {
      window.clearTimeout(debouncePrefsRef.current);
    }
    debouncePrefsRef.current = window.setTimeout(() => {
      void guardarPreferenciasUsuario(usuario.uid, nuevas).catch((err) => {
        console.error('No se pudieron guardar preferencias en Firestore:', err);
      });
    }, 600);
  };

  // Ir a la pantalla principal del resumen (tablero con portada, Escuchar/Leer y lista de capítulos) sin iniciar audio
  const irAlResumenPrincipal = () => {
    if (audio.reproduciendo) {
      persistirPosicionAudioInmediata(ultimaPosicionAudioRef.current);
      audio.pausar();
    }
    setVistaActiva('resumen');
    setCapituloAbiertoIndex(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Botón único "Escuchar" del resumen: abre el reproductor y continúa desde donde se quedó
  const manejarEscucharResumen = () => {
    detenerVozGuia();
    const pos = ultimaPosicionAudioRef.current;
    const capIdx = Math.max(
      0,
      Math.min(pos.capituloIndex, MATERIAL_COMPLETO.capitulos.length - 1)
    );
    const segIdx = Math.max(0, pos.segmentoIndex);
    setVistaActiva('resumen');
    setCapituloAbiertoIndex(capIdx);
    registrarUltimoCapituloLeido(capIdx);
    setReproductorAbierto(true);
    window.setTimeout(() => {
      audio.reproducirDesdePosicion(capIdx, segIdx);
    }, 40);
  };

  // Botón único "Leer" del resumen: abre el modo lectura en el último capítulo leído (o el 1)
  const manejarLeerResumen = () => {
    const capIdx = Math.max(
      0,
      Math.min(ultimoCapituloLeido, MATERIAL_COMPLETO.capitulos.length - 1)
    );
    setVistaActiva('resumen');
    setCapituloAbiertoIndex(capIdx);
    registrarUltimoCapituloLeido(capIdx);
  };

  // Botón "Escuchar / Pausar" dentro de la vista de un capítulo específico
  const manejarEscucharCapitulo = (capIdx: number) => {
    if (reproductorAbierto && audio.reproduciendo && audio.capituloIndex === capIdx) {
      persistirPosicionAudioInmediata(ultimaPosicionAudioRef.current);
      audio.pausar();
      return;
    }

    detenerVozGuia();
    setVistaActiva('resumen');
    setCapituloAbiertoIndex(capIdx);
    registrarUltimoCapituloLeido(capIdx);
    setReproductorAbierto(true);

    const posGuardada = ultimaPosicionAudioRef.current;
    const retomarSeg =
      posGuardada.capituloIndex === capIdx && posGuardada.segmentoIndex > 0
        ? posGuardada.segmentoIndex
        : 0;

    window.setTimeout(() => {
      if (retomarSeg > 0) {
        audio.reproducirDesdePosicion(capIdx, retomarSeg);
      } else {
        audio.seleccionarCapitulo(capIdx, true);
      }
    }, 40);
  };

  // Cambiar de capítulo dentro del modo lectura
  const manejarCambiarCapituloLectura = (nuevoIdx: number) => {
    setCapituloAbiertoIndex(nuevoIdx);
    registrarUltimoCapituloLeido(nuevoIdx);
    if (reproductorAbierto) {
      persistirPosicionAudioInmediata({ capituloIndex: nuevoIdx, segmentoIndex: 0 });
      audio.seleccionarCapitulo(nuevoIdx, audio.reproduciendo);
    }
  };

  // Doble clic en un párrafo del capítulo -> abre reproductor y lee desde ahí
  const manejarDobleClicBloque = (capituloIndex: number, bloqueId: string) => {
    detenerVozGuia();
    setReproductorAbierto(true);
    audio.leerDesdeBloque(capituloIndex, bloqueId);
  };

  // Enviar pregunta al guía (Gemini)
  const manejarEnviarGuia = async (texto: string) => {
    setErrorGuia(null);
    const msgUsuario: MensajeGuia = {
      id: `u-${Date.now()}`,
      rol: 'usuario',
      texto,
    };
    const historialActual = [...mensajesGuia];
    setMensajesGuia((prev) => [...prev, msgUsuario]);
    setEnviandoGuia(true);

    try {
      const resp = await preguntarAlGuia(texto, historialActual);
      const msgGuia: MensajeGuia = {
        id: `g-${Date.now()}`,
        rol: 'guia',
        texto: resp.respuesta,
        capituloId: resp.capituloId,
        capituloTitulo: resp.capituloTitulo,
      };
      setMensajesGuia((prev) => [...prev, msgGuia]);

      if (preferencias.leerGuiaAuto) {
        reproducirMensajeGuia(msgGuia);
      }
    } catch (err) {
      setErrorGuia(
        err instanceof Error ? err.message : 'No se pudo obtener respuesta del guía.'
      );
    } finally {
      setEnviandoGuia(false);
    }
  };

  // Botón "Ir al capítulo" del chat -> abre directamente ese capítulo en modo lectura
  const manejarIrACapituloDesdeChat = (capituloId: string) => {
    const cap = MATERIAL_COMPLETO.capitulos.find((c) => c.id === capituloId);
    if (!cap) return;

    setVistaActiva('resumen');
    setCapituloAbiertoIndex(cap.index);
    registrarUltimoCapituloLeido(cap.index);
    if (reproductorAbierto) {
      persistirPosicionAudioInmediata({ capituloIndex: cap.index, segmentoIndex: 0 });
      audio.seleccionarCapitulo(cap.index, audio.reproduciendo);
    }
    if (window.innerWidth < 1024) {
      setChatAbierto(false);
    }
  };

  // Pantalla de carga inicial mientras Firebase verifica sesión
  if (!authLista) {
    return (
      <div className="min-h-screen bg-[#7b3fa0] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-[#d4af37] font-semibold">
          <Loader2 size={24} className="animate-spin" aria-hidden="true" />
          <span>Cargando...</span>
        </div>
      </div>
    );
  }

  // Acceso protegido: sin sesión activa solo se muestra la pantalla de acceso
  if (!usuario) {
    return (
      <AuthScreen
        cargando={autenticando}
        error={errorAuth}
        mensajeInfo={mensajeInfoAuth}
        onGoogleAuth={manejarAccesoGoogle}
      />
    );
  }

  const capituloActivoObj =
    capituloAbiertoIndex !== null
      ? MATERIAL_COMPLETO.capitulos[capituloAbiertoIndex]
      : null;

  return (
    <div className="min-h-screen bg-[#7b3fa0] text-white flex flex-col">
      <TopBar
        user={usuario}
        vistaActiva={vistaActiva}
        configAbierta={configAbierta}
        onAbrirResumen={irAlResumenPrincipal}
        onAbrirCuestionario={() => {
          audio.pausar();
          void iniciarNuevoCuestionario(intentos);
        }}
        onToggleConfig={() => setConfigAbierta((prev) => !prev)}
        onCerrarSesion={manejarCerrarSesion}
        onAbrirEliminarCuenta={() => {
          setErrorEliminar(null);
          setModalEliminarAbierto(true);
        }}
      />

      {/* Reproductor de audio superior y cerrable */}
      {reproductorAbierto && (
        <AudioPlayerBar
          capituloIndex={audio.capituloIndex}
          reproduciendo={audio.reproduciendo}
          segundosTranscurridos={audio.segundosTranscurridos}
          duracionTotal={audio.duracionTotal}
          onAnteriorCapitulo={() => {
            if (audio.capituloIndex <= 0) return;
            const anterior = audio.capituloIndex - 1;
            setVistaActiva('resumen');
            setCapituloAbiertoIndex(anterior);
            registrarUltimoCapituloLeido(anterior);
            persistirPosicionAudioInmediata({ capituloIndex: anterior, segmentoIndex: 0 });
            window.setTimeout(() => {
              audio.seleccionarCapitulo(anterior, audio.reproduciendo);
            }, 40);
          }}
          onAtrasar10={() => audio.saltarSegundos(-10)}
          onTogglePlay={() => {
            detenerVozGuia();
            if (audio.reproduciendo) {
              persistirPosicionAudioInmediata(ultimaPosicionAudioRef.current);
            }
            audio.togglePlay();
          }}
          onAdelantar10={() => audio.saltarSegundos(10)}
          onSiguienteCapitulo={() => {
            if (audio.capituloIndex >= MATERIAL_COMPLETO.capitulos.length - 1) return;
            const siguiente = audio.capituloIndex + 1;
            setVistaActiva('resumen');
            setCapituloAbiertoIndex(siguiente);
            registrarUltimoCapituloLeido(siguiente);
            persistirPosicionAudioInmediata({ capituloIndex: siguiente, segmentoIndex: 0 });
            window.setTimeout(() => {
              audio.seleccionarCapitulo(siguiente, audio.reproduciendo);
            }, 40);
          }}
          onCambiarCapitulo={(idx) => {
            setVistaActiva('resumen');
            setCapituloAbiertoIndex(idx);
            registrarUltimoCapituloLeido(idx);
            persistirPosicionAudioInmediata({ capituloIndex: idx, segmentoIndex: 0 });
            window.setTimeout(() => {
              audio.seleccionarCapitulo(idx, audio.reproduciendo);
            }, 40);
          }}
          onBuscarSegundo={audio.irASegundo}
          onCerrar={() => {
            persistirPosicionAudioInmediata(ultimaPosicionAudioRef.current);
            audio.detenerYLimpiar();
            setReproductorAbierto(false);
          }}
        />
      )}

      {/* Contenido principal */}
      <div className="flex-1">
        {vistaActiva === 'cuestionario' && (
          <QuizView
            key={quizKey}
            preguntas={preguntas}
            cargando={cargandoQuiz}
            onTerminar={manejarTerminarQuiz}
            onIrAlResumenSinContestar={irAlResumenPrincipal}
          />
        )}

        {vistaActiva === 'resultados' && (
          <QuizResultsView
            puntajeActual={puntajeUltimo}
            puntajeAnterior={puntajeAnterior}
            intentos={intentos}
            guardando={guardandoIntento}
            onRepetir={() => void iniciarNuevoCuestionario(intentos)}
            onIrAlResumen={irAlResumenPrincipal}
          />
        )}

        {vistaActiva === 'resumen' && capituloAbiertoIndex === null && (
          <ChapterMenuView
            capitulosCompletados={capitulosCompletados}
            velocidadAudio={preferencias.velocidad}
            onAbrirCapitulo={(idx) => {
              setCapituloAbiertoIndex(idx);
              registrarUltimoCapituloLeido(idx);
            }}
            onEscucharResumen={manejarEscucharResumen}
            onLeerResumen={manejarLeerResumen}
          />
        )}

        {vistaActiva === 'resumen' && capituloActivoObj && (
          <ChapterReaderView
            capituloIndex={capituloActivoObj.index}
            completado={capitulosCompletados.includes(capituloActivoObj.id)}
            reproductorAbierto={reproductorAbierto}
            estaEscuchandoEsteCapitulo={
              reproductorAbierto &&
              audio.reproduciendo &&
              audio.capituloIndex === capituloActivoObj.index
            }
            bloqueActivoId={reproductorAbierto ? audio.bloqueActivoId : null}
            onVolverAlResumen={() => setCapituloAbiertoIndex(null)}
            onCambiarCapitulo={manejarCambiarCapituloLectura}
            onEscucharCapitulo={manejarEscucharCapitulo}
            onDobleClicBloque={manejarDobleClicBloque}
            onAlternarCompletado={alternarCapituloCompletado}
            onFinalizarResumen={() => {
              marcarCapituloCompletado(capituloActivoObj.id);
              setModalTodosCompletosAbierto(true);
            }}
          />
        )}
      </div>

      {/* Panel de Configuración (engranaje) */}
      <SettingsPanel
        abierto={configAbierta}
        voces={voces}
        preferencias={preferencias}
        onCambiarPreferencias={manejarCambiarPreferencias}
        onCerrar={() => setConfigAbierta(false)}
      />

      {/* Panel de chat "Preguntar al guía" (con botón flotante para reabrir cuando está cerrado) */}
      <GuideChatPanel
        abierto={chatAbierto}
        mensajes={mensajesGuia}
        enviando={enviandoGuia}
        error={errorGuia}
        mensajeHablandoId={mensajeHablandoId}
        onAbrir={() => setChatAbierto(true)}
        onEnviar={manejarEnviarGuia}
        onAlternarLecturaMensaje={alternarLecturaMensajeGuia}
        onIrACapitulo={manejarIrACapituloDesdeChat}
        onIniciarDictado={() => {
          if (audio.reproduciendo) {
            persistirPosicionAudioInmediata(ultimaPosicionAudioRef.current);
            audio.pausar();
          }
          detenerVozGuia();
        }}
        onCerrar={() => {
          detenerVozGuia();
          setChatAbierto(false);
        }}
      />

      {/* Diálogo al completar todos los capítulos: ¿volver a hacer el cuestionario? */}
      <AllChaptersCompletedModal
        abierto={modalTodosCompletosAbierto}
        onRepetirCuestionario={() => {
          setModalTodosCompletosAbierto(false);
          audio.detenerYLimpiar();
          setReproductorAbierto(false);
          void iniciarNuevoCuestionario(intentos);
        }}
        onVolverAlInicio={() => {
          setModalTodosCompletosAbierto(false);
          audio.detenerYLimpiar();
          setReproductorAbierto(false);
          irAlResumenPrincipal();
        }}
      />

      {/* Diálogo propio de confirmación para eliminar cuenta */}
      <DeleteAccountModal
        abierto={modalEliminarAbierto}
        eliminando={eliminandoCuenta}
        error={errorEliminar}
        onConfirmar={manejarEliminarCuenta}
        onCerrar={() => setModalEliminarAbierto(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContenido />
    </ErrorBoundary>
  );
}
