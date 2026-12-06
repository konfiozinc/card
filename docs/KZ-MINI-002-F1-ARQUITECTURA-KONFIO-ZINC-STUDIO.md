# KZ-MINI-002-F1 · Diagnóstico y arquitectura de KONFÍO ZINC STUDIO

**Producto:** KONFÍO ZINC STUDIO — plataforma privada de diseño, producción y gestión de Mini Webs.
**Identificador técnico:** KZ-MINI-002 · **Etapa:** F1 (análisis y planificación).
**Fecha:** 2026-11-03.
**Naturaleza:** solo lectura y diseño. **No se modificó** Firebase, Cloudflare, CRM, GitHub Pages, reglas,
cuentas, permisos ni bases de datos. No se creó ningún proyecto, usuario ni colección.

---

## 0 · Estado de la misión (recuperación tras las interrupciones)

Esta misión se interrumpió varias veces por fallos del servicio del modelo. Antes de continuar se
verificó qué existía realmente:

| Comprobación | Resultado |
|---|---|
| Archivos o carpetas con el identificador `KZ-MINI-002` o con el nombre del producto | **ninguno** (solo un icono ajeno en `repos-externos/`) |
| Documentos que mencionen la misión | **ninguno** |
| Informes previos de esta misión | **ninguno** |

**Conclusión honesta:** de KZ-MINI-002 no había nada producido. Lo que sí estaba hecho es el trabajo de
misiones anteriores (KZ-MINI-001 y su publicación) y toda la infraestructura del ecosistema, que es lo
que se audita aquí. No se perdió ningún entregable porque todavía no existía ninguno.

---

## A · Diagnóstico de la infraestructura existente

Todo lo que sigue se comprobó en esta sesión leyendo archivos del repositorio y consultando el sitio
publicado. Lo que no se pudo comprobar se dice expresamente.

### A.1 Firebase

| Elemento | Estado comprobado | Fuente |
|---|---|---|
| Proyecto | **`konfio-zinc`** (config pública de la app web) | `assets/js/firebase-config.js` |
| Plan | **Spark** (gratuito, sin Cloud Functions) | comentarios de `firestore.rules` y de `assets/js/admin/core.js` («MODO SPARK: no hay Cloud Functions») |
| Servicios en uso | **Auth** (email/contraseña) y **Firestore** | `signInWithEmailAndPassword` en `crm/crm.js`, `admin/login.js`, `panel.html`; `getFirestore` en `assets/js/admin/core.js` |
| Cloud Functions | **Código existe pero no se despliega**: `firebase.json` no tiene bloque `functions` y el plan Spark no las permite | `firebase.json`, `functions/src/*.js` |
| Storage | **Sin uso**: no hay `storage.rules`, ninguna llamada a `getStorage`, aunque el bucket aparece declarado (`konfio-zinc.firebasestorage.app`) | búsqueda en todo el repositorio |
| Emuladores | Configurados (auth 9099, firestore 8080) y varios perfiles en `crm-dev/emulador*.json` | `firebase.json`, `crm-dev/` |

### A.2 Modelo de datos y reglas del CRM

`firestore.rules` tiene **28 KB** y es la pieza más madura de todo el ecosistema. Colecciones:
`usuarios`, `clientes`, `servicios`, `pagos`, `planes`, `notificaciones`, `tokens_notificacion`,
`historial_estados`, `auditoria`, `configuracion`, `contactos`, `suscriptores_web`, `eventos`.

Patrones que conviene **reutilizar tal cual** en STUDIO:

- **El rol se lee de un documento, nunca del navegador:** `usuarios/{uid}.rol` ∈
  `OPERADOR | ADMIN | SUPERADMIN`, con `activo == true`. La colección `usuarios` es de **solo lectura**
  desde el cliente (`allow write: if false`).
- **Autorización en las reglas, no en los botones:** cada colección valida campos, tipos y transiciones.
- **Inmutabilidad de lo importante:** importes inmutables (corregir = anular y volver a registrar),
  auditoría e historial con `allow update, delete: if false`, identidad del lead inmutable.
- **Una lectura por evaluación** (`let` en reglas) para no agotar el límite de 10 `get()` por petición.
- **Escritura pública cerrada donde importa:** `contactos` solo lo escribe el Worker de captación con
  cuenta de servicio; el navegador no puede saltarse el control de abuso.
