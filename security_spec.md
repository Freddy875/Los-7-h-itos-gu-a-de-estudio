# Especificación de Seguridad Firestore (Phase 0 — Payload-First TDD)

## 1. Invariantes de Datos
1. **Aislamiento total por usuario**: Un usuario autenticado con correo verificado solo puede leer, crear, actualizar o eliminar documentos bajo su propio `users/{uid}` y `users/{uid}/intentos/{intentoId}`.
2. **Prohibición de listado global de usuarios (PII)**: `users/{uid}` nunca permite `list`; `get` exige `request.auth.uid == uid`.
3. **Integridad relacional (Master Gate)**: Un documento en `users/{uid}/intentos/{intentoId}` solo puede crearse si el documento padre `users/{uid}` existe y `incoming().uid == request.auth.uid == uid`.
4. **Inmutabilidad de intentos y marcas de tiempo**: Los intentos son registros inmutables (`update: if false`), y todos los campos `creadoEn`/`actualizadoEn` deben coincidir estrictamente con `request.time`.
5. **Esquema estricto sin campos fantasma**: Tanto `UserProfile` como `QuizAttempt` validan `keys().hasAll(...)` y `keys().hasOnly(...)`, límites de tamaño en cada cadena y arreglo, y rangos numéricos (`velocidad` en `[0.75, 1.5]`, `puntaje` en `[0, 6]`, `total == 6`).

## 2. Los 12 Payloads Maliciosos ("Dirty Dozen")
1. **Lectura cruzada de PII**: Usuario B intenta `get /users/userA`. Debe devolver `PERMISSION_DENIED`.
2. **Listado masivo de usuarios**: Usuario A intenta `list /users`. Debe devolver `PERMISSION_DENIED`.
3. **Suplantación de identidad en perfil**: Usuario A intenta `create /users/userA` con `{ uid: "userB", ... }`. Debe devolver `PERMISSION_DENIED`.
4. **Campo fantasma (Shadow Update)**: Usuario A intenta `update /users/userA` agregando `{ isAdmin: true }`. Debe devolver `PERMISSION_DENIED`.
5. **Alteración de `creadoEn` inmutable**: Usuario A intenta `update /users/userA` cambiando `creadoEn`. Debe devolver `PERMISSION_DENIED`.
6. **Timestamp falsificado por cliente**: Usuario A intenta `create /users/userA` con `creadoEn` distinto de `request.time`. Debe devolver `PERMISSION_DENIED`.
7. **Envenenamiento de valor en preferencias**: Usuario A intenta `update /users/userA` con `preferencias.velocidad: 99` o `vozNombre` de 5000 caracteres. Debe devolver `PERMISSION_DENIED`.
8. **Intento huérfano sin perfil padre**: Usuario sin documento `/users/{uid}` intenta `create /users/{uid}/intentos/att1`. Debe devolver `PERMISSION_DENIED`.
9. **Alteración de puntaje histórico**: Usuario A intenta `update /users/userA/intentos/att1` cambiando `puntaje: 6`. Debe devolver `PERMISSION_DENIED`.
10. **Arreglo de preguntas desbordado**: Usuario A intenta `create /users/userA/intentos/att1` con `preguntas` de 7 elementos o `puntaje: 10`. Debe devolver `PERMISSION_DENIED`.
11. **Envenenamiento de ID de ruta**: Usuario A intenta `create /users/userA/intentos/bad$id!!` con caracteres inválidos o longitud > 128. Debe devolver `PERMISSION_DENIED`.
12. **Correo no verificado**: Usuario con `email_verified: false` intenta `create /users/{uid}`. Debe devolver `PERMISSION_DENIED`.
