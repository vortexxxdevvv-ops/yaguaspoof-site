# YaguaSpoof — sitio Next.js para Vercel

Landing, cuentas, licencias y pagos por **transferencia + ticket** en el mismo
origen. Base de datos Postgres gratis (Neon / Vercel Postgres). Las licencias se
atan al **HWID** en la primera activación y no se pueden mover a otro equipo.

## Desarrollo

```bash
cd next
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
npx prisma db push
npm run dev
```

Abrí `http://localhost:3000`.

## Base de datos

1. En Vercel: **Storage → Create Database → Postgres** (Neon free) o creá un
   proyecto en <https://neon.tech>.
2. Copiá la cadena `DATABASE_URL` (con `sslmode=require`).
3. Una vez, contra esa base:

```bash
cd next
npx prisma db push
```

Tablas: `User`, `License`, `Order`, `Ticket`. Si preferís pegar SQL a mano, el
DDL está en `prisma/schema.sql` (SQL Editor de Neon/Vercel/Supabase).

La cadena **unpooled** (`DATABASE_URL_UNPOOLED`) es la que conviene para DDL; la
pooled va en runtime.

## Vercel + yagua.store

1. Subí el repo a GitHub.
2. Importá `next/` como proyecto en Vercel (framework Next.js).
3. Cargá las variables de `.env.example` en **Settings → Environment Variables**.
4. En **Settings → Domains**, agregá `yagua.store` y `www.yagua.store`.
5. En el registrador, apuntá el dominio a Vercel (A/ALIAS o nameservers).
6. Redeploy. `PUBLIC_URL=https://yagua.store`.

`DATABASE_URL`, `JWT_SECRET` y `LICENSE_SECRET_HEX` son obligatorios.

## Pago por transferencia

No hay Stripe. El flujo es:

1. El usuario elige plan en `/` o en la cuenta.
2. `POST /api/checkout` crea un `Order` en `pending_transfer` con código
   `YGS-XXXX-XXXX` y monto en centavos.
3. La web muestra alias/CBU/titular y el importe exacto.
4. El usuario abre un ticket con asunto, mensaje y comprobante
   (PNG/JPG/WEBP/PDF, hasta 4 MB) → `POST /api/tickets`.
5. El admin revisa y aprueba → `POST /api/admin/tickets/:id` con
   `{"action":"approve"}`. Eso emite la `License`, marca el pedido `paid` y
   manda la clave al Gmail de la cuenta.

Datos bancarios: `BANK_ALIAS`, `BANK_CBU`, `BANK_HOLDER`, `BANK_CURRENCY`,
`BANK_NOTES`.

## Panel de admin

Todas las rutas piden `ADMIN_KEY` en el header `x-admin-key` o en `?key=`.

```
GET  /api/admin/tickets?status=open
POST /api/admin/tickets/:id      {"action":"approve"|"reject","note":"..."}
GET  /api/admin/tickets/:id/receipt    ver el comprobante
```

Aprobación por URL:

```bash
curl -X POST "https://yagua.store/api/admin/tickets/12?key=TU_ADMIN_KEY" ^
  -H "Content-Type: application/json" ^
  -d "{\"action\":\"approve\"}"
```

Si `SMTP_USER` no está configurado, la clave igual se emite y se ve en la cuenta;
el mail solo se saltea y queda en los logs.

## Gmail

`SMTP_USER` = cuenta de Gmail, `SMTP_PASS` = App Password. La clave de licencia
se envía al correo de la cuenta cuando el pedido se aprueba.

## HWID

La licencia se emite sin HWID y se **ata en la primera activación**:

```
POST /api/license/activate
{ "key": "YGS...", "hwid": "{GUID-DEL-SEAT}" }
```

- Si la licencia no tiene HWID, lo guarda.
- Si ya tiene otro HWID, devuelve `409 hwid_mismatch`.
- El spoofer manda `lic::MachineToken()`; la licencia local queda atada al mismo
  seat. Copiar el archivo de licencia a otro equipo no sirve: el server rechaza
  el nuevo HWID y el chequeo local del seat también.

El panel web muestra el HWID guardado en la cuenta.

## Conectar el spoofer

Compilá el panel con el dominio:

```bash
cd web
set VITE_API_URL=https://yagua.store
npm run panel
```

El `YaguaSpoof.exe` queda apuntando a `https://yagua.store`. La activación online
del host usa el mismo dominio (`YAGUA_API_URL` permite override para desarrollo).

## Endpoints

`/api/auth/register`, `/api/auth/login`, `/api/me`, `/api/plans`,
`/api/bank`, `/api/checkout`, `/api/orders`, `/api/tickets`, `/api/trial`,
`/api/dev/grant`, `/api/license`, `/api/license/redeem`,
`/api/license/activate`, `/api/license/verify`, `/api/health`,
`/api/admin/tickets`, `/api/admin/tickets/:id`, `/api/admin/tickets/:id/receipt`.