- **Regla final que niega todo** lo no declarado.

### A.3 Herramienta privilegiada (patrón ejemplar)

`herramientas/admin-spark.js` (16 KB, Node + `firebase-admin`):

- Se niega a correr sin credencial del proyecto autorizado; la credencial vive **fuera del repositorio**
  (`14-HERRAMIENTAS-DESARROLLO/.secrets/serviceAccount.json`, y `.gitignore` la protege).
- **Sin `--aplicar` simula** y dice exactamente qué haría; aplicar exige además `--autorizado-por`.
- Nunca imprime contraseñas y enmascara correos.
- Órdenes: `--diagnostico`, `--crear-cuenta`, `--rol`, `--deshabilitar`, `--vincular`.

Este es el mecanismo recomendado para crear cuentas y asignar roles en STUDIO: **nunca desde el
navegador**.

### A.4 Imágenes: el punto más delicado

- No se usa Firebase Storage.
- Las páginas de portafolio documentan el estándar actual: **«Cloudinary con preset sin firma para
  subir fotos desde el panel»** (`portafolio/colsabor.html`, `portafolio/el-titi.html`).
- Un preset sin firma significa que **cualquiera que conozca el preset puede subir**, y la entrega es
  por CDN público.

**Consecuencia para STUDIO:** ese mecanismo **no sirve** para fotografías y logos de clientes, que son
datos de terceros y no deben quedar públicos ni en un almacén sin control de subida. STUDIO necesita
almacenamiento privado con subida autorizada.

### A.5 Hosting público y exposición actual

GitHub Pages sirve la **raíz** del repositorio `card`. `_config.yml` excluye `docs`, `herramientas`,
`functions`, `design-system`, `tools`, `crm-dev`, `premium/demo.html`, reglas y configuración de
Firebase, entre otros.

Comprobado por HTTP hoy:

| URL | Respuesta | Lectura |
|---|---|---|
| `/card/crm/` | **200** | el cascarón del CRM es **público** (los datos exigen sesión y reglas) |
| `/card/admin/` | **200** | ídem |
| `/card/admin.html` | **200** | ídem |
| `/card/panel.html` | **200** | ídem |
| `/card/mini-demo/` | **200** | demostrador público (correcto) |
| `/card/SEGUIMIENTO_LEADS.csv`, `/card/KIT_COMERCIAL/`, `/card/PROGRAMA_ALIADOS.md`, `/card/test-results/`, `/card/PORTAFOLIO_ENLACES.md` | **404** | material interno no expuesto |

Esto deja una lección de diseño: en este repositorio el «cascarón» siempre acaba publicado. **KONFÍO ZINC
STUDIO no debe vivir en este repositorio.**

### A.6 Reutilizable frente a nuevo

| Componente | Reutilizar | Motivo |
|---|---|---|
| Estilo y patrones de `firestore.rules` | **Sí** | validación, inmutabilidad, roles por documento |
| `herramientas/admin-spark.js` | **Sí (patrón)** | provisión de cuentas y roles fuera del navegador |
| Emulador + suites de `crm-dev/` | **Sí** | probar reglas antes de tocar producción |
| `herramientas/respaldar-firestore.js` + `verificar-respaldo-firestore.js` | **Sí (patrón)** | export JSON y verificación |
| `assets/js/admin/core.js` (auth + Firestore, modo Spark) | **Sí (patrón)** | inicialización y aviso honesto si no está configurado |
| `mini-demo/` (editor, plantillas, exportador PNG) | **Sí** | es la base funcional del STUDIO |
| Proyecto Firebase `konfio-zinc` | **No como contenedor** | mezclaría datos y permisos del CRM |
| Cloudinary con preset sin firma | **No para material privado** | subida abierta y entrega pública |
| Repositorio público `card` | **No como alojamiento** | todo su contenido acaba publicado |
| `functions/` del proyecto actual | **No** | el plan Spark no las ejecuta |

---

## B · Arquitectura recomendada para KONFÍO ZINC STUDIO

### B.1 Principio rector: aislamiento total

