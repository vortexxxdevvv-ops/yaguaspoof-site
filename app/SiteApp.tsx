"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import Landing from "@/components/Landing";
import AuthScreen from "@/components/AuthScreen";
import Paywall from "@/components/Paywall";
import WebAccount from "@/components/WebAccount";
import TransferPurchase from "@/components/TransferPurchase";
import PoolBackground from "@/components/PoolBackground";
import { DiscordFab } from "@/components/DiscordLink";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import {
  api,
  ApiError,
  session,
  type Account,
  type AccountLicense,
  type Billing,
  type OrderInfo,
  type PlansResponse,
} from "@/lib/api";

type Phase = "boot" | "landing" | "auth" | "paywall" | "transfer" | "account" | "error";
type AuthMode = "login" | "register";

export default function SiteApp() {
  const [phase, setPhase] = useState<Phase>("boot");
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [token, setToken] = useState<string | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [plansData, setPlansData] = useState<PlansResponse | null>(null);
  const [plansError, setPlansError] = useState("");
  const [bootError, setBootError] = useState("");
  const [pendingPlan, setPendingPlan] = useState("");
  const [pendingBilling, setPendingBilling] = useState<Billing>("monthly");
  const [pendingOrder, setPendingOrder] = useState<OrderInfo | null>(null);
  const [redeemIntent, setRedeemIntent] = useState(false);
  const [nonce, setNonce] = useState(0);

  const loadPlans = useCallback(async () => {
    setPlansError("");
    try {
      setPlansData(await api.plans());
    } catch (err) {
      setPlansError(err instanceof ApiError ? err.message : "no se pudieron cargar los planes");
    }
  }, []);

  useEffect(() => {
    void loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    const saved = session.read();
    if (!saved) {
      setPhase("landing");
      return;
    }
    setToken(saved);
    setPhase("boot");
    setBootError("");
    let cancelled = false;
    void api
      .me(saved)
      .then((me) => {
        if (cancelled) return;
        setAccount(me);
        setPhase("account");
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 401) {
          session.write(null);
          setToken(null);
          setPhase("landing");
          return;
        }
        setBootError(err instanceof ApiError ? err.message : "no se pudo abrir la cuenta");
        setPhase("error");
      });
    return () => {
      cancelled = true;
    };
  }, [nonce]);

  const onAuthenticated = (nextToken: string, nextAccount: Account) => {
    session.write(nextToken);
    setToken(nextToken);
    setAccount(nextAccount);
    setPhase(pendingPlan || redeemIntent ? "paywall" : "account");
  };

  const logout = () => {
    session.write(null);
    setToken(null);
    setAccount(null);
    setPendingPlan("");
    setPendingOrder(null);
    setRedeemIntent(false);
    setPhase("landing");
  };

  const refreshAccount = useCallback(async () => {
    const saved = token ?? session.read();
    if (!saved) return;
    try {
      const me = await api.me(saved);
      setAccount(me);
    } catch {
      /* keep the last known account; a manual reload fixes it */
    }
  }, [token]);

  const onLicense = (license: AccountLicense) => {
    setAccount((current) => {
      if (!current) return current;
      const rest = (current.licenses ?? []).filter((item) => item.key !== license.key);
      return { ...current, license, licenses: [license, ...rest] };
    });
    void refreshAccount();
  };

  const choosePlan = (planId: string, billing: Billing) => {
    setPendingPlan(planId);
    setPendingBilling(billing);
    setAuthMode("register");
    setPhase("auth");
  };

  const openTransfer = (planId: string, billing: Billing) => {
    setPendingPlan(planId);
    setPendingBilling(billing);
    setPendingOrder(null);
    setPhase("transfer");
  };

  /* Con clave en mano no hace falta plan: directo al canje. */
  const openRedeem = () => {
    setPendingPlan("");
    setPendingOrder(null);
    setRedeemIntent(true);
    if (token) {
      setPhase("paywall");
      return;
    }
    setAuthMode("login");
    setPhase("auth");
  };

  const content = () => {
    if (phase === "boot") {
      return (
        <div className="relative z-2 flex min-h-full items-center justify-center">
          <div className="flex flex-col items-center gap-5">
            <Logo />
            <div className="flex items-center gap-2 font-mono text-[11px] text-[var(--dim)]">
              <Loader2 className="size-4 animate-spin text-mint" />
              abriendo la cuenta…
            </div>
          </div>
        </div>
      );
    }

    if (phase === "error") {
      return (
        <div className="relative z-2 flex min-h-full items-center justify-center px-5">
          <div className="glass w-full max-w-[440px] p-7 text-center">
            <div className="mx-auto grid size-11 place-items-center rounded-full border border-[var(--danger)]/30 bg-[var(--danger)]/[0.08] text-[var(--danger)]">
              <AlertTriangle className="size-5" />
            </div>
            <h2 className="mt-5 text-[20px] font-semibold text-foam">No hay línea con el servidor.</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-[var(--dim)]">{bootError}</p>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <Button variant="ghost" onClick={logout}>
                Cerrar sesión
              </Button>
              <Button onClick={() => setNonce((value) => value + 1)}>
                <RefreshCw className="size-3.5" />
                Reintentar
              </Button>
            </div>
          </div>
        </div>
      );
    }

    if (phase === "landing") {
      return (
        <Landing
          plansData={plansData}
          plansError={plansError}
          onRetry={() => void loadPlans()}
          onSelectPlan={choosePlan}
          onLogin={() => {
            setAuthMode("login");
            setPhase("auth");
          }}
          onRegister={() => {
            setAuthMode("register");
            setPhase("auth");
          }}
          onRedeem={openRedeem}
        />
      );
    }

    if (phase === "auth") {
      return (
        <AuthScreen
          key={`auth-${authMode}`}
          initialMode={authMode}
          onAuthenticated={onAuthenticated}
          onBack={() => setPhase("landing")}
        />
      );
    }

    if (phase === "paywall") {
      if (!plansData) {
        return (
          <div className="relative z-2 flex min-h-full items-center justify-center px-5">
            <div className="glass w-full max-w-[420px] p-7 text-center">
              <p className="font-mono text-[11px] text-[var(--dim)]">
                {plansError ? plansError : "cargando planes…"}
              </p>
              {plansError && (
                <Button className="mt-4" variant="ghost" onClick={() => void loadPlans()}>
                  <RefreshCw className="size-3.5" />
                  Reintentar
                </Button>
              )}
            </div>
          </div>
        );
      }
      if (!account || !token) {
        return (
          <Landing
            plansData={plansData}
            plansError={plansError}
            onRetry={() => void loadPlans()}
            onSelectPlan={choosePlan}
            onLogin={() => setPhase("auth")}
            onRegister={() => setPhase("auth")}
            onRedeem={openRedeem}
          />
        );
      }
      return (
        <Paywall
          token={token}
          account={account}
          plansData={plansData}
          autoPlan={pendingPlan || undefined}
          autoBilling={pendingBilling}
          autoRedeem={redeemIntent}
          continueLabel="Ver mi cuenta"
          onLicense={onLicense}
          onTransfer={openTransfer}
          onContinue={() => {
            setPendingPlan("");
            setRedeemIntent(false);
            setPhase("account");
            void refreshAccount();
          }}
          onBack={() => {
            setPendingPlan("");
            setRedeemIntent(false);
            setPhase("account");
          }}
          onLogout={logout}
        />
      );
    }

    if (phase === "transfer") {
      if (!account || !token) {
        setPhase("landing");
        return null;
      }
      return (
        <TransferPurchase
          token={token}
          account={account}
          planId={pendingOrder ? undefined : pendingPlan || undefined}
          planLabel={pendingOrder ? undefined : plansData?.plans.find((plan) => plan.id === pendingPlan)?.name}
          billing={pendingBilling}
          existingOrder={pendingOrder ?? undefined}
          onDone={() => {
            setPendingOrder(null);
            setPendingPlan("");
            setPhase("account");
            void refreshAccount();
          }}
          onBack={() => {
            setPendingOrder(null);
            setPhase("account");
            void refreshAccount();
          }}
          onLogout={logout}
        />
      );
    }

    if (!account) {
      setPhase("landing");
      return null;
    }

    return (
      <WebAccount
        account={account}
        onRenew={() => {
          setPendingPlan("");
          setPhase("paywall");
        }}
        onLogout={logout}
        onRefresh={() => void refreshAccount()}
        onRedeem={openRedeem}
        onOpenOrder={(order) => {
          setPendingOrder(order);
          setPhase("transfer");
        }}
      />
    );
  };

  return (
    <>
      <PoolBackground />
      <div className="scrim" />
      <div className="app-scroll">
        <div className="min-h-full">{content()}</div>
      </div>
      <DiscordFab />
    </>
  );
}
