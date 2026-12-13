import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebaseConfig';
import type { IntentoCuestionario, PosicionAudio, PreferenciasUsuario } from '../types';

const STORAGE_PREFS_KEY = 'siete_habitos_preferencias_v1';
const STORAGE_AVANCE_KEY = 'siete_habitos_avance_v1';
const STORAGE_POSICION_KEY = 'siete_habitos_posicion_v1';

export const PREFERENCIAS_DEFECTO: PreferenciasUsuario = {
  vozNombre: '',
  velocidad: 1.0,
  leerGuiaAuto: false,
};

export const POSICION_AUDIO_DEFECTO: PosicionAudio = {
  capituloIndex: 0,
  segmentoIndex: 0,
};

/**
 * Sanea los valores de preferencias para respetar siempre los límites del esquema de Firestore.
 */
function sanearPreferencias(prefs: Partial<PreferenciasUsuario>): PreferenciasUsuario {
  const velocidadRaw = typeof prefs.velocidad === 'number' ? prefs.velocidad : 1.0;
  const velocidad = Math.min(1.5, Math.max(0.75, Math.round(velocidadRaw * 100) / 100));
  return {
    vozNombre: (prefs.vozNombre ?? '').slice(0, 200),
    velocidad,
    leerGuiaAuto: Boolean(prefs.leerGuiaAuto),
  };
}

/**
 * Sanea la lista de IDs de capítulos completados (únicos, no vacíos, máx. 20).
 */
function sanearCapitulosCompletados(lista: unknown): string[] {
  if (!Array.isArray(lista)) return [];
  return Array.from(
    new Set(
      lista
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 40))
    )
  ).slice(0, 20);
}

function sanearCapituloIndex(val: unknown): number {
  const num = typeof val === 'number' ? Math.trunc(val) : 0;
  return Math.min(20, Math.max(0, Number.isFinite(num) ? num : 0));
}

function sanearPosicionAudio(raw: unknown): PosicionAudio {
  if (!raw || typeof raw !== 'object') return POSICION_AUDIO_DEFECTO;
  const obj = raw as { capituloIndex?: unknown; segmentoIndex?: unknown };
  const cap = sanearCapituloIndex(obj.capituloIndex);
  const segRaw = typeof obj.segmentoIndex === 'number' ? Math.trunc(obj.segmentoIndex) : 0;
  const seg = Math.min(5000, Math.max(0, Number.isFinite(segRaw) ? segRaw : 0));
  return { capituloIndex: cap, segmentoIndex: seg };
}

export function cargarPreferenciasLocales(): PreferenciasUsuario {
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return PREFERENCIAS_DEFECTO;
    return sanearPreferencias(JSON.parse(raw) as Partial<PreferenciasUsuario>);
  } catch {
    return PREFERENCIAS_DEFECTO;
  }
}

export function guardarPreferenciasLocales(prefs: PreferenciasUsuario): void {
  try {
    localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(sanearPreferencias(prefs)));
  } catch {
    // Ignorar errores de cuota de almacenamiento local
  }
}