**STUDIO va en un proyecto Firebase propio** (propuesto: `konfio-zinc-studio`), con sus propias reglas,
su propio bucket y sus propias credenciales. El CRM (`konfio-zinc`) no se toca. No hay colección
compartida, ni regla compartida, ni cuenta de servicio compartida.

Esto satisface la decisión 2 (Darwin administrador principal) sin darle al STUDIO ningún poder sobre
los datos del CRM, y hace que un error en STUDIO no pueda dañar la facturación ni los clientes.

### B.2 El problema del plan Spark

En Spark no hay servidor. Sin servidor **no se puede**:

- recibir solicitudes públicas con control de abuso,
- emitir URLs firmadas para subir fotos,
- publicar una Mini Web aprobada,
- programar copias de seguridad,
- enviar avisos.

La regla de captación actual del CRM lo confirma por la vía de los hechos: `contactos` **cierra la
creación desde el navegador** y la delega a un Worker con cuenta de servicio.

Se proponen dos caminos; **se recomienda el A**:

**Opción A — Blaze + Cloud Functions en el proyecto de STUDIO (recomendada).**
Todo dentro de Firebase: Functions para la puerta pública, URLs firmadas, publicación y respaldos;
Storage privado con reglas; App Check obligatorio en la función de recepción.
*Contrapartida:* exige cuenta de facturación (aunque el consumo previsto caiga en el tramo gratuito).
*A verificar por Darwin:* si acepta activar facturación en un proyecto nuevo.

**Opción B — Spark + Cloudflare Worker como único servidor.**
El Worker recibe las solicitudes, valida, limita por IP y escribe en Firestore; las fotos van a R2 en
lugar de Storage; la publicación se hace con la API de GitHub. Se apoya en algo que la agencia ya usa
(Workers + KV, `wrangler` autenticado).
*Contrapartida:* dos proveedores y una credencial de servicio dentro de un Worker; más piezas que
mantener y más superficie que auditar.

**Opción C — solo local (Admin SDK en el ASUS).**
Válida únicamente como fase 0 para uso interno de Darwin. **No cumple** la decisión 5 (visitantes sin
registro), así que no puede ser la arquitectura final.

**Ninguna de las tres se ha ejecutado ni configurado.**

### B.3 Autenticación

- **Firebase Auth con email y contraseña**, igual que el CRM: es lo que ya se usa y lo que el equipo
  conoce.
- **Segundo factor opcional** para el rol PROPIETARIO (TOTP o código por correo) antes de la primera
  publicación real.
- **Provisión de cuentas con el patrón de `admin-spark.js`:** creación, cambio de rol y desactivación
  desde el ASUS, con simulación por defecto y `--autorizado-por` obligatorio.
- **Nunca autorregistro.** No hay pantalla de «crear cuenta» en STUDIO: las cuentas de colaborador las
  crea el propietario.
- Sesiones: cierre por inactividad razonable y revocación inmediata al desactivar una cuenta
  (`activo: false`).

### B.4 Roles y permisos

| Rol | Quién | Puede | No puede |
|---|---|---|---|
| **PROPIETARIO** | Darwin (único) | todo: crear/editar/archivar proyectos, aprobar y publicar, gestionar roles, ver auditoría completa, ejecutar respaldos | — |
| **EDITOR** | colaboradores de diseño o contenido | crear y editar **proyectos asignados**, subir y recortar imágenes de esos proyectos, enviar a revisión | publicar, aprobar, cambiar roles, ver proyectos no asignados, borrar |
| **REVISOR** | apoyo externo puntual | leer proyectos asignados y comentar | editar contenido, subir archivos, publicar |
| **RECEPCIÓN** | quien atienda solicitudes | ver solicitudes, responder y convertir una solicitud en proyecto | editar proyectos, publicar, gestionar roles |

Reglas de oro: **solo PROPIETARIO publica**; el rol se resuelve en las reglas leyendo `usuarios/{uid}`;
`usuarios` es de solo lectura desde el cliente; nadie puede elevarse de rol.

### B.5 Modelo de datos propuesto

