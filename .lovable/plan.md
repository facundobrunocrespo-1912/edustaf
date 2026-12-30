
## Qué se construye

- Al registrarse, el usuario entra automáticamente en **prueba gratis de 7 días**.
- A los 7 días, si no adhirió tarjeta, la app queda bloqueada hasta suscribirse.
- "Suscribirse" abre Mercado Pago, el usuario carga su tarjeta una vez, y MP cobra $30.000 ARS cada mes automáticamente.
- Mercado Pago avisa a la app por webhook cuando un pago entra, falla o el usuario cancela, y el acceso se actualiza solo.

## Base de datos

Nueva tabla `subscriptions`:
- `user_id`, `status` (`trialing` / `active` / `past_due` / `canceled`)
- `trial_ends_at` (ahora + 7 días al crearse)
- `mp_preapproval_id`, `current_period_end`

Trigger en signup que crea la fila con `status='trialing'`. RLS: el usuario lee solo lo suyo; el webhook escribe con service role.

## Backend (server functions + ruta pública)

- `createSubscription` (server fn autenticada): llama a la API de MP `/preapproval` con monto 30000 ARS, frecuencia mensual, `back_url` y `external_reference = user_id`. Devuelve `init_point` para redirigir.
- `getMySubscription` (server fn autenticada): devuelve estado, días restantes de trial y si tiene preapproval activa.
- `/api/public/mp-webhook` (ruta pública): valida la notificación con `x-signature` HMAC, consulta MP por la preapproval, y actualiza `subscriptions` (activa, vencida, cancelada).

## Frontend

- `SubscriptionGate` que envuelve la app: muestra banner con días restantes durante el trial, y pantalla bloqueante con botón "Suscribirme por $30.000/mes" cuando el trial venció o el pago falló.
- Vista de "Mi suscripción" con estado y botón para suscribirse / re-suscribirse.

## Secrets

- `MP_ACCESS_TOKEN` (producción, lo pido al final).
- `MP_WEBHOOK_SECRET` (secret de firma del webhook de MP, lo configurás en el panel de MP y me lo pasás).
- `APP_URL` ya existe — se usa para `back_url` y `notification_url`.

## Detalles técnicos

- Endpoint MP: `POST https://api.mercadopago.com/preapproval` con `auto_recurring: { frequency: 1, frequency_type: "months", transaction_amount: 30000, currency_id: "ARS" }`.
- `notification_url`: `${APP_URL}/api/public/mp-webhook`.
- El webhook trae `{ type, data.id }`; hago `GET /preapproval/{id}` con el access token para leer el estado real (no confío en el body).
- Validación de firma: header `x-signature` (`ts=...,v1=...`) + `x-request-id`, HMAC-SHA256 con `MP_WEBHOOK_SECRET` sobre el template `id:<data.id>;request-id:<req-id>;ts:<ts>;`, comparación timing-safe.
- Estados que mapeo: `authorized` → `active`, `paused`/`cancelled` → `canceled`, fallo de cobro → `past_due`.

## Verificación

- Build limpio.
- Crear usuario nuevo → ver banner de 7 días.
- Forzar `trial_ends_at` en el pasado → ver pantalla bloqueante.
- Probar flujo con credenciales TEST de MP y tarjeta de prueba antes de poner las de producción.
