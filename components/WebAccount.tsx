import { useState } from "react";
import { Check, Copy, CreditCard, KeyRound, LogOut, Mail, ShieldCheck } from "lucide-react";
import type { Account, AccountLicense } from "@/lib/api";
import { formatDate, maskKey } from "@/lib/utils";
import { Logo } from "./Logo";
import { Button } from "./ui/button";

function daysLeft(license: AccountLicense) {
  return Math.max(0, Math.ceil((license.expiresAt * 1000 - Date.now()) / 86400000));
}

export default function WebAccount({
  account,
  onRenew,
  onLogout,
}: {
  account: Account;
  onRenew: () => void;
  onLogout: () => void;
}) {
  const [revealed, setRevealed] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const licenses = account.licenses?.length
    ? account.licenses
    : account.license
      ? [account.license]
      : [];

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
          <Button variant="ghost" size="sm" onClick={onLogout}>
            <LogOut className="size-3.5" />
            Salir
          </Button>
        </div>
      </header>

      <section className="mx-auto mt-12 w-full max-w-[1120px] px-5">
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mint/70">
          <ShieldCheck className="size-3.5" />
          cuenta YaguaSpoof
        </div>
        <h1 className="mt-4 max-w-[20ch] text-[clamp(30px,4.4vw,50px)] font-semibold leading-[1.03] tracking-[-0.03em] text-foam">
          Tus licencias, en un solo lugar.
        </h1>
        <p className="mt-4 max-w-[62ch] text-[13px] leading-relaxed text-[var(--dim)]">
          Esta cuenta es la misma que abre YaguaSpoof.exe. El correo y la contraseña que usaste acá
          sirven para iniciar sesión en el spoofer; las claves que compres quedan vinculadas a este
          perfil.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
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
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--faint)]">Acceso</p>
            <p className="mt-2 text-[13px] text-foam">Clave por Gmail</p>
            <p className="mt-1 font-mono text-[10px] text-[var(--faint)]">la misma clave viaja con la cuenta</p>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 w-full max-w-[1120px] px-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-medium text-foam">Historial de licencias</h2>
          <Button size="sm" onClick={onRenew}>
            <CreditCard className="size-3.5" />
            Comprar o renovar
          </Button>
        </div>

        {licenses.length === 0 && (
          <div className="glass mt-4 flex flex-col items-center gap-4 p-9 text-center">
            <span className="grid size-12 place-items-center rounded-full border border-mint/25 bg-mint/[0.07] text-mint">
              <KeyRound className="size-5" />
            </span>
            <div>
              <p className="text-[16px] font-medium text-foam">Todavía no hay una clave en esta cuenta.</p>
              <p className="mt-1.5 text-[12px] text-[var(--dim)]">
                Elegí un plan y la clave sale al Gmail registrado y queda acá.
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
                      {active ? ` · ${left} días` : ""}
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

        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border border-[#74acdf]/20 bg-[#74acdf]/[0.05] px-4 py-3.5">
          <KeyRound className="size-4 text-[#a9d4f5]" />
          <p className="text-[12px] leading-relaxed text-[var(--dim)]">
            Para usar el spoofer, abrí <b className="text-foam">YaguaSpoof.exe</b> e iniciá sesión con{" "}
            <b className="text-foam">{account.user.email}</b>. La clave aparece sola en la cuenta.
          </p>
        </div>
      </section>
    </div>
  );
}