```
usuarios/{uid}            { rol, activo, nombre, email, creadoEn, ultimoAcceso }
proyectos/{id}            { nombre, clienteRef?, plantilla, colores, servicios[], logoActivoId,
                            fotos[], estado, propietario, colaboradores[uid], creadoEn, actualizadoEn,
                            solicitudId?, publicacion? { aprobadaPor, aprobadaEn, commit, url } }
proyectos/{id}/versiones/{n}   copia inmutable de la configuración + autor + fecha + motivo
solicitudes/{id}          { estado, canal, datosContacto { nombre, whatsapp, email?, ciudad? },
                            consentimiento { aceptado, versionTexto, fecha },
                            payloadMiniWeb, huellaIp, creadaEn, atendidaPor?, proyectoId? }
activos/{id}              { proyectoId, propietario, tipo, mime, bytes, ancho, alto, sha256,
                            rutaStorage, creadoEn, eliminadoEn? }
aprobaciones/{id}         { proyectoId, version, aprobadoPor, aprobadoEn, decision, motivo? }
auditoria/{id}            { actor, accion, entidad, entidadId, detalle, fecha }   · append-only
```

Notas de diseño:

- **`versiones` es append-only**: cada guardado relevante crea una versión; nada se sobrescribe. Es a
  la vez historial de modificaciones y red de seguridad.
- **`activos` guarda metadatos, no la imagen**: el binario vive en Storage privado y se sirve con URL
  firmada de vida corta.
- **`solicitudes` y `proyectos` son colecciones distintas**: una solicitud puede rechazarse sin crear
  proyecto y un proyecto puede crearse a mano sin solicitud (decisión 1).

### B.6 Almacenamiento privado de imágenes

- Bucket de **Storage** del proyecto de STUDIO, **sin lectura pública**.
- El cliente **nunca escribe directo**: pide una URL firmada a la función, que valida rol, proyecto,
  tipo y tamaño antes de emitirla (vida útil corta y de un solo uso).
- Lectura: el propietario por sesión; el editor solo de sus proyectos; la vista pública de una Mini Web
  usa una copia optimizada **publicada a propósito**, no el original privado.
- Limpieza: al archivar un proyecto se marcan sus activos y un proceso los purga tras el plazo de
  retención.
- **Nunca Cloudinary sin firma para material de clientes.**

### B.7 Historial de modificaciones

- `versiones` (por proyecto) para reconstruir cualquier estado y comparar.
- `auditoria` (global, append-only) con actor, acción, entidad y fecha; legible solo por PROPIETARIO.
- Las dos colecciones con `allow update, delete: if false`, como ya hace el CRM con `auditoria`.

### B.8 Copias de seguridad y recuperación

- **Diaria**: export de Firestore a Storage (función programada) con retención de 30 días.
- **Semanal**: copia fuera de Firebase (descarga al ASUS con el patrón de
  `herramientas/respaldar-firestore.js`), guardada junto a las actuales.
- **Metadatos**: export de reglas e índices versionado en el repositorio privado.
- **Verificación**: `verificar-respaldo-firestore.js` comprueba que el export abre y tiene los
  documentos esperados; un respaldo que no se ha restaurado nunca no es un respaldo.
- **Ensayo de restauración trimestral** documentado (a un proyecto de pruebas, nunca a producción).
- **Objetivos**: pérdida máxima aceptable de 24 h (RPO) y recuperación en menos de 4 h (RTO). Son
  objetivos de diseño, no un compromiso medido: habrá que medirlos en la etapa 4.

### B.9 Protección de datos personales

- **Minimización:** de un visitante se guarda nombre y WhatsApp; correo y ciudad son opcionales.
- **Consentimiento versionado:** se guarda la **versión exacta** del texto aceptado y la fecha. Si el
  texto cambia, sube la versión; las solicitudes antiguas conservan la suya.
- **Finalidad explícita:** «contactarte para cotizar y producir tu Mini Web». Nada de marketing sin
  permiso aparte.
- **Retención:** solicitudes rechazadas o sin respuesta, 90 días y luego purga; proyectos activos,
  mientras dure la relación; al cerrar, exportación y borrado tras el plazo acordado.
- **Derecho de borrado:** procedimiento documentado (petición → verificación → purga en 30 días) con
  constancia en auditoría.
- **IP:** se guarda solo un hash con sal, para límites de abuso, no la IP en claro.
- **Nada de datos personales en registros de diagnóstico.**

