# KZ-CRM-009 — INTEGRIDAD DE ESTADOS Y CAPTACIÓN

**Dictamen: cambio de reglas PROBADO en emulador (24/24). Publicación: NO autorizada y NO lista**
— falta un dato y una verificación del panel (§4). Sin commit, sin push, sin despliegue, sin datos
reales. Repositorio `konfiozinc/card`, HEAD `c09869c` sin tocar.

---

## 1. Cambio concreto (objetivo 1)

Se aplicó sobre una **copia aislada** —`crm-dev/firestore.rules.kz009`, +740 caracteres—, no sobre
el archivo de producción. El cambio son dos funciones y una condición:

```
function transicionValida(antes, despues) {
  return antes == despues
    || (antes == 'nuevo'      && despues in ['contactado','perdido'])
    || (antes == 'contactado' && despues in ['cotizado','perdido'])
    || (antes == 'cotizado'   && despues in ['ganado','perdido']);
}
function estadoAnterior() {
  return ('estado' in resource.data) ? resource.data.estado : 'nuevo';
}
```
y en la actualización del prospecto, junto a la validación existente de estados:

```
&& transicionValida(estadoAnterior(), request.resource.data.estado)
```

Queda al lado del control que ya existía (`estado in [nuevo, contactado, cotizado, ganado,
perdido]`), que sigue vigente: ese control sólo comprobaba la lista, no el orden.

**Nada más cambia**: ni permisos por rol, ni importes, ni deduplicación, ni notas, ni ventas.

## 2. Recorrido probado (24/24 en emulador, reglas equivalentes a producción)

```
firebase emulators:exec --only auth,firestore --project demo-crm-016 \
  --config crm-dev/emulador-kz009.json "node crm-dev/pruebas-transiciones-009.cjs"
→ RESULTADO TRANSICIONES-009: PASS 24 · FALLA 0
```

**Permitidas (5):** `nuevo→contactado`, `contactado→cotizado`, `cotizado→ganado`, `nuevo→perdido`,
y editar un prospecto **sin** cambiar el estado.

**Rechazadas por el servidor (7):** `nuevo→ganado`, `nuevo→cotizado`, `contactado→ganado`,
`cotizado→contactado`, `ganado→perdido`, `ganado→nuevo`, `perdido→contactado`. Antes de este
cambio, `nuevo→ganado` respondía **200**; ahora **403**.

**Regresión de CRM-007/008 intacta (12):** cotización 49.900 aceptada; **monto 0 → 403**; fuera de
tarifa → 403; aceptar → 200; cambiar el monto tras enviar → 403; mismo teléfono dos veces → 403;
**el rol comercial NO registra ventas → 403** (no se amplió nada); admin cierra por 49.900 → 200;
la venta no se duplica → 409; nota de seguimiento → 200; nota reescrita → 403; borrar prospecto →
403.

## 3. Ventas: sin cambios de privilegio (objetivo 2)

Verificado por regresión: el cierre sigue reservado a `admin` y `ventas`; el rol `comercial`
conserva cotizar y aceptar y **no** gana ninguna capacidad financiera. No se tocó ninguna regla de
`crm_quotes` ni `crm_sales`.

## 4. Captación → conversión: por qué NO se implementa hoy

Lo comprobado con evidencia:

- El formulario público escribe en **`contactos`**, en el proyecto `kzfio-crm`
  (`crm-dev/formulario.html`).
- El panel ya define el ciclo del contacto: `ESTADOS_CONTACTO = ['NUEVO','CONTACTADO','ATENDIDO',
  'DESCARTADO','CONVERTIDO']` (`assets/js/admin/escrituras-local.js:636`). Es decir, **la conversión
  ya está modelada como un estado del contacto**, y por tanto es una acción del panel, no del
  formulario.
- **Los dos conjuntos de reglas no se solapan**: `crm-dev/firestore.rules` (27 KB) define
  `crm_leads`, `crm_quotes`, `crm_sales`… y **no menciona `/contactos`**; el `firestore.rules` de
  la raíz (35 KB) define `/contactos` y **no menciona ninguna colección `crm_*`**.

**Consecuencia:** no se puede añadir la conversión a las reglas del CRM sin saber cuál es el
conjunto realmente desplegado en `kzfio-crm`, porque una regla de `crm_leads` no puede leer
`contactos` si viven en conjuntos distintos, y un `get()` entre conjuntos no existe.

**Diseño recomendado (seguro, sin exposición pública y sin duplicar datos):** conversión como
acción autenticada de administración/ventas en el panel, en **una transacción**:

1. lee `contactos/{id}` y comprueba `estado != CONVERTIDO` y `convertido_a` vacío;
2. crea `crm_leads/{uuidv4}` con `origen` tomado del contacto y referencia al contacto de Origen
   (campo nuevo que habría que **autorizar en la lista blanca** de claves de `crm_leads`);
3. crea `crm_dedup/{telefono}` en la misma transacción (si ya existe, **aborta**: el número ya tiene
   prospecto);
4. marca el contacto `CONVERTIDO` + `convertido_a = leadId`;
5. registra en `crm_audit`.

Nada de esto se implementó: toca la lista blanca de `crm_leads`, el panel y `contactos` a la vez, y
sin confirmar el conjunto desplegado se probaría sobre una arquitectura que no es la real.

## 5. Riesgos de compatibilidad (el principal)

**No verifiqué qué estados escribe el panel del CRM al prospecto.** Si alguna pantalla hace
`nuevo → cotizado` directamente (por ejemplo, al crear una cotización desde un prospecto nuevo) o
permite reabrir un `ganado`, **este cambio la rompería con 403**. Antes de publicar hay que
localizar esos puntos y decidir: o el panel avanza por `contactado`, o la guarda debe admitir ese
salto de forma explícita y documentada.

Riesgo secundario: prospectos heredados sin campo `estado` se tratan como `nuevo`, que es lo
conservador, pero conviene comprobar que ninguno necesite otro tratamiento.

## 6. Requisitos exactos para autorizar la publicación

1. **Confirmar cuál es el conjunto de reglas desplegado en `kzfio-crm`** (¿`crm-dev/firestore.rules`,
   el de la raíz, o una fusión generada?).
2. **Localizar en el panel** todas las escrituras de `estado` del prospecto y confirmar que respetan
   la secuencia (§5).
3. **Decidir la conversión** (§4): dónde vive y si se autoriza añadir la clave de trazabilidad al
   prospecto.
4. Autorización de Darwin para editar las reglas reales, commit y despliegue, con su ventana.
5. Repetir esta batería contra el conjunto definitivo antes de desplegar.

## 7. Evidencia y recuperación

- Reglas candidatas: `crm-dev/firestore.rules.kz009` (aislada).
- Config del emulador: `crm-dev/emulador-kz009.json`.
- Prueba: `crm-dev/pruebas-transiciones-009.cjs`; salida en
  `docs/evidencias/kz-crm-009-transiciones.log`.
- Recuperación: **no hay nada que revertir**; el archivo de reglas de producción
  (`crm-dev/firestore.rules`) y el árbol de otras sesiones quedaron intactos. HEAD `c09869c`.
