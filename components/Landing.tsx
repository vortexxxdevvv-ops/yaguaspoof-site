import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Cpu, Fingerprint, History, KeyRound, LogIn, Mail, Recycle, ShieldCheck, UserPlus } from "lucide-react";
import VitraPricing, { type VitraBilling, type VitraPlan } from "@/components/ui/vitra-glass-pricing";
import type { PlansResponse } from "@/lib/api";
import { MenuShowcase } from "./MenuShowcase";
import { Logo } from "./Logo";
import { Button } from "./ui/button";

const STEPS = [
  {
    icon: Cpu,
    title: "El driver vive en el kernel",
    copy: "Se carga con un nombre de servicio por sesión, reescribe las superficies que el anticheat consulta y se descarga al revertir.",
  },
  {
    icon: Fingerprint,
    title: "Ocho superficies, un espejo",
    copy: "Storage, SMBIOS, RAM, MAC, GPU, EDID, fingerprint del OS y rastros. Lo que firmware y WMI devuelven queda coherente entre sí.",
  },
  {
    icon: Recycle,
    title: "Reversión fotografiada",
    copy: "Cada escritura de registro se guarda antes y se restaura en orden inverso. La tabla SMBIOS se copia entera antes de tocarla.",
  },
  {
    icon: KeyRound,
    title: "Licencia por asiento",
    copy: "La clave vive en tu cuenta y el token de asiento en el equipo. Cerrar sesión no la borra: cambiar de máquina sí la mueve.",
  },
];