### B.10 Validación y límites de archivos

| Regla | Valor propuesto |
|---|---|
| Tipos admitidos | JPEG, PNG, WebP (rechazo explícito de SVG por riesgo de scripts) |
| Tamaño máximo por archivo | 5 MB antes de procesar |
| Dimensiones | se reduce a 1080 px de lado mayor, calidad de compresión fija |
| Metadatos | **se elimina el EXIF** (incluida geolocalización) |
| Cantidad | 1 logo + hasta 3 fotografías por proyecto |
| Nombre | se renombra a un identificador interno; el nombre original no se usa en la ruta |
| Verificación | tipo real por firma de bytes, no por extensión ni por `Content-Type` |
| Antivirus | no se promete; se compensa con lista blanca de tipos + reprocesado a imagen nueva |

### B.11 Protección frente a solicitudes abusivas

- **App Check** obligatorio en la función de recepción (reCAPTCHA Enterprise en web).
- **Límite por IP hasheada**: p. ej. 5 solicitudes por hora y 20 al día (cifras a ajustar con datos).
- **Campo trampa (honeypot)** oculto y tiempo mínimo de formulario.
- **Límites de contenido**: nombre ≤ 40, descripción ≤ 140, hasta 6 servicios de ≤ 40 caracteres.
- **Duplicados:** la misma huella de contenido + mismo contacto en 24 h devuelve la solicitud anterior
  en vez de crear otra.
- **Sin escritura hasta confirmar** (ver C).

---

## C · Flujo seguro de recepción (7 pasos)

Invariante: **hasta el paso 5 no se envía nada al servidor**. Ni borradores, ni analítica del
contenido, ni copias parciales.

| # | Paso | Qué ocurre | Dónde vive el dato |
|---|---|---|---|
| 1 | Crear la demostración | el visitante elige plantilla, pone nombre, descripción, servicios, colores, logo y fotos | **solo en su navegador** (memoria; opcionalmente `localStorage` avisado) |
| 2 | Revisar el resumen | vista previa y resumen, más la lámina PNG | solo en el navegador |
| 3 | Datos mínimos de contacto | nombre y WhatsApp obligatorios; correo y ciudad opcionales | solo en el navegador |
| 4 | Aceptar el tratamiento | una casilla con el texto versionado y enlace a la política; sin marcarla, el botón queda deshabilitado | solo en el navegador |
| 5 | **Confirmar el envío** | única acción que llama al servidor; la función valida, comprueba App Check y límites, y escribe **una** solicitud | aquí nace el registro en el servidor |
| 6 | Confirmación con identificador | la función devuelve un ID legible (propuesta: `KZ-2026-XXXX`) que se muestra en pantalla y se puede copiar | `solicitudes/{id}` |
| 7 | WhatsApp opcional | enlace `wa.me` con el ID ya escrito en el mensaje; **solo se abre si el visitante lo pulsa** | nada se envía solo |

Detalles que hacen el flujo verificable:

- El paso 5 envía **un único payload** con la huella del contenido; no hay `PATCH` ni reintentos
  automáticos silenciosos.
- Si la red falla, el visitante ve «no se envió» y puede reintentar; **no** se marca como enviado.
- El identificador se genera en el servidor, no en el navegador.
- La pantalla de confirmación dice literalmente qué se guardó y qué no.

---

## D · Pruebas y criterios de aceptación

Se ejecutarán contra el **emulador** primero, con datos ficticios. Nunca con datos personales reales.
La prohibición de datos reales ya está en las restricciones de la misión y se mantiene.

