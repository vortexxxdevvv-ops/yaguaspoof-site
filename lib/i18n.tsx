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
    notPatch: "No es un parche. Es otra máquina.",
    how: "cómo funciona el cheat",
    s1Title: "El driver vive en el kernel",
    s1Copy:
      "Se carga con un nombre de servicio por sesión, reescribe las superficies que el anticheat consulta y se descarga al revertir.",
    s2Title: "Ocho superficies, un espejo",
    s2Copy:
      "Storage, SMBIOS, RAM, MAC, GPU, EDID, fingerprint del OS y rastros. Lo que firmware y WMI devuelven queda coherente entre sí.",
    s3Title: "Reversión fotografiada",
    s3Copy:
      "Cada escritura de registro se guarda antes y se restaura en orden inverso. La tabla SMBIOS se copia entera antes de tocarla.",
    s4Title: "Licencia por asiento",
    s4Copy:
      "La clave vive en tu cuenta y el token de asiento en el equipo. Cerrar sesión no la borra: cambiar de máquina sí la mueve.",
    authLoginTitle: "Volvé a tu asiento.",
    authRegisterTitle: "Abrí tu cuenta.",
    authLoginSub: "La licencia se guarda en la cuenta, no en el papel.",
    authRegisterSub: "La clave de activación se envía al Gmail que registres.",
    submitLogin: "Entrar",
    submitRegister: "Crear cuenta",
    verifying: "Verificando…",
    trBack: "Volver a mi cuenta",
    trTitle: "Transferí y subí el comprobante.",
    trIntro:
      "El pedido queda reservado con el monto y el código. Abrí el ticket, adjuntá el comprobante y un admin lo revisa. La clave se emite al aprobar el pago y llega al Gmail de la cuenta.",
    trOrder: "Pedido",
    trBank: "Datos bancarios",
    trSend: "Enviar ticket",
    trSending: "Enviando…",
    trSubject: "Asunto",
    trMessage: "Mensaje",
    trReceipt: "Comprobante (PNG/JPG/WEBP/PDF, hasta 4 MB)",
    trReceived: "Comprobante recibido.",
    trAccount: "Volver a mi cuenta",
    accTitle: "Tus licencias, en un solo lugar.",
    accIntro:
      "Esta cuenta es la misma que abre YaguaSpoof.exe. El correo y la contraseña que usaste acá sirven para iniciar sesión en el spoofer; las claves que compres quedan vinculadas a este perfil.",
    accBuy: "Comprar o renovar",
    accActivate: "Activar clave",
    accLogout: "Salir",
    accRefresh: "Actualizar",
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
    notPatch: "Not a patch. Another machine.",
    how: "how the cheat works",
    s1Title: "The driver lives in the kernel",
    s1Copy:
      "It loads under a per-session service name, rewrites the surfaces the anti-cheat queries and unloads on revert.",
    s2Title: "Eight surfaces, one mirror",
    s2Copy:
      "Storage, SMBIOS, RAM, MAC, GPU, EDID, OS fingerprint and traces. What firmware and WMI return stays consistent.",
    s3Title: "Revert, photographed",
    s3Copy:
      "Every registry write is saved first and restored in reverse order. The SMBIOS table is copied whole before touching it.",
    s4Title: "Per-seat license",
    s4Copy:
      "The key lives in your account and the seat token on the machine. Signing out does not erase it: moving to another machine does.",
    authLoginTitle: "Back to your seat.",
    authRegisterTitle: "Open your account.",
    authLoginSub: "The license lives in the account, not on paper.",
    authRegisterSub: "The activation key is sent to the Gmail you register.",
    submitLogin: "Sign in",
    submitRegister: "Create account",
    verifying: "Verifying…",
    trBack: "Back to my account",
    trTitle: "Transfer and upload the receipt.",
    trIntro:
      "The order is reserved with its amount and code. Open the ticket, attach the receipt and an admin reviews it. The key is issued once the payment clears and lands in the account's Gmail.",
    trOrder: "Order",
    trBank: "Bank details",
    trSend: "Send ticket",
    trSending: "Sending…",
    trSubject: "Subject",
    trMessage: "Message",
    trReceipt: "Receipt (PNG/JPG/WEBP/PDF, up to 4 MB)",
    trReceived: "Receipt received.",
    trAccount: "Back to my account",
    accTitle: "Your licenses, in one place.",
    accIntro:
      "This is the same account YaguaSpoof.exe opens with. The email and password you use here sign you into the spoofer; the keys you buy stay linked to this profile.",
    accBuy: "Buy or renew",
    accActivate: "Activate key",
    accLogout: "Sign out",
    accRefresh: "Refresh",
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
