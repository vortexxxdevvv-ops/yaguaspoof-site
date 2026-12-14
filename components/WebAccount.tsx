import { useState } from "react";
import {
  Check,
  Copy,
  CreditCard,
  Download,
  FileUp,
  KeyRound,
  Landmark,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import type { Account, AccountLicense, OrderInfo } from "@/lib/api";
import { formatDate, maskKey } from "@/lib/utils";
import { Logo } from "./Logo";
import { useLang } from "@/lib/i18n";
import { Button } from "./ui/button";

function spanLabel(license: AccountLicense) {
  const ms = license.expiresAt * 1000 - Date.now();
  if (ms <= 0) return "vencida";
  const hours = Math.ceil(ms / 3600000);
  return hours <= 24 ? `${hours} h` : `${Math.ceil(hours / 24)} días`;
}
function daysLeft(license: AccountLicense) {
  return Math.max(0, Math.ceil((license.expiresAt * 1000 - Date.now()) / 86400000));
}

function orderStatus(status: string) {
  if (status === "pending_transfer") return { label: "pendiente de pago", tone: "warn" as const };
  if (status === "paid") return { label: "pagado", tone: "ok" as const };
  if (status === "rejected") return { label: "rechazado", tone: "bad" as const };
  if (status === "trial") return { label: "prueba", tone: "ok" as const };
  return { label: status, tone: "warn" as const };
}

function money(order: OrderInfo) {
  return `${order.currency} ${(order.amount / 100).toFixed(2)}`;
}

export default function WebAccount({
  account,
  onRenew,
  onLogout,
  onOpenOrder,
  onRefresh,
  onRedeem,
}: {
  account: Account;
  onRenew: () => void;
  onLogout: () => void;
  onOpenOrder: (order: OrderInfo) => void;
  onRefresh: () => void;
  onRedeem: () => void;
}) {
  const { t } = useLang();
  const [revealed, setRevealed] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const licenses = account.licenses?.length
    ? account.licenses
    : account.license
      ? [account.license]
      : [];
  const orders = account.orders ?? [];
  const tickets = account.tickets ?? [];
  const pending = orders.filter((order) => order.status === "pending_transfer");

  const copy = async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopied(key);
      window.setTimeout(() => setCopied((value) => (value === key ? null : value)), 1600);
    } catch {
      /* clipboard may need a user gesture; the key is selectable */
    }
  };

  return (
    <div className="relative z-2 min-h-full pb-16">
      <div className="read-layer center" aria-hidden="true" />
      <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 px-5 pt-6">
        <Logo />
        <div className="flex items-center gap-2.5">
          <span className="hidden items-center gap-2 rounded-full border border-[var(--line)] bg-[rgba(3,22,27,.5)] px-3.5 py-2 font-mono text-[10.5px] text-[var(--dim)] sm:flex">
            <Mail className="size-3.5 text-mint/60" />
            {account.user.email}
          </span>
          {account.user.role === "admin" && (
            <a
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-mint/30 bg-mint/[0.07] px-2.5 py-1.5 text-[11px] text-mint/85 transition hover:border-mint/50 hover:text-mint"
            >
              <ShieldCheck className="size-3.5" />
              Panel de admin
            </a>
          )}
          <Button variant="ghost" size="sm" onClick={onRefresh}>
            <RefreshCw className="size-3.5" />
            {t("accRefresh")}
          </Button>
          <Button variant="ghost" size="sm" onClick={onLogout}>
            <LogOut className="size-3.5" />
            {t("accLogout")}
          </Button>
        </div>
      </header>

      <section className="mx-auto mt-12 w-full max-w-[1120px] px-5">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mint/70">
          <ShieldCheck className="size-3.5" />
          cuenta YaguaSpoof
        </div>
        <h1 className="mt-4 max-w-[20ch] text-[clamp(30px,4.4vw,50px)] font-semibold leading-[1.03] tracking-[-0.03em] text-foam">
          {t("accTitle")}
        </h1>
        <p className="mt-4 max-w-[62ch] text-[13px] leading-relaxed text-[var(--dim)]">
          Esta cuenta es la misma que abre YaguaSpoof.exe. El correo y la contraseña que usaste acá
          sirven para iniciar sesión en el spoofer; las claves que compres quedan vinculadas a este
          perfil.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-4">
          <div className="glass-soft p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--faint)]">Cuenta</p>
            <p className="mt-2 truncate text-[13px] text-foam">{account.user.email}</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-[10px] text-mint/70">
              <Check className="size-3" /> vinculada al spoofer
            </p>
          </div>
          <div className="glass-soft p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--faint)]">Licencias</p>
            <p className="mt-2 text-[13px] text-foam">{licenses.length || "—"}</p>
            <p className="mt-1 font-mono text-[10px] text-[var(--faint)]">activas o históricas</p>
          </div>
          <div className="glass-soft p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--faint)]">Pagos</p>
            <p className="mt-2 text-[13px] text-foam">{pending.length ? `${pending.length} pendiente` : "al día"}</p>
            <p className="mt-1 font-mono text-[10px] text-[var(--faint)]">transferencia + ticket</p>
          </div>
          <div className="glass-soft p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--faint)]">Acceso</p>
            <p className="mt-2 text-[13px] text-foam">Clave por Gmail</p>
            <p className="mt-1 font-mono text-[10px] text-[var(--faint)]">atada al HWID del equipo</p>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 w-full max-w-[1120px] px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-medium text-foam">Historial de licencias</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onRedeem}>
              <KeyRound className="size-3.5" />
              {t("accActivate")}
            </Button>
            <Button size="sm" onClick={onRenew}>
              <CreditCard className="size-3.5" />
              {t("accBuy")}
            </Button>
          </div>
        </div>

        {licenses.length === 0 && (
          <div className="glass mt-4 flex flex-col items-center gap-4 p-9 text-center">
            <span className="grid size-12 place-items-center rounded-full border border-mint/25 bg-mint/[0.07] text-mint">
              <KeyRound className="size-5" />
            </span>
            <div>
              <p className="text-[16px] font-medium text-foam">Todavía no hay una clave en esta cuenta.</p>
              <p className="mt-1.5 text-[12px] text-[var(--dim)]">
                Elegí un plan, transferí el monto y subí el comprobante en el ticket.
              </p>
            </div>
            <Button onClick={onRenew}>Ver planes</Button>
          </div>
        )}

        <div className="mt-4 grid gap-4">
          {licenses.map((license) => {
            const left = daysLeft(license);
            const active = license.active && left > 0;
            const open = revealed === license.key;
            return (
              <article key={`${license.key}-${license.issuedAt}`} className="glass p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-[17px] font-semibold text-foam">{license.planName}</h3>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                          active
                            ? "border-mint/30 bg-mint/[0.08] text-mint/85"
                            : "border-[var(--danger)]/30 bg-[var(--danger)]/[0.07] text-[var(--danger)]"
                        }`}
                      >
                        {active ? "activa" : "vencida"}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-[var(--dim)]">
                      {license.plan} · vence el {formatDate(license.expiresAt)}
                      {active ? ` · ${spanLabel(license)}` : ""}
                    </p>
                  </div>
                  <div className="rounded-lg border border-[var(--line-soft)] bg-[rgba(2,16,20,.55)] px-3 py-2">
                    <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[var(--faint)]">Clave</p>
                    <p className="mt-1 max-w-[360px] truncate font-mono text-[11px] text-mint">
                      {open ? license.key : maskKey(license.key)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-[11px] text-[var(--dim)] transition hover:bg-mint/[0.07] hover:text-foam"
                    onClick={() => setRevealed(open ? null : license.key)}
                  >
                    {open ? "Ocultar clave" : "Mostrar clave"}
                  </button>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-[11px] text-[var(--dim)] transition hover:bg-mint/[0.07] hover:text-foam"
                    onClick={() => void copy(license.key)}
                  >
                    {copied === license.key ? <Check className="size-3 text-mint" /> : <Copy className="size-3" />}
                    {copied === license.key ? "Copiada" : "Copiar"}
                  </button>
                  <span className="font-mono text-[10px] text-[var(--faint)]">
                    {license.device ? `HWID ${license.device.slice(0, 14)}…` : "sin activar en un equipo"}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-10 w-full max-w-[1120px] px-5">
        <h2 className="text-[15px] font-medium text-foam">Pedidos</h2>
        {orders.length === 0 ? (
          <p className="mt-3 font-mono text-[11px] text-[var(--faint)]">todavía no hay pedidos en esta cuenta.</p>
        ) : (
          <div className="mt-4 grid gap-3">
            {orders.map((order) => {
              const state = orderStatus(order.status);
              const canUpload = order.status === "pending_transfer";
              return (
                <article
                  key={order.id}
                  className="glass flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] text-foam">{order.code ?? `#${order.id}`}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                          state.tone === "ok"
                            ? "border-mint/30 bg-mint/[0.08] text-mint/85"
                            : state.tone === "bad"
                              ? "border-[var(--danger)]/30 bg-[var(--danger)]/[0.07] text-[var(--danger)]"
                              : "border-[var(--warn)]/30 bg-[var(--warn)]/[0.08] text-[var(--warn)]"
                        }`}
                      >
                        {state.label}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-[10.5px] text-[var(--faint)]">
                      {order.plan} · {order.days} días · {money(order)} · {formatDate(order.createdAt)}
                    </p>
                    {order.note && <p className="mt-1 text-[11px] text-[var(--dim)]">{order.note}</p>}
                  </div>
                  {canUpload ? (
                    <Button size="sm" onClick={() => onOpenOrder(order)}>
                      <FileUp className="size-3.5" />
                      Subir comprobante
                    </Button>
                  ) : (
                    <span className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--faint)]">
                      <Landmark className="size-3" /> transferencia
                    </span>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="mx-auto mt-10 w-full max-w-[1120px] px-5">
        <h2 className="text-[15px] font-medium text-foam">Tickets</h2>
        {tickets.length === 0 ? (
          <p className="mt-3 font-mono text-[11px] text-[var(--faint)]">sin tickets abiertos.</p>
        ) : (
          <div className="mt-4 grid gap-3">
            {tickets.map((ticket) => (
              <article key={ticket.id} className="glass flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Ticket className="size-3.5 text-mint/60" />
                    <span className="text-[12.5px] text-foam">
                      #{ticket.id} · {ticket.subject}
                    </span>
                    <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--faint)]">
                      {ticket.status === "open" ? "en revisión" : ticket.status}
                    </span>
                  </div>
                  <p className="mt-1 font-mono text-[10.5px] text-[var(--faint)]">
                    {formatDate(ticket.createdAt)}
                    {ticket.hasReceipt ? " · comprobante adjunto" : ""}
                  </p>
                  {ticket.adminNote && (
                    <p className="mt-1 text-[11px] text-[var(--dim)]">Admin: {ticket.adminNote}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto mt-10 w-full max-w-[1120px] px-5">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#74acdf]/20 bg-[#74acdf]/[0.05] px-4 py-3.5">
          <KeyRound className="size-4 text-[#a9d4f5]" />
          <p className="min-w-[240px] flex-1 text-[12px] leading-relaxed text-[var(--dim)]">
            Para usar el spoofer, abrí <b className="text-foam">YaguaSpoof.exe</b> e iniciá sesión con{" "}
            <b className="text-foam">{account.user.email}</b>. La clave aparece sola en la cuenta y queda
            atada al HWID de ese equipo.
          </p>
          <a
            href="/YaguaSpoof.exe"
            download
            className="inline-flex items-center gap-2 rounded-lg border border-[#74acdf]/35 bg-[#74acdf]/[0.1] px-3 py-2 text-[11px] font-medium text-[#c6e2f7] transition hover:border-[#74acdf]/60 hover:bg-[#74acdf]/[0.18]"
          >
            <Download className="size-3.5" />
            Descargar spoofer
          </a>
        </div>
      </section>
    </div>
  );
}