| Área | Prueba | Criterio de aceptación |
|---|---|---|
| Acceso administrativo | sesión con rol PROPIETARIO | entra y ve todos los proyectos; sin segundo factor no puede publicar |
| Acceso de colaboradores | EDITOR sobre proyecto asignado | edita y envía a revisión; no ve botón ni ruta de publicación |
| Bloqueo de no autorizados | sin sesión, con sesión anónima, con cuenta `activo: false` | lectura y escritura denegadas en todas las colecciones; la UI no filtra datos |
| Separación entre colaboradores | EDITOR A intenta leer/editar proyecto de EDITOR B (por SDK y por REST) | denegado aunque conozca el ID |
| Protección de fotografías | acceso anónimo a la URL del activo; URL firmada caducada; subida sin URL firmada | 403/404 en los tres casos; no se puede listar el bucket |
| Registro de solicitudes | envío válido | se crea exactamente una solicitud con consentimiento y versión del texto; el ID se devuelve |
| Ausencia de envíos sin consentimiento | quitar la casilla y forzar el envío por script | no se crea nada; la función responde error explícito |
| Prevención de duplicados | dos envíos idénticos seguidos | una sola solicitud; el segundo devuelve la primera |
| Recuperación ante errores | fallo de red en el paso 5; caída del emulador a mitad | la UI dice «no enviado»; al reintentar no hay duplicado |
| Límites de archivo | fichero de 20 MB, SVG, PNG con extensión falsa | rechazo en los tres casos con mensaje claro |
| Abuso | 50 peticiones en un minuto con la misma IP hasheada | a partir del límite: 429; ninguna escritura |
| Historial | dos guardados seguidos | dos versiones distintas, ninguna sobrescrita; auditoría con ambos actores |

**Criterio transversal:** ninguna prueba se considera superada con la UI; se comprueba siempre por SDK
o REST, porque la seguridad está en las reglas, no en los botones (lección ya aprendida en el CRM).

---

## E · Riesgos de seguridad y privacidad

| # | Riesgo | Impacto | Mitigación |
|---|---|---|---|
| R1 | Fotos de clientes en Cloudinary con preset sin firma | **alto** (exposición pública y subida abierta) | Storage privado + URL firmada; Cloudinary solo para material público de marketing |
| R2 | Endpoint público sin control de abuso | medio (spam, coste) | App Check, límites por IP hasheada, honeypot, duplicados |
| R3 | Mezclar STUDIO con el proyecto del CRM | **alto** (un fallo afecta facturación y clientes) | proyecto Firebase separado y credenciales separadas |
| R4 | Elegir Spark y quedarse sin servidor | alto (bloquea el flujo) | decidir Blaze o Worker antes de la etapa 2 |
| R5 | Cascarón de la app publicado, como ocurre hoy con `/card/crm/` y `/card/admin/` | medio | alojar STUDIO fuera del repo público y con reglas estrictas |
| R6 | Credencial de servicio filtrada | **crítico** | fuera del repositorio, `.gitignore`, rotación, permisos mínimos, `--autorizado-por` |
| R7 | Pérdida de datos sin respaldo probado | **alto** | export diario + verificación + ensayo de restauración trimestral |
| R8 | Consentimiento sin pruebas | alto (riesgo legal) | guardar texto versionado + fecha; probar que sin casilla no se escribe |
| R9 | Token de publicación con permisos de más | alto | token de alcance mínimo sobre un repositorio de salida, no sobre `card` |
| R10 | Separación solo en la interfaz | alto | separación en reglas (`propietario`/`colaboradores`), probada por REST |
| R11 | Datos personales de más durante años | medio | retención 90 días para no convertidas, purga y borrado a petición |
| R12 | Textos legales desactualizados | medio | versión del texto y fecha en cada consentimiento |

---

## F · Costos y límites que deben verificarse

**No se afirma ningún importe**: son tramos de referencia que hay que confirmar en cada panel antes de
decidir. La columna «a verificar» dice exactamente qué mirar.

| Servicio | Tramos de referencia | A verificar |
|---|---|---|
| Firebase Spark (actual) | Firestore gratuito con cuotas diarias de lecturas/escrituras y 1 GB | que las cuotas actuales sigan vigentes y que Spark **no** permita Functions |
| Firebase Blaze (opción A) | Firestore y Functions con tramo gratuito mensual; Storage se cobra por GB | consumo previsto con 10–20 proyectos/mes y coste real estimado |
| Firebase Storage | cobro por almacenamiento y por descarga | coste de guardar originales + copias optimizadas |
| Cloudflare Workers (opción B) | tramo gratuito diario de peticiones | si el volumen de solicitudes cabe sin pago |
| Cloudflare R2 (opción B) | tramo gratuito de almacenamiento | coste de salida y de clase A/B |
| Cloudinary | tramo gratuito por créditos mensuales | si se mantiene **solo** para imágenes públicas del sitio |
| GitHub (publicación) | límites de API por hora | que el token y el repositorio de salida no limiten el flujo |