export function cargarAvanceLocal(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_AVANCE_KEY);
    if (!raw) return [];
    return sanearCapitulosCompletados(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function guardarAvanceLocal(capitulosCompletados: string[]): void {
  try {
    localStorage.setItem(
      STORAGE_AVANCE_KEY,
      JSON.stringify(sanearCapitulosCompletados(capitulosCompletados))
    );
  } catch {
    // Ignorar errores de cuota de almacenamiento local
  }
}

export function cargarPosicionLocal(): {
  ultimoCapituloLeido: number;
  ultimaPosicionAudio: PosicionAudio;
} {
  try {
    const raw = localStorage.getItem(STORAGE_POSICION_KEY);
    if (!raw) {
      return { ultimoCapituloLeido: 0, ultimaPosicionAudio: POSICION_AUDIO_DEFECTO };
    }
    const parsed = JSON.parse(raw) as {
      ultimoCapituloLeido?: unknown;
      ultimaPosicionAudio?: unknown;
    };
    return {
      ultimoCapituloLeido: sanearCapituloIndex(parsed.ultimoCapituloLeido),
      ultimaPosicionAudio: sanearPosicionAudio(parsed.ultimaPosicionAudio),
    };
  } catch {
    return { ultimoCapituloLeido: 0, ultimaPosicionAudio: POSICION_AUDIO_DEFECTO };
  }
}

export function guardarPosicionLocal(datos: {
  ultimoCapituloLeido?: number;
  ultimaPosicionAudio?: PosicionAudio;
}): void {
  try {
    const actual = cargarPosicionLocal();
    const siguiente = {
      ultimoCapituloLeido:
        datos.ultimoCapituloLeido !== undefined
          ? sanearCapituloIndex(datos.ultimoCapituloLeido)
          : actual.ultimoCapituloLeido,
      ultimaPosicionAudio:
        datos.ultimaPosicionAudio !== undefined
          ? sanearPosicionAudio(datos.ultimaPosicionAudio)
          : actual.ultimaPosicionAudio,
    };
    localStorage.setItem(STORAGE_POSICION_KEY, JSON.stringify(siguiente));
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

/**
 * Limpia todas las claves de localStorage pertenecientes a esta aplicación.
 */
export function limpiarAlmacenamientoLocal(): void {
  try {
    localStorage.removeItem(STORAGE_PREFS_KEY);
    localStorage.removeItem(STORAGE_AVANCE_KEY);
    localStorage.removeItem(STORAGE_POSICION_KEY);
  } catch {
    // Ignorar errores de almacenamiento local
  }
}

/**
 * Crea o actualiza el documento privado users/{uid} y devuelve preferencias,
 * capítulos completados, último capítulo leído y última posición del audio.
 */
export async function asegurarPerfilUsuario(user: User): Promise<{
  preferencias: PreferenciasUsuario;
  capitulosCompletados: string[];
  ultimoCapituloLeido: number;
  ultimaPosicionAudio: PosicionAudio;
}> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const locales = cargarPreferenciasLocales();

  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName ?? 'Estudiante').slice(0, 120);
    const photoURL = (user.photoURL ?? '').slice(0, 500);
    const email = (user.email ?? '').slice(0, 200);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        photoURL,
        email,
        preferencias: locales,
        capitulosCompletados: [],
        ultimoCapituloLeido: 0,
        ultimaPosicionAudio: POSICION_AUDIO_DEFECTO,
        creadoEn: serverTimestamp(),
        actualizadoEn: serverTimestamp(),
      });
      guardarAvanceLocal([]);
      guardarPosicionLocal({
        ultimoCapituloLeido: 0,
        ultimaPosicionAudio: POSICION_AUDIO_DEFECTO,
      });
      return {
        preferencias: locales,
        capitulosCompletados: [],
        ultimoCapituloLeido: 0,
        ultimaPosicionAudio: POSICION_AUDIO_DEFECTO,
      };
    }

    const data = snap.data();
    const prefsRemotas = sanearPreferencias(
      (data?.preferencias as Partial<PreferenciasUsuario>) ?? locales
    );
    const avanceRemoto = sanearCapitulosCompletados(data?.capitulosCompletados);
    const ultimoCapituloLeido = sanearCapituloIndex(data?.ultimoCapituloLeido);
    const ultimaPosicionAudio = sanearPosicionAudio(data?.ultimaPosicionAudio);

    guardarPreferenciasLocales(prefsRemotas);
    guardarAvanceLocal(avanceRemoto);
    guardarPosicionLocal({ ultimoCapituloLeido, ultimaPosicionAudio });

    // Sincronizar datos básicos del perfil si cambiaron en Google
    if (
      data?.displayName !== displayName ||
      data?.photoURL !== photoURL ||
      data?.email !== email
    ) {
      await updateDoc(ref, {
        displayName,
        photoURL,
        email,
        actualizadoEn: serverTimestamp(),
      });
    }

    return {
      preferencias: prefsRemotas,
      capitulosCompletados: avanceRemoto,
      ultimoCapituloLeido,
      ultimaPosicionAudio,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Guarda preferencias en Firestore (users/{uid}) y también en localStorage como respaldo.
 */
export async function guardarPreferenciasUsuario(
  uid: string,
  preferencias: PreferenciasUsuario
): Promise<PreferenciasUsuario> {
  const saneadas = sanearPreferencias(preferencias);
  guardarPreferenciasLocales(saneadas);

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      preferencias: saneadas,
      actualizadoEn: serverTimestamp(),
    });
    return saneadas;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Guarda la lista de capítulos completados (leídos o escuchados) en Firestore y localStorage.
 */
export async function guardarCapitulosCompletados(
  uid: string,
  capitulosCompletados: string[]
): Promise<string[]> {
  const saneados = sanearCapitulosCompletados(capitulosCompletados);
  guardarAvanceLocal(saneados);

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      capitulosCompletados: saneados,
      actualizadoEn: serverTimestamp(),
    });
    return saneados;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Guarda en Firestore el último capítulo abierto en modo lectura.
 */
