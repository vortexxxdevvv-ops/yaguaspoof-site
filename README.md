# YaguaSpoof — sitio Next.js para Vercel

Landing, cuentas, licencias y Stripe en el mismo origen. Base de datos Postgres
gratis (Neon / Vercel Postgres). Las licencias se atan al **HWID** en la primera
activación y no se pueden mover a otro equipo.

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

Tablas: `User`, `License`, `Order`. Si preferís pegar SQL a mano, el DDL está en
`prisma/schema.sql` (SQL Editor de Neon/Vercel/Supabase).

## Vercel + yagua.store

1. Subí el repo a GitHub.
2. Importá `next/` como proyecto en Vercel (framework Next.js).
3. Cargá las variables de `.env.example` en **Settings → Environment Variables**.
4. En **Settings → Domains**, agregá `yagua.store` y `www.yagua.store`.
5. En el registrador, apuntá el dominio a Vercel (A/ALIAS o nameservers).
6. Redeploy. `PUBLIC_URL=https://yagua.store`.

`DATABASE_URL` y `JWT_SECRET` son obligatorios. Sin Stripe, el checkout devuelve
`stripe_not_configured`; con `DEV_GRANT=1` se pueden emitir claves de prueba.

## Stripe

Webhook:

```
https://yagua.store/api/stripe/webhook
```

Evento: `checkout.session.completed`. Copiá el signing secret a
`STRIPE_WEBHOOK_SECRET`.

## Gmail

`SMTP_USER` = cuenta de Gmail, `SMTP_PASS` = App Password. La clave de licencia
se envía al correo de la cuenta después del pago.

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
`/api/checkout`, `/api/stripe/webhook`, `/api/trial`, `/api/dev/grant`,
`/api/license`, `/api/license/redeem`, `/api/license/activate`,
`/api/license/verify`, `/api/health`.
