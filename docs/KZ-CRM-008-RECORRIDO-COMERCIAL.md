# KZ-CRM-008 — RECORRIDO COMERCIAL COMPLETO

**Dictamen pruebas locales: PASS 28/28.** **Dictamen publicación: NO-GO** (no autorizada; y hay
un punto a decidir antes: ver §4).
Repositorio `konfiozinc/card`, rama `main`, HEAD `c09869c` (KZ-CRM-007). Sin commits, sin push,
sin despliegue, sin datos de producción.

---

## 1. Qué se probó

Prueba focalizada `crm-dev/pruebas-flujo-008.cjs` contra los emuladores (auth 9099, Firestore
8080) y **las reglas de producción** (`crm-dev/firestore.rules`, la que carga
`crm-dev/emulador-produccion.json` — no la versión de emulador):

```
firebase emulators:exec --only auth,firestore --project demo-crm-016 \
  --config crm-dev/emulador-produccion.json "node crm-dev/pruebas-flujo-008.cjs"
→ RESULTADO FLUJO-008: PASS 28 · FALLA 0
```

Recorrido real ejercitado: **prospecto → cotización → seguimiento → cierre**, con tres roles
(admin, ventas, comercial) sembrados por el propietario del emulador.

## 2. Qué funciona (28 comprobaciones)

| Etapa | Comprobado |
|---|---|
| Roles | sólo el procedimiento privilegiado crea fichas; un usuario **no** puede crearse la suya (403) |
| Entrada del prospecto | alta con UUID v4 + marcador de dedup en la **misma transacción**; nace en `nuevo`; conserva `origen: formulario-web` |
| Duplicados | el mismo teléfono **no** entra dos veces (403); un prospecto sin su marcador se rechaza (403) |
| Cotización | Básica 49.900 aceptada; **monto 0 → 403**; **sin monto → 403**; **monto fuera de tarifa → 403** |
| Seguimiento | nota creada; **una nota no se puede reescribir** (403); `nuevo→contactado→cotizado`; estado inventado → 403 |
| Cierre | cotización a `aceptada`; **el monto de una cotización ya enviada no se puede cambiar** (403); venta con importe distinto → 403; **cierre por 49.900 → 200**; **segunda venta sobre la misma cotización → bloqueada** (409); `cotizado→ganado` |
| Integridad | nadie borra un prospecto desde el navegador (403); el prospecto acaba en `ganado` y la venta guarda 49.900 |

**Ninguna cotización puede salir en cero**: el servidor amarra `monto` a `49900`/`99900`
(`firestore.rules:380`), y `reglas-cotizacion.js` (KZ-CRM-007) lo corta antes en el navegador.
**No hay duplicados**: dedup por teléfono en transacción y una venta por cotización (el id del
documento es el id de la cotización).

## 3. Tarifas: contrastadas, no inventadas

| Fuente | Valor |
|---|---|
| `9-AGENTES-IA/BASE-CONOCIMIENTO-CANONICA.md:58-59` | Básica **$49.900** · Pro **$99.900** |
| Reglas de producción (`firestore.rules:380`) | exige exactamente `49900` / `99900` |
| Panel (`escrituras-local.js:820-821`, `cotizacion-nueva.js:45-46`) | los mismos dos valores |

Coinciden las tres. No se introdujo ninguna tarifa, comisión ni promoción.

## 4. Hallazgos (no rompen el recorrido, pero conviene decidir)

1. **Las reglas no imponen la secuencia de estados.** `nuevo → ganado` directo se acepta
   (HTTP 200): sólo se valida que el estado pertenezca a `nuevo|contactado|cotizado|ganado|perdido`
   (`firestore.rules:310`). El orden lo pone la interfaz, no el servidor.
2. **El cierre está reservado a admin y ventas.** Un `comercial` puede crear y aceptar la
   cotización pero **no** registrar la venta (403). Si el panel le muestra el botón de cierre,
   fallará: hay que confirmar que el flujo real de UneFibra/KONFÍO es así.
3. **Dos puertas de entrada distintas.** El formulario web (`crm-dev/formulario.html` →
   `escrituras-local.js:669-676`) escribe en **`contactos`**, no en `crm_leads`; el prospecto del
   CRM se crea desde el panel. El enum `origen` de `crm_leads` admite `formulario-web`, así que
   conviene confirmar si el paso de `contactos` a prospecto es manual a propósito.
4. **Los enlaces de WhatsApp conservan los datos**: el mensaje prearmado lleva nombre, teléfono y
   servicio (`cotizacion-nueva.js:262`, `escrituras-local.js:603`), y `origen` sobrevive al alta
   (probado). No hay pérdida de contexto comercial en el enlace.

## 5. Correcciones aplicadas

**Ninguna al producto**: no se detectó ningún bloqueo real del recorrido. Todos los defectos
encontrados durante la prueba estaban en **mi propia prueba** y se corrigieron ahí (creación con
precondición `exists:false` para que se evalúe `allow create`, lectura del documento en vez del
envoltorio, `tipo: nota` en lugar de un tipo inexistente, y duplicado que responde `409`, no 403).

Archivos nuevos, **sin seguimiento y sin commit**: `crm-dev/pruebas-flujo-008.cjs`,
`docs/evidencias/kz-crm-008-flujo.log` y este informe.

## 6. Bloqueos externos para publicar

1. **Autorización de Darwin** para commit/push y para desplegar (no se ha hecho ninguno).
2. **Decidir §4.1 y §4.2** antes de publicar: si se quiere que el servidor imponga la secuencia
   de estados, o que el comercial cierre, hay que cambiar reglas con su propia misión y su propia
   prueba de reglas.
3. **Validación en producción** (una cotización real de extremo a extremo) requiere datos reales
   y una ventana autorizada.

## 7. Punto de recuperación

HEAD `c09869c` sin cambios y el árbol ajeno intacto (4 entradas sin commitear, 3 previas). No hay
nada que revertir: no se editó ningún archivo existente.