export async function guardarUltimoCapituloLeido(
  uid: string,
  capituloIndex: number
): Promise<number> {
  const saneado = sanearCapituloIndex(capituloIndex);
  guardarPosicionLocal({ ultimoCapituloLeido: saneado });

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ultimoCapituloLeido: saneado,
      actualizadoEn: serverTimestamp(),
    });
    return saneado;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Guarda en Firestore la última posición del reproductor de audio (capítulo y frase).
 */
export async function guardarPosicionAudio(
  uid: string,
  posicion: PosicionAudio
): Promise<PosicionAudio> {
  const saneada = sanearPosicionAudio(posicion);
  guardarPosicionLocal({ ultimaPosicionAudio: saneada });

  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ultimaPosicionAudio: saneada,
      actualizadoEn: serverTimestamp(),
    });
    return saneada;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Lee el historial de intentos del usuario desde users/{uid}/intentos (máximo 50).
 * Filtra por uid para cumplir estrictamente con las reglas de seguridad de list y ordena en cliente.
 */
export async function obtenerIntentosUsuario(uid: string): Promise<IntentoCuestionario[]> {
  const path = `users/${uid}/intentos`;
  try {
    const q = query(
      collection(db, 'users', uid, 'intentos'),
      where('uid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    const intentos: IntentoCuestionario[] = snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const ts = d.creadoEn as Timestamp | undefined;
      return {
        id: docSnap.id,
        uid: String(d.uid ?? uid),
        puntaje: Number(d.puntaje ?? 0),
        total: Number(d.total ?? 6),
        origen: d.origen === 'gemini' ? 'gemini' : 'respaldo',
        preguntas: Array.isArray(d.preguntas) ? d.preguntas.map(String) : [],
        capitulos: Array.isArray(d.capitulos) ? d.capitulos.map(String) : [],
        fechaMs: ts ? ts.toMillis() : Date.now(),
      };
    });

    // Más recientes primero
    return intentos.sort((a, b) => b.fechaMs - a.fechaMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Guarda un intento completado en users/{uid}/intentos/{id} respetando los límites del esquema.
 */
export async function guardarIntentoUsuario(
  uid: string,
  datos: {
    puntaje: number;
    origen: 'gemini' | 'respaldo';
    preguntas: string[];
    capitulos: string[];
  }
): Promise<IntentoCuestionario> {
  const intentoId = `int_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `users/${uid}/intentos/${intentoId}`;

  // Asegurar exactamente 6 preguntas saneadas y 1-6 capítulos saneados
  const preguntasSaneadas = datos.preguntas
    .slice(0, 6)
    .map((p) => (p.trim() || 'Pregunta del material').slice(0, 300));
  while (preguntasSaneadas.length < 6) {
    preguntasSaneadas.push('Pregunta del material');
  }

  const capitulosUnicos = Array.from(
    new Set(datos.capitulos.map((c) => c.trim()).filter(Boolean))
  )
    .slice(0, 6)
    .map((c) => c.slice(0, 150));
  if (capitulosUnicos.length === 0) {
    capitulosUnicos.push('Extracto');
  }

  const puntaje = Math.min(6, Math.max(0, Math.round(datos.puntaje)));

  try {
    await setDoc(doc(db, 'users', uid, 'intentos', intentoId), {
      uid,
      puntaje,
      total: 6,
      origen: datos.origen,
      preguntas: preguntasSaneadas,
      capitulos: capitulosUnicos,
      creadoEn: serverTimestamp(),
    });

    return {
      id: intentoId,
      uid,
      puntaje,
      total: 6,
      origen: datos.origen,
      preguntas: preguntasSaneadas,
      capitulos: capitulosUnicos,
      fechaMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Elimina todos los documentos de Firestore del usuario:
 * primero todos los documentos en users/{uid}/intentos (mientras users/{uid} existe)
 * y al final el documento principal users/{uid} (preferencias, avance y perfil).
 */
export async function eliminarDatosUsuarioFirestore(uid: string): Promise<void> {
  const intentosPath = `users/${uid}/intentos`;

  // Borrar todos los intentos en lotes de hasta 50 documentos
  try {
    while (true) {
      const q = query(
        collection(db, 'users', uid, 'intentos'),
        where('uid', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      if (snap.empty) break;

      const batch = writeBatch(db);
      snap.docs.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();

      if (snap.size < 50) break;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, intentosPath);
  }

  // Borrar el documento principal users/{uid}
  const userPath = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}
