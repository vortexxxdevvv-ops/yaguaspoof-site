"use client";

import { useCallback, useEffect, useState } from "react";

export type Lang = "es" | "en";

const DICT = {
  es: {
    heroTitleA: "Tu máquina,",
    heroTitleB: "otra vez nueva.",
    heroSub:
      "YaguaSpoof cambia la identidad de hardware desde el kernel: disco, BIOS, RAM, MAC, GPU, monitor y huella del sistema. El cheat no toca tu juego; cambia la máquina que el anticheat cree ver.",
    seePlans: "Ver planes",
    haveAccount: "Ya tengo cuenta",
    login: "Iniciar sesión",
    register: "Crear cuenta",
    plans: "planes",
    plansTitle: "Elegí cuánto dura tu acceso.",
    plansSub:
      "Facturación semanal o mensual. La clave se emite al confirmar el pago, llega a tu Gmail y queda guardada en tu cuenta.",
    redeemHint: "¿ya tenés una clave? sirve cualquiera de los tres planes",
    redeem: "Activar clave",
    choosePlan: "Elegir plan",
    showcase: "el panel real, tal cual lo desbloquea la licencia",
    footer: "licencias por asiento",
  },
  en: {
    heroTitleA: "Your machine,",
    heroTitleB: "new again.",
    heroSub:
      "YaguaSpoof rewrites the hardware identity at the kernel level: disk, BIOS, RAM, MAC, GPU, monitor and system fingerprint. The cheat never touches your game; it changes the machine the anti-cheat thinks it sees.",
    seePlans: "See plans",
    haveAccount: "I have an account",
    login: "Sign in",
    register: "Create account",
    plans: "plans",
    plansTitle: "Pick how long your access lasts.",
    plansSub:
      "Weekly or monthly billing. The key is issued once payment clears, lands in your Gmail and stays in your account.",
    redeemHint: "already have a key? any of the three plans works",
    redeem: "Activate key",
    choosePlan: "Choose plan",
    showcase: "the real panel, exactly what the license unlocks",
    footer: "per-seat licenses",
  },
} as const;

export type DictKey = keyof typeof DICT.es;

export function useLang() {
  const [lang, setLangState] = useState<Lang>("es");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ygs.lang");
      if (saved === "en" || saved === "es") setLangState(saved);
    } catch {
      /* sin storage */
    }
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem("ygs.lang", next);
    } catch {
      /* sin storage */
    }
  }, []);

  const t = useCallback((key: DictKey) => DICT[lang][key], [lang]);

  return { lang, setLang, t };
}

export function LangSwitch({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-[var(--line)] p-1 font-mono text-[10px] uppercase tracking-[0.12em]">
      <button
        type="button"
        onClick={() => setLang("es")}
        className={`rounded px-2 py-1 transition ${lang === "es" ? "bg-mint/[0.12] text-mint" : "text-[var(--dim)]"}`}
      >
        ES
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`rounded px-2 py-1 transition ${lang === "en" ? "bg-mint/[0.12] text-mint" : "text-[var(--dim)]"}`}
      >
        EN
      </button>
    </div>
  );
}