export default function Landing({
  plansData,
  plansError,
  onRetry,
  onSelectPlan,
  onLogin,
  onRegister,
  onRedeem,
}: {
  plansData: PlansResponse | null;
  plansError: string;
  onRetry: () => void;
  onSelectPlan: (planId: string, billing: VitraBilling) => void;
  onLogin: () => void;
  onRegister: () => void;
  onRedeem: () => void;
}) {
  const [ars, setArs] = useState(false);
  const vitraPlans = useMemo<VitraPlan[]>(
    () =>
      (plansData?.plans ?? []).map((plan) => ({
        id: plan.id,
        name: plan.name,
        monthly: ars ? (plan.monthlyArs ?? plan.monthly) : plan.monthly,
        weekly: ars ? (plan.weeklyArs ?? plan.weekly) : plan.weekly,
        features: plan.features,
        popular: plan.popular,
      })),
    [plansData, ars],
  );

  return (
    <div className="relative z-2 min-h-full pb-16">
      <div className="read-layer center" aria-hidden="true" />
      <header className="mx-auto flex w-full max-w-[1220px] items-center justify-between gap-4 px-5 pt-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onLogin}>
            <LogIn className="size-3.5" />
            Iniciar sesión
          </Button>
          <Button size="sm" onClick={onRegister}>
            <UserPlus className="size-3.5" />
            Crear cuenta
          </Button>
        </div>
      </header>

      <section className="relative z-2 mx-auto mt-12 w-full max-w-[980px] px-5 text-center">
        <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-[#74acdf]/30 bg-[#74acdf]/[0.08] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#a9d4f5]">
          <ShieldCheck className="size-3.5" />
          spoofer de identidad · argentina
        </div>
        <h1 className="mx-auto mt-6 max-w-[19ch] text-[clamp(34px,5.2vw,62px)] font-semibold leading-[0.99] tracking-[-0.04em] text-foam">
          Tu máquina,
          <br />
          otra vez nueva.
        </h1>
        <p className="mx-auto mt-5 max-w-[62ch] text-[13.5px] leading-relaxed text-[var(--dim)]">
          YaguaSpoof cambia la identidad de hardware desde el kernel: disco, BIOS, RAM, MAC, GPU, monitor
          y huella del sistema. El cheat no toca tu juego; cambia la máquina que el anticheat cree ver.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
          <Button size="lg" onClick={() => document.getElementById("planes")?.scrollIntoView({ behavior: "smooth" })}>
            Ver planes
            <ArrowRight className="size-4" />
          </Button>
          <Button variant="ghost" size="lg" onClick={onLogin}>
            Ya tengo cuenta
          </Button>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[9.5px] uppercase tracking-[0.14em] text-foam/35">
          <span className="flex items-center gap-1.5"><Check className="size-3 text-mint/60" /> kernel driver propio</span>
          <span className="flex items-center gap-1.5"><Check className="size-3 text-mint/60" /> reversión limpia</span>
          <span className="flex items-center gap-1.5"><Check className="size-3 text-mint/60" /> clave en tu cuenta</span>
        </div>
      </section>

      <section className="relative z-2 mx-auto mt-12 w-full max-w-[1160px] px-5">
        <MenuShowcase />
        <p className="mt-3 text-center font-mono text-[9.5px] uppercase tracking-[0.16em] text-foam/30">
          el panel real, tal cual lo desbloquea la licencia
        </p>
      </section>

      <section className="relative z-2 mx-auto mt-20 grid w-full max-w-[1080px] gap-10 px-5 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mint/70">
            <History className="size-3.5" />
            cómo funciona el cheat
          </div>
          <h2 className="mt-4 max-w-[16ch] text-[clamp(26px,3.4vw,40px)] font-semibold leading-[1.04] tracking-[-0.03em] text-foam">
            No es un parche. Es otra máquina.
          </h2>
          <p className="mt-4 max-w-[46ch] text-[13px] leading-relaxed text-[var(--dim)]">
            Todo anticheat hace las mismas preguntas: qué disco, qué BIOS, qué MAC, qué placa, qué sistema.
            YaguaSpoof responde en el origen, antes de que la app lea, y deja un espejo coherente entre
            firmware, WMI y registro.
          </p>
          <p className="mt-3 max-w-[46ch] text-[13px] leading-relaxed text-[var(--dim)]">
            Cuando terminás, <b className="text-foam">Revert all</b> devuelve cada valor en orden inverso y
            descarga el driver. El rastro viejo se limpia aparte: Prefetch, BAM, Amcache, logs y USN.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {["storage", "smbios", "ram", "mac", "gpu", "edid", "os", "cleaner"].map((item) => (
              <span
                key={item}
                className="rounded-full border border-[var(--line)] bg-[rgba(3,22,27,.5)] px-2.5 py-1 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--faint)]"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {STEPS.map((step, index) => (
            <div key={step.title} className="glass-soft p-4">
              <div className="flex items-center justify-between">
                <span className="grid size-8 place-items-center rounded-[9px] border border-mint/20 bg-mint/[0.07] text-mint">
                  <step.icon className="size-4" />
                </span>
                <span className="font-mono text-[9px] text-foam/25">0{index + 1}</span>
              </div>
              <p className="mt-3 text-[12.5px] font-medium text-foam">{step.title}</p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--faint)]">{step.copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="planes" className="relative z-2 mx-auto mt-20 w-full max-w-[900px] scroll-mt-8 px-5 text-center">
        <div className="mx-auto flex w-fit items-center gap-2 rounded-full border border-mint/20 bg-mint/[0.06] px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-mint/80">
          <KeyRound className="size-3.5" />
          planes
        </div>
        <h2 className="mx-auto mt-5 max-w-[22ch] text-[clamp(28px,4vw,44px)] font-semibold leading-[1.05] tracking-[-0.03em] text-foam">
          Elegí cuánto dura tu acceso.
        </h2>
        <p className="mx-auto mt-4 max-w-[58ch] text-[13px] leading-relaxed text-[var(--dim)]">
          Facturación semanal o mensual. La clave se emite al confirmar el pago, llega a tu Gmail y queda
          guardada en tu cuenta.
        </p>
        <div className="mx-auto mt-6 flex w-full max-w-[900px] flex-wrap items-center justify-end gap-3 px-5">
          <div className="flex items-center gap-1 rounded-lg border border-[var(--line)] p-1 font-mono text-[10px] uppercase tracking-[0.12em]">
            <button
              type="button"
              onClick={() => {
                setArs(false);
                try { window.localStorage.setItem("ygs.currency", "USD"); } catch { /* sin storage */ }
              }}
              className={`rounded px-2 py-1 transition ${ars ? "text-[var(--dim)]" : "bg-mint/[0.12] text-mint"}`}
            >
              USD
            </button>
            <button
              type="button"
              onClick={() => {
                setArs(true);
                try { window.localStorage.setItem("ygs.currency", "ARS"); } catch { /* sin storage */ }
              }}
              className={`rounded px-2 py-1 transition ${ars ? "bg-mint/[0.12] text-mint" : "text-[var(--dim)]"}`}
            >
              ARS
            </button>
          </div>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-foam/30">
            ¿ya tenés una clave? sirve cualquiera de los tres planes
          </span>
          <button
            type="button"
            onClick={onRedeem}
            className="inline-flex items-center gap-2 rounded-full border border-mint/25 bg-mint/[0.05] px-4 py-2 text-[11.5px] text-mint/85 transition hover:border-mint/45 hover:text-mint"
          >
            <KeyRound className="size-3.5" />
            Activar clave
          </button>
        </div>
      </section>

      {plansData ? (
        <div className="pricing-skin mt-2">
          <VitraPricing
            plans={vitraPlans}
            currency={ars ? "ARS " : plansData.currency}
            ctaLabel="Elegir plan"
            defaultSelected={plansData.plans.find((plan) => plan.popular)?.id}
            tilt={11}
            water={false}
            showBilling
            onSelect={(plan, billing) => onSelectPlan(plan.id, billing)}
          />
        </div>
      ) : (
        <div className="relative z-2 mx-auto mt-10 w-full max-w-[420px] px-5">
          <div className="glass p-7 text-center">
            <p className="font-mono text-[11px] text-[var(--dim)]">{plansError || "cargando planes…"}</p>
            {plansError && (
              <Button variant="ghost" className="mt-4" onClick={onRetry}>
                Reintentar
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="relative z-2 mx-auto mt-2 flex w-full max-w-[1100px] flex-wrap items-center justify-center gap-x-7 gap-y-3 px-5 font-mono text-[10px] uppercase tracking-[0.14em] text-foam/35">
        <span className="flex items-center gap-2">
          <ShieldCheck className="size-3.5 text-mint/60" /> pago por transferencia
        </span>
        <span className="flex items-center gap-2">
          <Mail className="size-3.5 text-mint/60" /> clave por gmail
        </span>
        <span className="flex items-center gap-2">
          <Check className="size-3.5 text-mint/60" /> guardada en tu cuenta
        </span>
      </div>

      <footer className="relative z-2 mx-auto mt-14 w-full max-w-[1100px] border-t border-[var(--line-soft)] px-5 pt-6">
        <nav className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[10px] uppercase tracking-[0.14em] text-foam/40">
          <Link href="/descargar" className="transition hover:text-mint/80">Descargar</Link>
          <Link href="/faq" className="transition hover:text-mint/80">Preguntas</Link>
          <Link href="/terminos" className="transition hover:text-mint/80">Términos</Link>
          <Link href="/reembolsos" className="transition hover:text-mint/80">Reembolsos</Link>
          <Link href="/privacidad" className="transition hover:text-mint/80">Privacidad</Link>
          <a href="https://discord.gg/CjM9DUBVtA" target="_blank" rel="noreferrer" className="transition hover:text-mint/80">
            Discord
          </a>
        </nav>
        <p className="mt-3 text-center font-mono text-[9.5px] text-foam/25">
          YaguaSpoof · licencias por asiento · {new Date().getFullYear()}
        </p>
      </footer>
    </div>
  );
}
