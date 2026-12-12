import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CreditCard,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import VitraPricing, { type VitraBilling, type VitraPlan } from "@/components/ui/vitra-glass-pricing";
import type { Account, AccountLicense, Billing, PlansResponse } from "@/lib/api";
import { api, ApiError } from "@/lib/api";
import { formatDate, maskKey } from "@/lib/utils";
import { Logo } from "./Logo";
import { Button } from "./ui/button";

type ModalState =
  | { phase: "creating"; plan: VitraPlan; billing: Billing }
  | { phase: "waiting"; plan: VitraPlan; billing: Billing; url: string }
  | { phase: "demo"; plan: VitraPlan; billing: Billing }
  | { phase: "ready"; plan: VitraPlan; license: AccountLicense; note: string }
  | { phase: "error"; plan: VitraPlan; billing: Billing; error: string; code?: string }
  | null;

export default function Paywall({
  token,
  account,
  plansData,
  autoPlan,
  autoBilling,
  onLicense,
  onContinue,
  onBack,
  onLogout,
  openUrl,
  continueLabel = "Continuar a la activación",
}: {
  token: string;
  account: Account;
  plansData: PlansResponse;
  autoPlan?: string;
  autoBilling?: Billing;
  onLicense: (license: AccountLicense) => void;
  onContinue: (license: AccountLicense) => void;
  onBack?: () => void;
  onLogout: () => void;
  openUrl: (url: string) => void;
  continueLabel?: string;
}) {
  const [modal, setModal] = useState<ModalState>(null);
  const [redeemOpen, setRedeemOpen] = useState(false);
  const [redeemKey, setRedeemKey] = useState("");
  const [redeemError, setRedeemError] = useState("");
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [billing, setBilling] = useState<VitraBilling>(autoBilling === "yearly" ? "yearly" : "monthly");
  const pollRef = useRef<number | null>(null);
  const baselineKey = useRef<string>(account.license?.key ?? "");
  const autoRan = useRef(false);

  const vitraPlans = useMemo<VitraPlan[]>(
    () =>
      plansData.plans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        monthly: plan.monthly,
        yearly: plan.yearly,
        features: plan.features,
        popular: plan.popular,
      })),
    [plansData.plans],
  );

  const checkPayment = useCallback(
    async (plan: VitraPlan) => {
      try {
        const result = await api.license(token);
        if (result.license && result.license.key !== baselineKey.current) {
          onLicense(result.license);
          setModal({
            phase: "ready",
            plan,
            license: result.license,
            note: "El pago se confirmó y la clave también salió a tu Gmail.",
          });
          return true;
        }
      } catch {
        /* keep waiting: the webhook may still be landing */
      }
      return false;
    },
    [onLicense, token],
  );

  useEffect(() => {
    if (modal?.phase !== "waiting") return;
    const plan = modal.plan;
    pollRef.current = window.setInterval(() => {
      void checkPayment(plan);
    }, 4000);
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current);
      pollRef.current = null;
    };
  }, [modal, checkPayment]);

  const startTrial = async (plan: VitraPlan) => {
    setModal({ phase: "creating", plan, billing: "monthly" });
    try {
      const result = await api.trial(token);
      onLicense(result.license);
      setModal({
        phase: "ready",
        plan,
        license: result.license,
        note: "Prueba de 3 días emitida. La clave quedó guardada en tu cuenta.",
      });
    } catch (err) {
      setModal({
        phase: "error",
        plan,
        billing: "monthly",
        error: err instanceof ApiError ? err.message : "no se pudo abrir la prueba",
      });
    }
  };

  const begin = async (plan: VitraPlan, chosen: Billing) => {
    if (plan.monthly === 0) {
      void startTrial(plan);
      return;
    }
    baselineKey.current = account.license?.key ?? "";
    setModal({ phase: "creating", plan, billing: chosen });
    try {
      const result = await api.checkout(token, plan.id, chosen);
      openUrl(result.url);
      setModal({ phase: "waiting", plan, billing: chosen, url: result.url });
    } catch (err) {
      const apiError = err instanceof ApiError ? err : null;
      if (apiError?.code === "stripe_not_configured" && plansData.devGrant) {
        setModal({ phase: "demo", plan, billing: chosen });
        return;
      }
      setModal({
        phase: "error",
        plan,
        billing: chosen,
        error: apiError?.message ?? "no se pudo iniciar el pago",
        code: apiError?.code,
      });
    }
  };

  const grantDemo = async (plan: VitraPlan, chosen: Billing) => {
    baselineKey.current = "";
    setModal({ phase: "creating", plan, billing: chosen });
    try {
      const result = await api.devGrant(token, plan.id, chosen);
      onLicense(result.license);
      setModal({
        phase: "ready",
        plan,
        license: result.license,
        note: "Modo demo: la clave se firmó con la misma duración que el plan.",
      });
    } catch (err) {
      setModal({
        phase: "error",
        plan,
        billing: chosen,
        error: err instanceof ApiError ? err.message : "no se pudo emitir la clave",
      });
    }
  };

  const redeem = async () => {
    setRedeemError("");
    if (!/^(YGS|531)\./.test(redeemKey.trim())) {
      setRedeemError("la clave tiene que empezar con YGS.");
      return;
    }
    setRedeemBusy(true);
    try {
      const result = await api.redeem(token, redeemKey.trim());
      onLicense(result.license);
      setRedeemOpen(false);
      setRedeemKey("");
      const plan = vitraPlans.find((item) => item.id === result.license.plan) ?? vitraPlans[0];
      setModal({ phase: "ready", plan, license: result.license, note: "Clave canjeada y guardada en tu cuenta." });
    } catch (err) {
      setRedeemError(err instanceof ApiError ? err.message : "no se pudo canjear la clave");
    } finally {
      setRedeemBusy(false);
    }
  };

  /* Coming from the landing page with a plan already chosen: open checkout. */
  useEffect(() => {
    if (!autoPlan || autoRan.current) return;
    const plan = vitraPlans.find((item) => item.id === autoPlan);
    if (!plan) return;
    autoRan.current = true;
    void begin(plan, autoBilling ?? "monthly");
    // begin is recreated per render; the guard keeps this single-shot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlan, vitraPlans]);

  const yearly = billing === "yearly";
  const modalAmount = (plan: VitraPlan, chosen: Billing) =>
    chosen === "yearly" ? plan.yearly * 12 : plan.monthly;
  const modalDays = (chosen: Billing) => (chosen === "yearly" ? 365 : 30);

  return (
    <div className="relative z-2 min-h-full pb-16">
      <div className="read-layer center" aria-hidden="true" />
      <header className="mx-auto flex w-full max-w-[1220px] items-center justify-between gap-4 px-5 pt-6">
        <Logo />
        <div className="flex items-center gap-2.5">
          {onBack && (
            <Button variant="ghost" size="sm" onClick={onBack}>
              Volver
            </Button>
          )}
          <div className="hidden items-center gap-2 rounded-full border border-[var(--line)] bg-[rgba(3,22,27,.5)] px-3.5 py-2 font-mono text-[10.5px] text-[var(--dim)] sm:flex">
            <span className="size-1.5 rounded-full bg-mint shadow-[0_0_10px_var(--mint)]" />
            {account.user.email}
          </div>
          <Button variant="ghost" size="sm" onClick={onLogout}>
            <LogOut className="size-3.5" />
            Salir
          </Button>
        </div>
      </header>

      <div className="mx-auto mt-10 w-full max-w-[900px] px-5 text-center">
        <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-mint/20 bg-mint/[0.06] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-mint/80">
          <KeyRound className="size-3.5" />
          paso 2 · licencia
        </div>
        <h2 className="mx-auto mt-6 max-w-[22ch] text-[clamp(30px,4vw,46px)] font-semibold leading-[1.05] tracking-[-0.03em] text-foam">
          Elegí tu plan.
        </h2>
        <p className="mx-auto mt-4 max-w-[58ch] text-[13px] leading-relaxed text-[var(--dim)]">
          Los precios de la casa: Free, Standard y Pro, con facturación mensual o anual. La clave se
          emite al confirmar el pago y queda guardada en tu cuenta.
        </p>
        <button
          type="button"
          onClick={() => {
            setRedeemOpen(true);
            setRedeemError("");
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-full border border-mint/25 bg-mint/[0.05] px-4 py-2 text-[11.5px] text-mint/85 transition hover:border-mint/45 hover:text-mint"
        >
          <Sparkles className="size-3.5" />
          ¿Te pasaron una clave? Canjearla acá
        </button>
      </div>

      <div className="pricing-skin mt-2">
        <VitraPricing
          plans={vitraPlans}
          currency={plansData.currency}
          ctaLabel="Elegir plan"
          defaultSelected={plansData.plans.find((plan) => plan.popular)?.id}
          defaultYearly={yearly}
          tilt={11}
          water={false}
          showBilling
          onBillingChange={(next) => setBilling(next)}
          onSelect={(plan, chosen) => void begin(plan, chosen)}
        />
      </div>

      <div className="relative z-2 mx-auto mt-2 flex w-full max-w-[1100px] flex-wrap items-center justify-center gap-x-7 gap-y-3 px-5 font-mono text-[10px] uppercase tracking-[0.14em] text-foam/35">
        <span className="flex items-center gap-2">
          <ShieldCheck className="size-3.5 text-mint/60" /> pago seguro stripe
        </span>
        <span className="flex items-center gap-2">
          <Mail className="size-3.5 text-mint/60" /> clave por gmail
        </span>
        <span className="flex items-center gap-2">
          <Check className="size-3.5 text-mint/60" /> guardada en tu cuenta
        </span>
      </div>

      {modal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[rgba(2,14,18,.62)] p-5 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass reveal relative w-full max-w-[480px] p-7">
            <button
              type="button"
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--faint)] transition hover:bg-mint/10 hover:text-foam"
              onClick={() => setModal(null)}
              aria-label="Cerrar"
            >
              <X className="size-4" />
            </button>

            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mint/70">Checkout</p>
            <h3 className="mt-2 text-[21px] font-semibold text-foam">
              {modal.plan.name}
              {modal.plan.monthly === 0 ? " · 3 días" : ""}
            </h3>
            <p className="mt-1 text-[12px] text-[var(--dim)]">
              {modal.phase === "ready"
                ? `${modal.license.planName} · ${modal.license.days} días de acceso`
                : modal.plan.monthly === 0
                  ? "Prueba gratuita, una vez por cuenta"
                  : `${plansData.currency}${modalAmount(modal.plan, modal.billing).toFixed(2)} · ${modalDays(modal.billing)} días de acceso`}
            </p>

            <div className="mt-6 grid gap-4">
              {modal.phase === "creating" && (
                <div className="flex items-center gap-3 rounded-xl border border-[var(--line-soft)] bg-[rgba(2,16,20,.45)] p-4 text-[12px] text-[var(--dim)]">
                  <Loader2 className="size-4 animate-spin text-mint" />
                  Preparando el checkout…
                </div>
              )}

              {modal.phase === "waiting" && (
                <>
                  <div className="flex items-start gap-3 rounded-xl border border-[var(--line-soft)] bg-[rgba(2,16,20,.45)] p-4">
                    <Loader2 className="mt-0.5 size-4 animate-spin text-mint" />
                    <div className="text-[12px] leading-relaxed text-[var(--dim)]">
                      Esperando la confirmación de Stripe. Cuando el pago entra, la clave sale al Gmail de{" "}
                      <b className="text-foam">{account.user.email}</b> y aparece abajo.
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <Button variant="ghost" size="sm" onClick={() => openUrl(modal.url)}>
                      <ExternalLink className="size-3.5" />
                      Abrir de nuevo
                    </Button>
                    <Button size="sm" onClick={() => void checkPayment(modal.plan)}>
                      Ya pagué
                    </Button>
                  </div>
                </>
              )}

              {modal.phase === "demo" && (
                <>
                  <div className="rounded-xl border border-[var(--warn)]/25 bg-[rgba(255,207,138,.06)] p-4 text-[12px] leading-relaxed text-[var(--dim)]">
                    Este servidor no tiene Stripe configurado. El modo demo emite la misma clave firmada,
                    con la misma duración, sin cobro.
                  </div>
                  <Button onClick={() => void grantDemo(modal.plan, modal.billing)}>
                    <KeyRound className="size-4" />
                    Emitir clave de prueba
                  </Button>
                </>
              )}

              {modal.phase === "ready" && (
                <>
                  <div className="rounded-xl border border-mint/25 bg-mint/[0.05] p-4">
                    <p className="text-[12px] font-medium text-foam">Licencia emitida</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--dim)]">
                      {modal.note} Vence el {formatDate(modal.license.expiresAt)}.
                    </p>
                    <code className="mt-3 block overflow-hidden text-ellipsis rounded-lg border border-[var(--line-soft)] bg-[rgba(2,16,20,.6)] px-3 py-2.5 font-mono text-[11px] text-mint">
                      {maskKey(modal.license.key)}
                    </code>
                  </div>
                  <Button size="lg" onClick={() => onContinue(modal.license)}>
                    <Check className="size-4" />
                    {continueLabel}
                  </Button>
                </>
              )}

              {modal.phase === "error" && (
                <>
                  <div className="rounded-xl border border-[var(--danger)]/25 bg-[rgba(255,143,154,.06)] p-4 text-[12px] leading-relaxed text-[var(--danger)]">
                    {modal.error}
                  </div>
                  {plansData.devGrant && (
                    <Button variant="ghost" onClick={() => void grantDemo(modal.plan, modal.billing)}>
                      <KeyRound className="size-4" />
                      Emitir clave de prueba
                    </Button>
                  )}
                  <Button variant="ghost" onClick={() => void begin(modal.plan, modal.billing)}>
                    Reintentar
                  </Button>
                </>
              )}
            </div>

            <p className="mt-5 flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-foam/30">
              <CreditCard className="size-3" />
              no guardamos datos de tarjeta
            </p>
          </div>
        </div>
      )}

      {redeemOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[rgba(2,14,18,.62)] p-5 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="glass reveal relative w-full max-w-[460px] p-7">
            <button
              type="button"
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-lg text-[var(--faint)] transition hover:bg-mint/10 hover:text-foam"
              onClick={() => setRedeemOpen(false)}
              aria-label="Cerrar"
            >
              <X className="size-4" />
            </button>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mint/70">Canje</p>
            <h3 className="mt-2 text-[21px] font-semibold text-foam">Pegá tu clave.</h3>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--dim)]">
              Sirve una clave comprada o una que te haya pasado el dueño del producto. Queda atada a
              esta cuenta.
            </p>
            <input
              className="field mt-5"
              placeholder="YGS.…"
              spellCheck={false}
              value={redeemKey}
              onChange={(event) => setRedeemKey(event.target.value)}
            />
            <div className="mt-2 min-h-4 font-mono text-[11px] text-[var(--warn)]">{redeemError}</div>
            <Button className="mt-2 w-full" size="lg" disabled={redeemBusy} onClick={() => void redeem()}>
              {redeemBusy ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
              {redeemBusy ? "Canjeando…" : "Guardar en mi cuenta"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
