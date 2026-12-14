"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, Download, Landmark, Loader2, LogOut, Upload } from "lucide-react";
import type { Account, BankInfo, OrderInfo } from "@/lib/api";
import { api, ApiError } from "@/lib/api";
import { Logo } from "./Logo";
import { useLang } from "@/lib/i18n";
import { Button } from "./ui/button";

function money(order: OrderInfo) {
  return `${order.currency} ${(order.amount / 100).toFixed(2)}`;
}

function statusLabel(status: string) {
  if (status === "pending_transfer") return "pendiente";
  if (status === "paid") return "pagado";
  if (status === "rejected") return "rechazado";
  if (status === "trial") return "prueba";
  return status;
}

export default function TransferPurchase({
  token,
  account,
  planId,
  planLabel,
  billing,
  existingOrder,
  onDone,
  onBack,
  onLogout,
}: {
  token: string;
  account: Account;
  planId?: string;
  planLabel?: string;
  billing: "monthly" | "weekly";
  existingOrder?: OrderInfo;
  onDone: () => void;
  onBack: () => void;
  onLogout: () => void;
}) {
  const { t } = useLang();
  const [period, setPeriod] = useState<"weekly" | "monthly">("weekly");
  const [order, setOrder] = useState<OrderInfo | null>(existingOrder ?? null);
  const [bank, setBank] = useState<BankInfo | null>(null);
  const [label, setLabel] = useState(planLabel ?? existingOrder?.plan ?? "");
  const [loading, setLoading] = useState(!existingOrder);
  const [error, setError] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [ticket, setTicket] = useState<{ id: number; status: string } | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    if (existingOrder) {
      setOrder(existingOrder);
      setSubject(`Comprobante ${existingOrder.code ?? existingOrder.id}`);
      void api
        .bank()
        .then((result) => setBank(result.bank))
        .catch(() => undefined);
      setLoading(false);
      return;
    }

    if (!planId) {
      setError("falta el plan");
      setLoading(false);
      return;
    }

    void api
      .checkout(token, planId, period, (window.localStorage.getItem("ygs.currency") as "USD" | "ARS") ?? "USD")
      .then((result) => {
        setOrder(result.order);
        setBank(result.bank);
        setLabel(result.plan.name);
        setSubject(`Comprobante ${result.order.code ?? result.order.id}`);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.message : "no se pudo crear el pedido");
        setLoading(false);
      });
  }, [period, existingOrder, planId, token]);

  const submit = async () => {
    setError("");
    if (!order) return;
    if (!file) {
      setError("adjuntá el comprobante");
      return;
    }
    if (!message.trim()) {
      setError("escribí un mensaje en el ticket");
      return;
    }
    setBusy(true);
    try {
      const result = await api.createTicket(
        token,
        order.id,
        subject || `Comprobante ${order.code ?? order.id}`,
        message,
        file,
      );
      setTicket(result.ticket);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "no se pudo enviar el ticket");
    } finally {
      setBusy(false);
    }
  };

  const copy = (value: string) => {
    if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(value);
  };

  return (
    <div className="relative z-2 min-h-full pb-16">
      <div className="read-layer center" aria-hidden="true" />
      <header className="mx-auto flex w-full max-w-[980px] items-center justify-between gap-4 px-5 pt-6">
        <Logo />
        <div className="flex items-center gap-2.5">
          <span className="hidden font-mono text-[10.5px] text-[var(--faint)] sm:inline">{account.user.email}</span>
          <Button variant="ghost" size="sm" onClick={onLogout}>
            <LogOut className="size-3.5" />
            Salir
          </Button>
        </div>
      </header>

      <main className="mx-auto mt-10 w-full max-w-[980px] px-5">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-[11.5px] text-[var(--dim)] transition hover:text-foam"
        >
          <ArrowLeft className="size-3.5" /> {t("trBack")}
        </button>

        <div className="mt-5 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mint/70">
          <Landmark className="size-3.5" /> pago por transferencia
        </div>
        <h1 className="mt-3 max-w-[20ch] text-[clamp(28px,4vw,44px)] font-semibold leading-[1.04] tracking-[-0.03em] text-foam">
          {t("trTitle")}
        </h1>
        <p className="mt-3 max-w-[64ch] text-[13px] leading-relaxed text-[var(--dim)]">
          {t("trIntro")}
        </p>

        {loading && (
          <div className="glass mt-7 flex items-center gap-3 p-5">
            <Loader2 className="size-4 animate-spin text-mint" />
            <span className="font-mono text-[11px] text-[var(--dim)]">preparando el pedido…</span>
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/[0.06] p-4 text-[12px] text-[var(--danger)]">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--faint)]">período</span>
          {(["weekly", "monthly"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                if (p === period) return;
                started.current = false;
                setPeriod(p);
              }}
              className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition ${
                period === p
                  ? "border-mint/40 bg-mint/[0.1] text-mint"
                  : "border-[var(--line)] text-[var(--dim)] hover:text-foam"
              }`}
            >
              {p === "weekly" ? "1 semana" : "1 mes"}
            </button>
          ))}
        </div>
        {order && !ticket && (
          <>
            <div className="glass mt-6 flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-[12.5px] font-medium text-foam">Bajá el spoofer y activá con esta cuenta.</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[var(--dim)]">
                  Abrí <b className="text-foam">YaguaSpoof.exe</b>, iniciá sesión con{" "}
                  <b className="text-foam">{account.user.email}</b> y activá. La clave queda atada al
                  HWID de ese equipo y no arranca en ningún otro.
                </p>
              </div>
              <a
                href="/YaguaSpoof.exe"
                download
                className="inline-flex items-center gap-2 rounded-xl border border-mint/30 bg-mint/[0.08] px-3.5 py-2.5 text-[11.5px] font-medium text-mint transition hover:border-mint/50 hover:bg-mint/[0.14]"
              >
                <Download className="size-3.5" />
                Descargar YaguaSpoof.exe
              </a>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
            <section className="glass p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--faint)]">Pedido</p>
                  <p className="mt-1 text-[16px] font-semibold text-foam">{order.code ?? `#${order.id}`}</p>
                </div>
                <span className="rounded-full border border-[var(--warn)]/30 bg-[var(--warn)]/[0.08] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--warn)]">
                  {statusLabel(order.status)}
                </span>
              </div>

              <div className="mt-4 grid gap-2.5">
                <div className="kv"><span>plan</span><b>{label || order.plan}</b></div>
                <div className="kv"><span>duración</span><b>{order.days} días</b></div>
                <div className="kv"><span>monto</span><b className="text-mint">{money(order)}</b></div>
                <div className="kv"><span>método</span><b>transferencia</b></div>
              </div>

              <div className="my-4 h-px bg-[var(--line-soft)]" />
              <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--faint)]">{t("trBank")}</p>
              {bank ? (
                <div className="mt-3 grid gap-2.5">
                  <div className="kv"><span>cbu/cvu</span><b className="text-foam">{bank.cbu}</b></div>
                  {bank.alias && <div className="kv"><span>alias</span><b className="text-foam">{bank.alias}</b></div>}
                  <div className="kv"><span>titular</span><b>{bank.holder}</b></div>
                  <div className="kv"><span>moneda</span><b>{bank.currency}</b></div>
                  <button
                    type="button"
                    className="mt-1 flex items-center justify-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 py-2 text-[11px] text-[var(--dim)] transition hover:bg-mint/[0.07] hover:text-foam"
                    onClick={() => copy(`${order.code ?? order.id} · ${money(order)}`)}
                  >
                    <Copy className="size-3" /> Copiar referencia
                  </button>
                </div>
              ) : (
                <p className="mt-2 font-mono text-[10.5px] text-[var(--faint)]">cargando datos…</p>
              )}
              <p className="mt-4 text-[11px] leading-relaxed text-[var(--faint)]">{bank?.notes}</p>
            </section>

            <section className="glass p-5">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[var(--faint)]">Ticket + comprobante</p>
              <div className="mt-3 grid gap-3">
                <label className="grid gap-1.5">
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--faint)]">{t("trSubject")}</span>
                  <input
                    className="field"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    placeholder="Comprobante de transferencia"
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--faint)]">{t("trMessage")}</span>
                  <textarea
                    className="field min-h-[92px] resize-y py-3"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Pegá el código del pedido, banco, titular y cualquier dato de la transferencia."
                  />
                </label>
                <label className="grid gap-1.5">
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--faint)]">
                    {t("trReceipt")}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                    className="field h-auto cursor-pointer py-3 text-[11px]"
                  />
                </label>
                <Button disabled={busy} onClick={() => void submit()} className="w-full">
                  {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                  {busy ? t("trSending") : t("trSend")}
                </Button>
              </div>
            </section>
          </div>
          </>
        )}

        {ticket && (
          <div className="glass mt-7 p-6 text-center">
            <div className="mx-auto grid size-11 place-items-center rounded-full border border-mint/30 bg-mint/[0.08] text-mint">
              <Check className="size-5" />
            </div>
            <h2 className="mt-4 text-[20px] font-semibold text-foam">{t("trReceived")}</h2>
            <p className="mx-auto mt-2 max-w-[52ch] text-[12px] leading-relaxed text-[var(--dim)]">
              Ticket <b className="text-foam">#{ticket.id}</b> en revisión. Cuando el admin apruebe la
              transferencia, la clave se emite y llega al Gmail de tu cuenta.
            </p>
            <Button className="mt-5" onClick={onDone}>
              Volver a mi cuenta
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