**Decisión económica pendiente de Darwin:** ¿se activa facturación (Blaze) en un proyecto nuevo de
STUDIO, o se prefiere la opción B con Worker para no tocar facturación?

---

## G · Plan de implementación por etapas

| Etapa | Contenido | Se puede revertir |
|---|---|---|
| **0 · Base aislada** | crear proyecto Firebase de STUDIO, Auth, reglas iniciales, emulador, repositorio privado del código | sí: el proyecto se borra sin tocar nada más |
| **1 · Editor interno** | `mini-demo/` portado a STUDIO; guardar proyectos en Firestore con versiones; roles PROPIETARIO/EDITOR | sí: datos de prueba, proyecto aislado |
| **2 · Recepción pública** | función de recepción con App Check y límites; formulario con consentimiento; identificador de solicitud | sí: se desactiva la función |
| **3 · Imágenes privadas** | Storage privado, URLs firmadas, validación y reprocesado, limpieza de EXIF | sí: se borran los activos de prueba |
| **4 · Aprobación y publicación** | flujo de aprobación, generación del HTML final, publicación con token de alcance mínimo, historial | sí: se publica en un repositorio de salida con reversión por `git revert` |
| **5 · Respaldos y endurecimiento** | export diario, verificación de restaurabilidad, ensayo trimestral, auditoría legible, segundo factor | sí: son procesos, no datos |

Regla de cada etapa: **no se empieza la siguiente sin las pruebas de aceptación de la anterior en
verde** y sin respaldo verificado.

---

## H · Punto de recuperación propuesto

Antes de tocar nada, cuando Darwin autorice:

1. **Repositorio del código:** repositorio **privado** nuevo (p. ej. `konfiozinc/studio`), con etiqueta
   `release/previo-etapa-0` antes de empezar y una por etapa terminada.
2. **Configuración Firebase:** export de reglas e índices (`firebase firestore:indexes`,
   copia de `firestore.rules`) versionado en ese repositorio.
3. **Datos:** la primera tarea de la etapa 1 es dejar funcionando el export de Firestore, aunque la base
   esté vacía, para que la rutina exista antes que los datos.
4. **Repositorio público `card`:** no se toca. STUDIO no añade ni un archivo allí.
5. **Reversión de una publicación de Mini Web:** `git revert` en el repositorio de salida, nunca
   `reset --hard` ni `force push` (procedimiento ya usado en KZ-MINI-001).

---

## I · Dictamen

**GO condicionado para iniciar el desarrollo**, con cuatro decisiones previas de Darwin:

1. **Plan:** activar Blaze en un proyecto nuevo (opción A, recomendada) o aceptar la opción B con
   Cloudflare Worker. Sin esta decisión, la etapa 2 no puede empezar.
2. **Aislamiento:** confirmar que STUDIO va en un **proyecto Firebase nuevo**, separado del CRM.
3. **Imágenes:** confirmar Storage privado con URL firmada (y reservar Cloudinary solo para material
   público del sitio).
4. **Administración de identidades:** confirmar que las cuentas y roles se crean con la herramienta
   local (patrón `admin-spark.js`) y que Darwin es el único PROPIETARIO.

Con esas cuatro respuestas, la etapa 0 (base aislada) puede ejecutarse en una sesión corta y sin riesgo
para producción.

**NO-GO** si se pretende reutilizar el proyecto `konfio-zinc` (mezcla con el CRM), si se mantiene el
plan Spark sin un servidor alternativo, o si se acepta Cloudinary sin firma para fotografías de
clientes. En cualquiera de esos tres casos el riesgo cae directamente sobre datos de terceros.

---

## J · Lo que esta misión NO hizo

- No creó proyectos, colecciones, usuarios, reglas ni buckets.
- No modificó Firebase, Cloudflare, CRM, GitHub Pages, cuentas, permisos ni credenciales.
- No desplegó ni publicó nada.
- No usó datos personales reales (no hubo ninguna prueba de datos: solo lectura de configuración).
- No tocó el demostrador público `mini-demo/`.

Pendiente de autorización expresa: todo lo descrito en la sección G.
