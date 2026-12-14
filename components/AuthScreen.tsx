import { useState, type FormEvent } from "react";
import { ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import type { Account } from "@/lib/api";
import { Logo } from "./Logo";
import { useLang } from "@/lib/i18n";
import { Button } from "./ui/button";

type Props = {
  onAuthenticated: (token: string, account: Account) => void;
  initialMode?: "login" | "register";
  onBack?: () => void;
};

const bullets = [
  ["Identidad del kernel", "storage, SMBIOS, MAC, GPU, EDID y OS fingerprint en una corrida."],
  ["Licencia por asiento", "la clave queda atada a este equipo hasta que venza."],
  ["Clave a tu correo", "se emite después del pago y llega al Gmail de la cuenta."],
];

export default function AuthScreen({ onAuthenticated, initialMode = "login", onBack }: Props) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const { t } = useLang();
  const [local, setLocal] = useState("");
  const [domain, setDomain] = useState("gmail.com");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /* El sufijo se muestra fijo: el usuario escribe solo la parte de adelante. */
  const email = local.trim() ? `${local.trim()}@${domain}` : "";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (!local.trim() || !email.includes("@") || !email.split("@")[1]?.includes(".")) {
      setError("ingresá un Gmail válido");
      return;
    }
    if (password.length < 8) {
      setError("la contraseña necesita 8 caracteres o más");
      return;
    }
    setBusy(true);
    try {
      const result =
        mode === "login" ? await api.login(email.trim(), password) : await api.register(email.trim(), password);
      const account = await api.me(result.token);
      onAuthenticated(result.token, account);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "no se pudo completar la operación");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative z-2 flex min-h-full items-center justify-center px-5 py-10">
      <div className="reveal grid w-full max-w-[980px] overflow-hidden rounded-[26px] border border-[var(--line)] bg-[rgba(4,24,29,.55)] shadow-[0_60px_140px_-50px_#000] backdrop-blur-2xl lg:grid-cols-[1.05fr_1fr]">
        <aside className="relative hidden flex-col justify-between gap-10 border-r border-[var(--line-soft)] p-9 lg:flex">
          <div
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{
              background:
                "radial-gradient(90% 60% at 10% 0%, rgba(159,240,224,.14), transparent 60%), radial-gradient(70% 50% at 90% 100%, rgba(111,211,214,.10), transparent 65%)",
            }}
          />
          <div className="relative">
            <Logo />
            <p className="mt-9 max-w-[34ch] text-[13.5px] leading-relaxed text-[var(--dim)]">
              Un ejecutable. Una cuenta. Una clave que activa la rotación de identidad en este equipo.
            </p>
          </div>

          <ul className="relative grid gap-5">
            {bullets.map(([title, copy], index) => (
              <li key={title} className="flex gap-3.5">
                <span className="mt-0.5 grid size-8 flex-none place-items-center rounded-[10px] border border-mint/20 bg-mint/[0.06] font-mono text-[10px] text-mint">
                  0{index + 1}
                </span>
                <div>
                  <p className="text-[13px] font-medium text-foam">{title}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-[var(--faint)]">{copy}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="relative flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-foam/35">
            <ShieldCheck className="size-3.5 text-mint/70" />
            pago por transferencia · ticket
          </div>
        </aside>

        <section className="p-7 sm:p-10">
          <div className="lg:hidden">
            <Logo />
          </div>

          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="mt-6 flex items-center gap-1.5 text-[11.5px] text-[var(--dim)] transition hover:text-foam lg:mt-0"
            >
              ← Volver a los planes
            </button>
          )}

          <div className="mt-5 flex gap-1 rounded-xl border border-[var(--line-soft)] bg-[rgba(2,16,20,.4)] p-1 lg:mt-0">
            {(["login", "register"] as const).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setMode(item);
                  setError("");
                }}
                className={`flex-1 rounded-[10px] px-3 py-2.5 text-[12px] transition ${
                  mode === item
                    ? "bg-mint/10 text-foam shadow-[0_1px_0_rgba(255,255,255,.08)_inset]"
                    : "text-[var(--faint)] hover:text-[var(--dim)]"
                }`}
              >
                {item === "login" ? t("login") : t("register")}
              </button>
            ))}
          </div>

          <h2 className="mt-8 text-[26px] font-semibold leading-tight tracking-[-0.02em] text-foam">
            {mode === "login" ? t("authLoginTitle") : t("authRegisterTitle")}
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-[var(--dim)]">
            {mode === "login"
              ? "La licencia se guarda en la cuenta, no en el papel."
              : "La clave de activación se envía al Gmail que registres."}
          </p>

          <form onSubmit={submit} className="mt-7 grid gap-4">
            <label className="grid gap-2">
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--faint)]">Gmail</span>
                <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-foam/25">
                  escribí solo tu usuario
                </span>
              </span>
              <span className="field-group">
                <Mail className="pointer-events-none size-4 flex-none text-foam/30" />
                <input
                  type="text"
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="none"
                  placeholder="tu.cuenta"
                  value={local}
                  onChange={(event) => {
                    const raw = event.target.value;
                    if (raw.includes("@")) {
                      const [head, tail] = raw.split("@");
                      setLocal(head);
                      if (tail.trim()) setDomain(tail.trim().toLowerCase());
                      return;
                    }
                    setLocal(raw);
                  }}
                />
                <span className="flex-none font-mono text-[11.5px] text-foam/40">@{domain}</span>
              </span>
              {domain !== "gmail.com" && (
                <button
                  type="button"
                  onClick={() => setDomain("gmail.com")}
                  className="w-fit font-mono text-[10px] text-mint/70 transition hover:text-mint"
                >
                  volver a @gmail.com
                </button>
              )}
            </label>

            <label className="grid gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--faint)]">Contraseña</span>
              <span className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-foam/30" />
                <input
                  className="field pl-10"
                  type="password"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder="mínimo 8 caracteres"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </span>
            </label>

            <div className="min-h-4 font-mono text-[11px] text-[var(--warn)]">{error}</div>

            <Button type="submit" disabled={busy} size="lg" className="w-full justify-between px-5">
              <span>{busy ? t("verifying") : mode === "login" ? t("submitLogin") : t("submitRegister")}</span>
              <ArrowRight className="size-4" />
            </Button>
          </form>

          <p className="mt-6 text-center text-[11px] leading-relaxed text-[var(--faint)]">
            {mode === "login" ? (
              <>
                ¿Primera vez?{" "}
                <button type="button" className="text-mint/80 hover:text-mint" onClick={() => setMode("register")}>
                  Creá la cuenta
                </button>{" "}
                y elegí un plan.
              </>
            ) : (
              <>La clave llega al Gmail registrado después del pago.</>
            )}
          </p>
        </section>
      </div>
    </div>
  );
}
