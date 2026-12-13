"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Download, Loader2, LockKeyhole, RefreshCw, Ticket, Trash2, X } from "lucide-react";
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
  const [notes, setNotes] = useState<Record<number, string>>({});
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

  const actTicket = async (ticket: AdminTicket, action: "approve" | "reject") => {
    setWorking(`t${ticket.id}`);
    setError("");
    try {
      const res = await fetch(`/api/admin/tickets/${ticket.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": key },
        body: JSON.stringify({ action, note: notes[ticket.id]?.trim() || undefined }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError((body as { error?: string } | null)?.error ?? `error ${res.status}`);
        return;
      }
      await load(key, token, "tickets", filter);
    } catch {
      setError("no se pudo completar la acción");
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
        headers: { "x-admin-key": key },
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
        headers: { "x-admin-key": key },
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
                          <a
                            href={`/api/admin/tickets/${ticket.id}/receipt?key=${encodeURIComponent(key)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 rounded-lg border border-[var(--line)] px-2.5 py-1.5 text-[11px] text-[var(--dim)] transition hover:bg-mint/[0.07] hover:text-foam"
                          >
                            <Download className="size-3" />
                            {ticket.receiptName ?? "comprobante"}
                          </a>
                        )}
                      </div>

                      {ticket.status === "open" && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <input
                            className="field h-9 flex-1 py-0 text-[11.5px]"
                            placeholder="nota para el usuario (opcional)"
                            value={notes[ticket.id] ?? ""}
                            onChange={(event) => setNotes((prev) => ({ ...prev, [ticket.id]: event.target.value }))}
                          />
                          <Button
                            size="sm"
                            disabled={working === `t${ticket.id}`}
                            onClick={() => void actTicket(ticket, "approve")}
                          >
                            {working === `t${ticket.id}` ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Check className="size-3.5" />
                            )}
                            Aprobar y emitir
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={working === `t${ticket.id}`}
                            onClick={() => void actTicket(ticket, "reject")}
                          >
                            <X className="size-3.5" />
                            Rechazar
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
    </>
  );
}
