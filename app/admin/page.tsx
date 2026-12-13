"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Loader2, LockKeyhole, RefreshCw, Ticket, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import PoolBackground from "@/components/PoolBackground";

type AdminTicket = {
  id: number;
  subject: string;
  message: string;
  status: string;
  adminNote: string | null;
  receiptName: string | null;
  hasReceipt: boolean;
  createdAt: number;
  user: string;
  order: {
    code: string | null;
    plan: string;
    days: number;
    amount: number;
    currency: string;
    status: string;
  } | null;
};

type LicenseInfo = { planName: string; expiresAt: number; hwid: string | null };

type AdminOrder = {
  id: number;
  code: string | null;
  email: string;
  userId: number;
  plan: string;
  days: number;
  amount: number;
  currency: string;
  status: string;
  method: string;
  hwid: string | null;
  note: string | null;
  createdAt: number;
  reviewedAt: number | null;
  tickets: number;
  licenses: LicenseInfo[];
};

type AdminUser = {
  id: number;
  email: string;
  lastHwid: string | null;
  createdAt: number;
  counts: { licenses: number; orders: number; tickets: number };
  licenses: LicenseInfo[];
};

type Tab = "tickets" | "orders" | "users";

const TICKET_STATUS = ["open", "approved", "rejected", "all"] as const;
const ORDER_STATUS = ["all", "pending_transfer", "paid", "rejected", "trial"] as const;

