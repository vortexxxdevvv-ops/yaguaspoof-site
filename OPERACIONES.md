# YaguaSpoof — manual de operaciones

Todo lo que hace falta para vender, entregar y dar soporte sin tocar código.

---

## 1. Qué corre dónde

| Pieza | Dónde vive |
|---|---|
| Web, cuentas, licencias, API | Vercel → `yagua.store` |
| Base de datos | Neon Postgres (proyecto `SpooferYaguarDatabase`) |
| Bot de Discord | Misma app de Vercel (API REST, sin gateway) |
| Spoofer | `build\YaguaSpoof.exe`, servido en `/YaguaSpoof.exe` |
| Repo | `github.com/vortexxxdevvv-ops/yaguaspoof-site` |

Deploy: `vercel deploy --environment production` desde `NyxoriaRust\next`.

---

## 2. Flujo de una venta

1. El cliente se registra en la web con su Gmail.
2. Elige plan → se crea el pedido `YGS-XXXX-XXXX` con monto exacto.
3. Transfiere a los datos que muestra el pedido (CVU `0000003100087156264621`).
4. Sube el comprobante en el ticket.
5. El bot publica en **#STAFF-pedidos**: Gmail, usuario, ticket, pedido, plan, monto y **HWID**.
6. Un admin toca **Aprobar y emitir** en Discord.
7. Se emite la licencia atada al HWID registrado, el pedido pasa a `paid` y la clave aparece en la cuenta.

La aprobación **solo** existe en Discord. En la web el ticket es de lectura.

---

## 3. Tareas del día a día

### Aprobar / rechazar
En `#STAFF-pedidos`, botones del mensaje. El resultado edita el mismo mensaje.

### Reenviar un ticket que no llegó
`https://yagua.store/admin` → Tickets → **Reenviar a Discord**.

### Liberar el asiento (cliente cambió de PC)
`/admin` → Cuentas → **Liberar HWID**.
Borra el HWID de sus licencias; la próxima activación lo ata al equipo nuevo.

### Dar de baja una compra
`/admin` → Pedidos → **Eliminar**. Borra el pedido y **revoca las licencias** de esa cuenta.

### Borrar una cuenta entera
`/admin` → Cuentas → **Eliminar cuenta**. Cascada: licencias, pedidos y tickets.

### Emitir una clave a mano
No hay botón. Se hace con el botón de aprobar sobre un ticket real, o con un script:

```js
// en NyxoriaRust\next
const { PrismaClient } = require("@prisma/client");
const { createHmac, randomBytes } = require("node:crypto");
const p = new PrismaClient();
const secret = Buffer.from(process.env.LICENSE_SECRET_HEX, "hex");
const days = 30, tier = "standard";
const now = Math.floor(Date.now() / 1000), exp = now + days * 86400;
const payload = `exp=${exp};sn=${randomBytes(4).toString("hex")};tier=${tier}`;
const mac = createHmac("sha256", secret).update(payload).digest().subarray(0, 12);
console.log(`YGS.${Buffer.from(payload).toString("base64url")}.${mac.toString("base64url")}`);
```

Una clave firmada pero que no existe en la base **no activa**: `/api/license/activate` la rechaza. Para que sirva tiene que estar en la tabla `License`.

---

## 4. Variables de entorno (Vercel)

```
DATABASE_URL            Neon, pooled
DATABASE_URL_UNPOOLED   Neon, para migraciones
LICENSE_SECRET_HEX      firma de licencias (== usermode\license_secret.h)
JWT_SECRET              sesiones
ADMIN_KEY               llave del panel + secreto interno de Discord
ADMIN_EMAILS            elbatysa@gmail.com
PUBLIC_URL              https://yagua.store
BANK_CBU                CVU/CBU de cobro
BANK_CURRENCY           moneda del pedido
SMTP_USER / SMTP_PASS   Gmail + App Password (pendiente)
DISCORD_APPLICATION_ID  1581572709773475864
DISCORD_PUBLIC_KEY      firma de interacciones
DISCORD_BOT_TOKEN       bot
DISCORD_ADMIN_CHANNEL_ID  #STAFF-pedidos
DEV_GRANT               0 en producción
```

Cambiar cualquiera requiere redeploy.

---

## 5. Antes de publicar — checklist

- [ ] `SMTP_USER` y `SMTP_PASS` cargados → health devuelve `mail: true`
- [ ] Invite de Discord apuntando a `#general`, no a `#STAFF-pedidos`
- [ ] `BANK_HOLDER` con el nombre real de la cuenta
- [ ] Moneda y precios confirmados (hoy USD)
- [ ] Probar una compra real de punta a punta con un monto chico
- [ ] Rotar `DISCORD_BOT_TOKEN` (pasó por chat)
- [ ] Cambiar la contraseña de Gmail si se compartió

Verificación rápida: `https://yagua.store/api/health`

```json
{"db":true,"schema":true,"licenseSecret":true,"admin":true,
 "bankReady":true,"mail":false,"discord":"bot","devGrant":false}
```

---

## 6. Límites y decisiones tomadas

- **Sin Stripe.** Transferencia + ticket manual.
- **Sin modo de prueba de Windows.** El driver entra por mapper; `testsigning` queda en `No`.
- **Una clave por equipo.** HWID = CPU + RAM + tamaño del disco del sistema.
- **El bot se ve desconectado.** Usa solo la API REST; no abre gateway. Es normal.
- **Cuentas solo en la web.** El registro desde el exe está bloqueado por origen.
- **Prueba gratuita:** 5 horas, una por cuenta.

---

## 7. Si algo se rompe

| Síntoma | Qué mirar |
|---|---|
| El bot no publica | health `discord`; permisos del canal; logs de Vercel |
| "La aplicación no respondió" en Discord | el trabajo tardó >3 s; ya está resuelto con ACK diferido |
| La clave no activa | ¿está en la tabla `License`? ¿HWID distinto? |
| El exe dice "licencia de otro equipo" | liberar HWID desde `/admin` |
| El exe dice "revocada" | la licencia ya no existe en la base |
| Panel en blanco | falta WebView2 en el equipo |
| No llega el mail | `mail: false` en health; cargar App Password |

Logs: `vercel logs --deployment <url>` · `C:\ProgramData\531Spoofer\state.json`