function date(unix: number) {
  return new Date(unix * 1000).toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function money(amount: number, currency: string) {
  return `${(currency ?? "USD").toUpperCase()} ${(amount / 100).toFixed(2)}`;
}

function activeLicense(licenses: LicenseInfo[]) {
  const now = Date.now() / 1000;
  return licenses.find((license) => license.expiresAt > now) ?? null;
}

export default function AdminPage() {
  const [key, setKey] = useState("");
  const [input, setInput] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("tickets");
  const [filter, setFilter] = useState<string>("open");
  const [tickets, setTickets] = useState<AdminTicket[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState<string | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("s531.token");
    if (saved) setToken(saved);
    const fromUrl = new URLSearchParams(window.location.search).get("key");
    const stored = window.localStorage.getItem("ygs.admin.key");
    const found = fromUrl || stored || "";
    if (found) {
      setKey(found);
      setInput(found);
      window.localStorage.setItem("ygs.admin.key", found);
    }
  }, []);

  const authReady = Boolean(token || key);

  const load = useCallback(
    async (currentKey: string, currentToken: string | null, which: Tab, status: string) => {
      if (!currentKey && !currentToken) return;
      setBusy(true);
      setError("");
      /* Mandamos las dos credenciales: si queda un token viejo en localStorage,
         la llave igual entra y el panel no se queda en blanco. */
      const headers: Record<string, string> = {};
      if (currentToken) headers.Authorization = `Bearer ${currentToken}`;
      if (currentKey) headers["x-admin-key"] = currentKey;
      try {
        const path =
          which === "tickets"
            ? `/api/admin/tickets?status=${status}`
            : which === "orders"
              ? `/api/admin/orders?status=${status}`
              : "/api/admin/users";
        const res = await fetch(path, { headers, cache: "no-store" });
        const body = await res.json().catch(() => null);
        if (!res.ok) {
          if (res.status === 401 && currentToken) {
            window.localStorage.removeItem("s531.token");
            setToken(null);
          }
          setError((body as { error?: string } | null)?.error ?? `error ${res.status}`);
          return;
        }
        if (which === "tickets") setTickets((body as { tickets: AdminTicket[] }).tickets);
        else if (which === "orders") setOrders((body as { orders: AdminOrder[] }).orders);
        else setUsers((body as { users: AdminUser[] }).users);
      } catch {
        setError("sin conexión con el servidor");
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!authReady) return;
    if (tab === "tickets") void load(key, token, "tickets", filter);
    if (tab === "orders") void load(key, token, "orders", filter);
    if (tab === "users") void load(key, token, "users", filter);
  }, [key, token, authReady, tab, filter, load]);

  const applyKey = () => {
    const clean = input.trim();
    setKey(clean);
    if (clean) window.localStorage.setItem("ygs.admin.key", clean);
    else window.localStorage.removeItem("ygs.admin.key");
    const url = new URL(window.location.href);
    if (clean) url.searchParams.set("key", clean);
    else url.searchParams.delete("key");
    window.history.replaceState(null, "", url.toString());
  };

  const authHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (key) headers["x-admin-key"] = key;
    return headers;
  }, [key, token]);

  const openReceipt = async (ticket: AdminTicket) => {
    setError("");
    try {
      const res = await fetch(`/api/admin/tickets/${ticket.id}/receipt`, { headers: authHeaders() });
      if (!res.ok) {
        setError("no se pudo abrir el comprobante");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setError("no se pudo abrir el comprobante");
    }
  };

  const resendTicket = async (ticket: AdminTicket) => {
    setWorking(`r${ticket.id}`);
    setError("");
    try {
      const res = await fetch(`/api/admin/tickets/${ticket.id}/resend`, {
        method: "POST",
        headers: authHeaders(),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) {
        setError("no se pudo reenviar a Discord");
        return;
      }
    } catch {
      setError("no se pudo reenviar a Discord");
    } finally {
      setWorking(null);
    }
  };

  const releaseHwid = async (user: AdminUser) => {
    if (!window.confirm(`¿Liberar el HWID de ${user.email}?\nPodrá activar la licencia en otro equipo.`)) return;
    setWorking(`h${user.id}`);
    setError("");
    try {
      const res = await fetch(`/api/admin/users/${user.id}/reset-hwid`, {
        method: "POST",
        headers: authHeaders(),
      });
      if (!res.ok) {
        setError("no se pudo liberar el HWID");
        return;
      }
      await load(key, token, "users", filter);
    } catch {
      setError("no se pudo liberar el HWID");
    } finally {
      setWorking(null);
    }
  };

  const deleteOrder = async (order: AdminOrder) => {
    if (!window.confirm(`¿Eliminar el pedido ${order.code ?? order.id} de ${order.email}?\nSe revoca la licencia de esa cuenta.`)) return;
    setWorking(`o${order.id}`);
    setError("");
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError((body as { error?: string } | null)?.error ?? `error ${res.status}`);
        return;
      }
      await load(key, token, "orders", filter);
    } catch {
      setError("no se pudo eliminar el pedido");
    } finally {
      setWorking(null);
    }
  };

  const deleteUser = async (user: AdminUser) => {
    if (!window.confirm(`¿Eliminar la cuenta ${user.email}?\nSe borran licencias, pedidos y tickets.`)) return;
    setWorking(`u${user.id}`);
    setError("");
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError((body as { error?: string } | null)?.error ?? `error ${res.status}`);
        return;
      }
      await load(key, token, "users", filter);
    } catch {
      setError("no se pudo eliminar la cuenta");
    } finally {
      setWorking(null);
    }
  };

  const counts = useMemo(
    () => ({ tickets: tickets.length, orders: orders.length, users: users.length }),
    [tickets, orders, users],
  );

  const statuses = tab === "tickets" ? TICKET_STATUS : tab === "orders" ? ORDER_STATUS : ["all"];

  return (
    <>
      <PoolBackground />
      <div className="scrim" />
      <div className="app-scroll">
        <div className="min-h-full">
          <div className="relative z-2 min-h-full pb-16">
            <header className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between gap-3 px-5 pt-6">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-mint/70">
                <Ticket className="size-3.5" />
                yaguaspoof · admin
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(["tickets", "orders", "users"] as Tab[]).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setTab(item);
                      setFilter(item === "tickets" ? "open" : "all");
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] transition ${
                      tab === item
                        ? "border-mint/40 bg-mint/[0.1] text-mint"
                        : "border-[var(--line)] text-[var(--dim)] hover:text-foam"
                    }`}
                  >
                    {item === "tickets" ? "tickets" : item === "orders" ? "pedidos" : "cuentas"}
                  </button>
                ))}
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => void load(key, token, tab, filter)}>
                  {busy ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
                  Actualizar
                </Button>
              </div>
            </header>

            <main className="mx-auto mt-8 w-full max-w-[1180px] px-5">
              <div className="glass p-4">
                <label className="grid gap-1.5">
                  <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[var(--faint)]">
                    ADMIN_KEY
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <input
                      className="field flex-1"
                      type="password"
                      spellCheck={false}
                      value={input}
                      onChange={(event) => setInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          applyKey();
                        }
                      }}
                      placeholder="YGS-ADMIN-…"
                    />
                    <Button size="sm" onClick={applyKey}>
                      <LockKeyhole className="size-3.5" />
                      Entrar
                    </Button>
                  </div>
                </label>
              </div>

              {error && (
                <div className="mt-4 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/[0.06] p-3.5 text-[12px] text-[var(--danger)]">
                  {error}
                </div>
              )}

              {authReady && (
                <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[10.5px] text-[var(--faint)]">
                  <span>{counts.tickets} tickets</span>
                  <span>{counts.orders} pedidos</span>
                  <span>{counts.users} cuentas</span>
                  {statuses.length > 1 && (
                    <span className="flex flex-wrap items-center gap-1.5">
                      {statuses.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setFilter(item)}
                          className={`rounded border px-2 py-0.5 uppercase tracking-[0.1em] transition ${
                            filter === item
                              ? "border-mint/40 bg-mint/[0.1] text-mint"
                              : "border-[var(--line)] text-[var(--dim)] hover:text-foam"
                          }`}
                        >
                          {item === "pending_transfer" ? "pendiente" : item}
                        </button>
                      ))}
                    </span>
                  )}
                </div>
              )}

              {!authReady && (
                <p className="mt-6 font-mono text-[11px] text-[var(--faint)]">
                  entrá con tu cuenta de admin, o pegá la llave para ver tickets, pedidos y cuentas.
                </p>
              )}

              {tab === "tickets" && (
                <div className="mt-4 grid gap-3">
                  {tickets.map((ticket) => (
                    <article key={ticket.id} className="glass p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[13.5px] font-medium text-foam">#{ticket.id}</span>
                            <span className="font-mono text-[11px] text-[var(--dim)]">{ticket.user}</span>
                            <span
                              className={`rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] ${
                                ticket.status === "open"
                                  ? "border-[var(--warn)]/30 bg-[var(--warn)]/[0.08] text-[var(--warn)]"
                                  : ticket.status === "approved"
                                    ? "border-mint/30 bg-mint/[0.08] text-mint/85"
                                    : "border-[var(--danger)]/30 bg-[var(--danger)]/[0.07] text-[var(--danger)]"
                              }`}
                            >
                              {ticket.status}
                            </span>
                            {ticket.order && (
                              <span className="font-mono text-[10px] text-mint/70">
                                {ticket.order.code ?? "sin código"} · {ticket.order.plan} · {ticket.order.days}d ·{" "}
                                {money(ticket.order.amount, ticket.order.currency)} · {ticket.order.status}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 text-[12px] text-foam">{ticket.subject}</p>
                          <p className="mt-1 whitespace-pre-wrap text-[11.5px] leading-relaxed text-[var(--dim)]">
                            {ticket.message}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-[var(--faint)]">
                            {date(ticket.createdAt)}
                            {ticket.adminNote ? ` · nota: ${ticket.adminNote}` : ""}
                          </p>
                        </div>

                        {ticket.hasReceipt && (
                          <button
                            type="button"
                            onClick={() => void openReceipt(ticket)}
                            className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-[11px] text-[var(--dim)] transition hover:bg-mint/[0.07] hover:text-foam"
                          >
                            <Download className="size-3" />
                            {ticket.receiptName ?? "comprobante"}
                          </button>
                        )}
                      </div>

                      {ticket.status === "open" && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-foam/35">
                            se aprueba desde el bot de Discord
                          </p>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={working === `r${ticket.id}`}
                            onClick={() => void resendTicket(ticket)}
                          >
                            {working === `r${ticket.id}` ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="size-3.5" />
                            )}
                            Reenviar a Discord
                          </Button>
                        </div>
                      )}
                    </article>
                  ))}
                  {authReady && tickets.length === 0 && !busy && (
                    <p className="font-mono text-[11px] text-[var(--faint)]">sin tickets en esta vista.</p>
                  )}
                </div>
              )}

              {tab === "orders" && (
                <div className="mt-4 grid gap-2">
                  {orders.map((order) => {
                    const license = activeLicense(order.licenses);
                    return (
                      <article
                        key={order.id}
                        className="glass flex flex-wrap items-center justify-between gap-3 p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11.5px] text-foam">{order.code ?? `#${order.id}`}</span>
                            <span className="text-[11.5px] text-[var(--dim)]">{order.email}</span>
                            <span className="rounded-full border border-[var(--line)] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--dim)]">
                              {order.status === "pending_transfer" ? "pendiente" : order.status}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-[10.5px] text-[var(--faint)]">
                            {order.plan} · {order.days}d · {money(order.amount, order.currency)} ·{" "}
                            {date(order.createdAt)}
                            {license
                              ? ` · licencia ${license.planName} hasta ${date(license.expiresAt)}`
                              : " · sin licencia"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-[var(--faint)]">
                            {order.tickets ? `${order.tickets} ticket` : "—"}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={working === `o${order.id}`}
                            onClick={() => void deleteOrder(order)}
                          >
                            {working === `o${order.id}` ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="size-3.5" />
                            )}
                            Eliminar
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                  {authReady && orders.length === 0 && !busy && (
                    <p className="font-mono text-[11px] text-[var(--faint)]">sin pedidos en esta vista.</p>
                  )}
                </div>
              )}

              {tab === "users" && (
                <div className="mt-4 grid gap-2">
                  {users.map((user) => {
                    const license = activeLicense(user.licenses);
                    return (
                      <article
                        key={user.id}
                        className="glass flex flex-wrap items-center justify-between gap-3 p-3.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[12px] text-foam">{user.email}</span>
                            <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[var(--faint)]">
                              #{user.id} · {date(user.createdAt)}
                            </span>
                          </div>
                          <p className="mt-1 font-mono text-[10.5px] text-[var(--faint)]">
                            {user.counts.licenses} licencias · {user.counts.orders} pedidos ·{" "}
                            {user.counts.tickets} tickets
                            {license ? ` · activa ${license.planName}` : " · sin suscripción"}
                            {user.lastHwid ? ` · hwid ${user.lastHwid}` : ""}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={working === `h${user.id}`}
                            onClick={() => void releaseHwid(user)}
                          >
                            {working === `h${user.id}` ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <RefreshCw className="size-3.5" />
                            )}
                            Liberar HWID
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={working === `u${user.id}`}
                            onClick={() => void deleteUser(user)}
                          >
                            {working === `u${user.id}` ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="size-3.5" />
                            )}
                            Eliminar cuenta
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                  {authReady && users.length === 0 && !busy && (
                    <p className="font-mono text-[11px] text-[var(--faint)]">no hay cuentas.</p>
                  )}
                </div>
              )}
            </main>
          </div>
        </div>
      </div>
      <a
        href="https://discord.gg/CjM9DUBVtA"
        target="_blank"
        rel="noreferrer"
        aria-label="Discord"
        className="fixed bottom-5 right-5 z-40 grid size-11 place-items-center rounded-full border border-[#5865F2]/45 bg-[#5865F2]/20 text-[#cdd3ff] backdrop-blur-xl transition hover:border-[#5865F2]/80 hover:bg-[#5865F2]/35 hover:text-white"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="size-5" aria-hidden="true">
          <path d="M20.317 4.369a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.009c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
        </svg>
      </a>
    </>
  );
}
